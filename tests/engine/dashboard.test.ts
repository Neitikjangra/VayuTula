import { describe, expect, it } from 'vitest';
import { airBand, dashboardKpis, roomLevels } from '@/engine/dashboard';
import { buildTimeline } from '@/engine/timeline';
import {
  START_ISO,
  constantForecast,
  forecastOf,
  handConfig,
  oneRoomProfile,
  twoBhk,
} from '../fixtures/engine';
import { appConfig } from '@/config';

describe('dashboardKpis()', () => {
  it('gives the outdoor level now, the next-24 h mean and peak, and the WHO multiple', () => {
    // Hour h of the day has PM2.5 100 + h; START_ISO is local midnight.
    const f = forecastOf(Array.from({ length: 96 }, (_, i) => 100 + (i % 24)));
    expect(dashboardKpis(f, START_ISO, 15)).toEqual({
      outdoorNow: 100,
      mean24h: 112,
      peak24h: 123,
      peakHour: 23,
      timesGuideline: 7.5,
    });
  });
});

describe('roomLevels()', () => {
  it('matches the hand-worked steady state for a sealed room (80 µg/m³ at 150 outdoors)', () => {
    const timeline = buildTimeline(constantForecast(150), START_ISO);
    expect(roomLevels(oneRoomProfile(), timeline, handConfig)).toEqual([
      { roomId: 'bed', roomName: 'Bedroom', kind: 'bedroom', pm25: 80, band: 'veryHigh' },
    ]);
  });

  it('covers every room of the home, in order', () => {
    const timeline = buildTimeline(constantForecast(150), START_ISO);
    const rooms = roomLevels(twoBhk(), timeline, appConfig);
    expect(rooms.map((r) => r.roomId)).toEqual(['master', 'kids', 'living', 'kitchen']);
    expect(rooms.every((r) => Number.isInteger(r.pm25) && r.pm25 > 0)).toBe(true);
  });
});

describe('airBand()', () => {
  it('grades a level against the WHO 24-hour guideline', () => {
    expect(airBand(10, 15)).toBe('good');
    expect(airBand(15, 15)).toBe('good');
    expect(airBand(40, 15)).toBe('moderate');
    expect(airBand(70, 15)).toBe('high');
    expect(airBand(80, 15)).toBe('veryHigh');
  });
});
