import { describe, expect, it } from 'vitest';
import { tomorrowOutlook } from '@/engine/outlook';
import { forecastOf } from '../fixtures/engine';

/** 96 hours from local midnight 24 Nov (India): hour h of each day has PM2.5 = 100 + h. */
const rising = forecastOf(Array.from({ length: 96 }, (_, i) => 100 + (i % 24)));
/** 10:00 local on 24 Nov. */
const MORNING = '2026-11-24T04:30:00.000Z';

describe('tomorrowOutlook() (FR-10)', () => {
  it('summarises the next local day: date, mean, peak and the WHO multiple', () => {
    const o = tomorrowOutlook(rising, MORNING, 15)!;
    expect(o.date).toBe('2026-11-25');
    // Mean of 100..123 = 111.5 → 112 (whole µg/m³, as displayed); peak 123.
    expect(o.mean).toBe(112);
    expect(o.peak).toBe(123);
    expect(o.timesGuideline).toBe(7.5);
  });

  it('finds the worst and the cleanest 3-hour windows of that day', () => {
    const o = tomorrowOutlook(rising, MORNING, 15)!;
    expect(o.worst).toEqual({ fromHour: 21, toHour: 0 });
    expect(o.cleanest).toEqual({ fromHour: 0, toHour: 3 });
  });

  it('is null when the forecast does not cover the whole of tomorrow', () => {
    const short = forecastOf(Array.from({ length: 30 }, () => 100));
    expect(tomorrowOutlook(short, MORNING, 15)).toBeNull();
  });
});
