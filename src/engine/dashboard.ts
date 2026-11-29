import type { AppConfig } from '@/config';
import type { Forecast, Profile, RoomKind } from '@/domain';
import { roundTo } from './display';
import { simulateRoom } from './indoor';
import { buildRoomInputs } from './roomInputs';
import { baselineScenario } from './scenario';
import { EXPOSURE_HOURS, buildTimeline, type Timeline } from './timeline';

/** The dashboard's headline numbers from the forecast (whole µg/m³, as displayed). */
export interface DashboardKpis {
  outdoorNow: number;
  mean24h: number;
  peak24h: number;
  /** Local hour of the 24 h peak. */
  peakHour: number;
  /** mean24h ÷ the WHO 24-hour guideline, one decimal. */
  timesGuideline: number;
}

export function dashboardKpis(
  forecast: Forecast,
  nowIso: string,
  guideline: number,
): DashboardKpis {
  const t = buildTimeline(forecast, nowIso, EXPOSURE_HOURS);
  const values = t.cOut.map((v) => Math.round(v));
  const peak = Math.max(...values);
  const mean = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  return {
    outdoorNow: values[0] ?? 0,
    mean24h: mean,
    peak24h: peak,
    peakHour: t.localHours[values.indexOf(peak)] ?? 0,
    timesGuideline: roundTo(mean / guideline, 1),
  };
}

/** How a level compares with the WHO 24-hour guideline: up to 1×, 3×, 5× and above. */
export type AirBand = 'good' | 'moderate' | 'high' | 'veryHigh';

export function airBand(pm25: number, guideline: number): AirBand {
  if (pm25 <= guideline) return 'good';
  if (pm25 <= 3 * guideline) return 'moderate';
  return pm25 <= 5 * guideline ? 'high' : 'veryHigh';
}

/** One room's estimated mean indoor PM2.5 over the next 24 h with today's habits. */
export interface RoomLevel {
  roomId: string;
  roomName: string;
  kind: RoomKind;
  pm25: number;
  band: AirBand;
}

const WHO_24H_FALLBACK = 15;

/** Every room's next-24 h mean, for the 3D home view (numbers from the indoor model). */
export function roomLevels(
  profile: Profile,
  timeline: Timeline,
  cfg: AppConfig,
  guideline: number = WHO_24H_FALLBACK,
): RoomLevel[] {
  const s = baselineScenario(profile, cfg);
  const span = Math.min(EXPOSURE_HOURS, timeline.cOut.length);
  const inputs = buildRoomInputs(s, timeline, cfg);
  return profile.rooms.flatMap((room, i) => {
    const input = inputs[i];
    if (!input) return [];
    const series = simulateRoom(timeline.cOut, input).slice(0, span);
    const pm25 = Math.round(series.reduce((a, b) => a + b, 0) / series.length);
    const band = airBand(pm25, guideline);
    return [{ roomId: room.id, roomName: room.name, kind: room.kind, pm25, band }];
  });
}
