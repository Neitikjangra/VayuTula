import { describe, expect, it } from 'vitest';
import { appConfig } from '@/config';
import { co2Series, stuffyBedrooms } from '@/engine/stuffiness';
import { buildTimeline } from '@/engine/timeline';
import {
  START_ISO,
  constantForecast,
  forecastOf,
  handConfig,
  oneRoomProfile,
  twoBhk,
} from '../fixtures/engine';

const WHO = 15;
const option = (r: ReturnType<typeof stuffyBedrooms>[number], id: string) =>
  r.options.find((o) => o.id === id)!;

describe('co2Series()', () => {
  it('rises from outdoor towards C_out + n·G/(a·V) in a sealed room', () => {
    // 1 adult: 0.0033 L/s = 0.01188 m³/h; V 25 m³, a 0.5/h → excess 950.4 ppm.
    const s = co2Series({
      volumeM3: 25,
      airExchange: Array(24).fill(0.5),
      generationM3h: Array(24).fill(0.01188),
      outdoorPpm: 425,
    });
    expect(s[0]).toBeCloseTo(1375.4 - 950.4 * Math.exp(-0.5), 1);
    expect(s[23]).toBeCloseTo(1375.4, 1);
  });

  it('stays at the outdoor level in an empty room', () => {
    const s = co2Series({
      volumeM3: 25,
      airExchange: Array(5).fill(0.3),
      generationM3h: Array(5).fill(0),
      outdoorPpm: 425,
    });
    expect(s.every((c) => Math.abs(c - 425) < 1e-9)).toBe(true);
  });
});

describe('stuffyBedrooms()', () => {
  it('matches the hand-worked sealed room and weighs both options (smoggy night)', () => {
    const timeline = buildTimeline(constantForecast(150), START_ISO);
    const [room] = stuffyBedrooms(oneRoomProfile(), timeline, handConfig, WHO);
    expect(room).toBeDefined();
    const shut = option(room!, 'shut');
    expect(shut).toMatchObject({ peakPpm: 1375, stuffyHours: 23, pm25: 80 });
    // Window ajar: a 3, P 1 → 3·150 / 3.25 ≈ 138 µg/m³; CO₂ excess 11880 / 75 = 158.4 ppm.
    const ajar = option(room!, 'ajar');
    expect(ajar).toMatchObject({ peakPpm: 583, stuffyHours: 0, pm25: 138 });
    const airing = option(room!, 'shortAiring');
    expect(airing.stuffyHours).toBeLessThan(shut.stuffyHours);
    expect(airing.pm25).toBeGreaterThanOrEqual(shut.pm25);
    // 138 > 3 × 15, so a window ajar is not worth the smog tonight.
    expect(room!.verdict).toBe('shortAiring');
  });

  it('keeps "window ajar" distinct from "shut" in a room with leaky windows (found live)', () => {
    const leaky = oneRoomProfile({
      rooms: [{ ...oneRoomProfile().rooms[0]!, windowType: 'leaky' }],
    });
    const timeline = buildTimeline(constantForecast(150), START_ISO);
    const [room] = stuffyBedrooms(leaky, timeline, appConfig, WHO);
    expect(option(room!, 'ajar').peakPpm).toBeLessThan(option(room!, 'shut').peakPpm);
  });

  it('says a window ajar is worth it when the night is clean', () => {
    const timeline = buildTimeline(constantForecast(10), START_ISO);
    const [room] = stuffyBedrooms(oneRoomProfile(), timeline, handConfig, WHO);
    expect(room!.verdict).toBe('ajar');
  });

  it('says keep it shut when the room never gets stuffy', () => {
    const big = oneRoomProfile({
      rooms: [
        {
          id: 'bed',
          name: 'Bedroom',
          kind: 'bedroom',
          areaM2: 40,
          heightM: 2.5,
          windowType: 'sealed',
          occupancy: [{ memberId: 'a', fromHour: 0, toHour: 24 }],
        },
      ],
    });
    const timeline = buildTimeline(constantForecast(150), START_ISO);
    const [room] = stuffyBedrooms(big, timeline, handConfig, WHO);
    expect(option(room!, 'shut').peakPpm).toBe(663);
    expect(room!.verdict).toBe('shut');
  });

  it('picks the cleanest night hour for the short airing', () => {
    // START_ISO is local midnight; hour 3 is the cleanest.
    const values = Array.from({ length: 96 }, (_, i) => (i % 24 === 3 ? 40 : 200));
    const timeline = buildTimeline(forecastOf(values), START_ISO);
    const [room] = stuffyBedrooms(oneRoomProfile(), timeline, handConfig, WHO);
    expect(room!.airingHour).toBe(3);
  });

  it('keeps the airing out of the first hour and the last two hours of the night', () => {
    // Master bedroom is occupied 22:00–07:00; 06:00 is the cleanest hour, 01:00 the next.
    const values = Array.from({ length: 96 }, (_, i) => ({ 6: 20, 1: 40 })[i % 24] ?? 200);
    const timeline = buildTimeline(forecastOf(values), START_ISO);
    const master = stuffyBedrooms(twoBhk(), timeline, appConfig, WHO).find(
      (r) => r.roomId === 'master',
    );
    expect(master!.airingHour).toBe(1);
  });

  it('covers only occupied bedrooms and counts their sleepers', () => {
    const timeline = buildTimeline(constantForecast(150), START_ISO);
    const rooms = stuffyBedrooms(twoBhk(), timeline, appConfig, WHO);
    expect(rooms.length).toBeGreaterThan(0);
    expect(rooms.every((r) => r.sleepers > 0)).toBe(true);
    expect(rooms.every((r) => r.options.length === 3)).toBe(true);
  });
});
