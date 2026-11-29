import { describe, expect, it } from 'vitest';
import { appConfig } from '@/config';
import { nightlyBedroomLevels, purifierChecks } from '@/engine/homeAir';
import { buildTimeline } from '@/engine/timeline';
import {
  START_ISO,
  configWith,
  constantForecast,
  handConfig,
  oneRoomProfile,
  twoBhk,
} from '../fixtures/engine';

const WHO_24H = 15;

describe('nightlyBedroomLevels() (FR-15)', () => {
  it('matches the hand-worked steady state for a sealed room with no sources', () => {
    // C = P·a·Cout / (a + k) = 0.8 × 0.5 × 150 / (0.5 + 0.25) = 80 µg/m³.
    const timeline = buildTimeline(constantForecast(150), START_ISO);
    const [night] = nightlyBedroomLevels(oneRoomProfile(), timeline, handConfig, WHO_24H);
    expect(night).toMatchObject({
      roomId: 'bed',
      roomName: 'Bedroom',
      pm25: 80,
      timesGuideline: 5.3,
      withPurifier: null,
    });
  });

  it('covers only bedrooms, and only the hours people sleep there', () => {
    const timeline = buildTimeline(constantForecast(150), START_ISO);
    const nights = nightlyBedroomLevels(twoBhk(), timeline, appConfig, WHO_24H);
    expect(nights.map((n) => n.roomId)).toEqual(['master', 'kids']);
    expect(nights.every((n) => n.hours === 9 || n.hours === 10)).toBe(true);
  });

  it('shows how much lower the level is with the purifier on while people sleep', () => {
    const timeline = buildTimeline(constantForecast(150), START_ISO);
    const master = nightlyBedroomLevels(twoBhk(), timeline, appConfig, WHO_24H)[0]!;
    expect(master.withPurifier).not.toBeNull();
    expect(master.withPurifier!).toBeLessThan(master.pm25);
  });

  it('skips a bedroom nobody sleeps in', () => {
    const profile = oneRoomProfile();
    profile.rooms[0]!.occupancy = [];
    const timeline = buildTimeline(constantForecast(150), START_ISO);
    expect(nightlyBedroomLevels(profile, timeline, handConfig, WHO_24H)).toEqual([]);
  });
});

describe('purifierChecks() (FR-18, brand-neutral)', () => {
  const cfg = configWith({
    'factors.purifierCheck.targetAch': 5,
    'factors.purifierCheck.minimumAch': 3,
  });

  it('computes air changes per hour as CADR ÷ room volume', () => {
    // Master bedroom: 14 m² × 2.8 m = 39.2 m³; AC1215 CADR 270 → 6.9 per hour.
    const master = purifierChecks(twoBhk(), cfg).find((c) => c.roomId === 'master')!;
    expect(master).toMatchObject({ volumeM3: 39.2, cadr: 270, ach: 6.9, verdict: 'enough' });
  });

  it('says what CADR a room without a purifier would need, rounded up to 10 m³/h', () => {
    // Kids room: 11 m² × 2.8 m = 30.8 m³; 5 × 30.8 = 154 → 160 m³/h.
    const kids = purifierChecks(twoBhk(), cfg).find((c) => c.roomId === 'kids')!;
    expect(kids).toMatchObject({ cadr: null, ach: null, verdict: 'none', neededCadr: 160 });
  });

  it('grades below the minimum as too small and in between as borderline', () => {
    const verdictFor = (areaM2: number) => {
      const profile = twoBhk();
      profile.rooms[0]!.areaM2 = areaM2;
      return purifierChecks(profile, cfg)[0]!.verdict;
    };
    expect(verdictFor(14)).toBe('enough'); // 6.9 per hour
    expect(verdictFor(24)).toBe('borderline'); // 270 / 67.2 = 4.0
    expect(verdictFor(40)).toBe('small'); // 270 / 112 = 2.4
  });

  it('flags a purifier whose model is unknown (CADR assumed)', () => {
    const profile = twoBhk();
    profile.rooms[0]!.purifierId = 'unknown';
    expect(purifierChecks(profile, cfg)[0]!.cadrAssumed).toBe(true);
  });

  it('checks only rooms people spend time in', () => {
    expect(purifierChecks(twoBhk(), cfg).map((c) => c.roomId)).toEqual([
      'master',
      'kids',
      'living',
    ]);
  });
});
