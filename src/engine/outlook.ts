import type { Forecast, HourRange } from '@/domain';
import { roundTo } from './display';
import { localDate } from './forecastDays';
import { localHoursOf } from './timeline';

const WINDOW_HOURS = 3;
const DAY_HOURS = 24;
const DAY_MS = 86_400_000;

/** FR-10: tomorrow's air in numbers, for the community message. */
export interface DayOutlook {
  /** Local date in the forecast's time zone, YYYY-MM-DD. */
  date: string;
  /** Mean PM2.5 over the day (whole µg/m³). */
  mean: number;
  /** Highest hourly PM2.5 (whole µg/m³). */
  peak: number;
  /** mean ÷ the WHO 24-hour guideline, one decimal. */
  timesGuideline: number;
  /** The 3 hours with the highest and the lowest total PM2.5. */
  worst: HourRange;
  cleanest: HourRange;
}

/** Start index of the 3-hour run with the highest (sign 1) or lowest (sign −1) total. */
function bestWindow(values: number[], sign: 1 | -1): number {
  let best = 0;
  let bestSum = -Infinity;
  for (let i = 0; i + WINDOW_HOURS <= values.length; i++) {
    const sum = sign * values.slice(i, i + WINDOW_HOURS).reduce((a, b) => a + b, 0);
    if (sum > bestSum) [best, bestSum] = [i, sum];
  }
  return best;
}

const windowAt = (hours: number[], start: number): HourRange => ({
  fromHour: hours[start] ?? 0,
  toHour: ((hours[start] ?? 0) + WINDOW_HOURS) % DAY_HOURS,
});

/**
 * The local day after `nowIso` in the forecast's time zone, or null if the forecast does not
 * cover all 24 hours of it. The guideline is passed in from health-library.json.
 */
export function tomorrowOutlook(
  forecast: Forecast,
  nowIso: string,
  guideline: number,
): DayOutlook | null {
  const tz = forecast.timezone;
  const date = localDate(new Date(Date.parse(nowIso) + DAY_MS).toISOString(), tz);
  const day = forecast.hours.filter((h) => localDate(h.time, tz) === date);
  if (day.length < DAY_HOURS) return null;
  const values = day.map((h) => Math.round(h.pm25));
  const hours = localHoursOf(
    day.map((h) => h.time),
    tz,
  );
  const mean = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  return {
    date,
    mean,
    peak: Math.max(...values),
    timesGuideline: roundTo(mean / guideline, 1),
    worst: windowAt(hours, bestWindow(values, 1)),
    cleanest: windowAt(hours, bestWindow(values, -1)),
  };
}
