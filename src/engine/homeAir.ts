import type { AppConfig } from '@/config';
import { numberValue, type Profile } from '@/domain';
import { roundTo } from './display';
import { simulateRoom } from './indoor';
import { buildRoomInputs } from './roomInputs';
import { baselineScenario, isOccupied, purifierFor, type Scenario } from './scenario';
import { EXPOSURE_HOURS, type Timeline } from './timeline';

/** FR-15: a bedroom's estimated PM2.5 while people sleep there in the next 24 h. */
export interface BedroomNight {
  roomId: string;
  roomName: string;
  /** Mean indoor PM2.5 over the occupied hours with today's habits (µg/m³, whole number). */
  pm25: number;
  /** The same with the room's purifier running while people sleep; null without a purifier. */
  withPurifier: number | null;
  /** pm25 ÷ the WHO 24-hour guideline, one decimal. */
  timesGuideline: number;
  /** Occupied hours counted. */
  hours: number;
}

/** Hourly indoor PM2.5 for every room of a scenario. */
function roomSeries(s: Scenario, timeline: Timeline, cfg: AppConfig): number[][] {
  return buildRoomInputs(s, timeline, cfg).map((room) => simulateRoom(timeline.cOut, room));
}

/** Indices of the first-24 h hours in which the room is occupied. */
function occupiedHours(s: Scenario, roomIndex: number, timeline: Timeline): number[] {
  const room = s.rooms[roomIndex]!;
  const span = Math.min(EXPOSURE_HOURS, timeline.localHours.length);
  return Array.from({ length: span }, (_, t) => t).filter((t) =>
    isOccupied(room, timeline.localHours[t] ?? 0),
  );
}

const meanOf = (series: number[], hours: number[]) =>
  hours.reduce((sum, t) => sum + (series[t] ?? 0), 0) / hours.length;

/** The baseline with every purifier running while its room is occupied. */
function purifiersOn(s: Scenario): Scenario {
  return { ...s, rooms: s.rooms.map((r) => (r.purifier ? { ...r, runWhenOccupied: true } : r)) };
}

/**
 * FR-15: each occupied bedroom's estimated level while people sleep there, against the WHO
 * 24-hour guideline (passed in from health-library.json). Numbers only; the words come from
 * the health library and i18n.
 */
export function nightlyBedroomLevels(
  profile: Profile,
  timeline: Timeline,
  cfg: AppConfig,
  guideline: number,
): BedroomNight[] {
  const base = baselineScenario(profile, cfg);
  const now = roomSeries(base, timeline, cfg);
  const on = roomSeries(purifiersOn(base), timeline, cfg);
  return base.rooms.flatMap((room, i) => {
    const hours = occupiedHours(base, i, timeline);
    if (room.kind !== 'bedroom' || hours.length === 0) return [];
    const pm25 = Math.round(meanOf(now[i]!, hours));
    const withPurifier = room.purifier ? Math.round(meanOf(on[i]!, hours)) : null;
    const timesGuideline = roundTo(pm25 / guideline, 1);
    const name = profile.rooms[i]?.name ?? room.id;
    return [
      { roomId: room.id, roomName: name, pm25, withPurifier, timesGuideline, hours: hours.length },
    ];
  });
}

export type PurifierVerdict = 'enough' | 'borderline' | 'small' | 'none';

/** FR-18: "Is my purifier enough?" for one room, from volume and CADR only. */
export interface PurifierCheck {
  roomId: string;
  roomName: string;
  volumeM3: number;
  /** m³/h of the room's purifier; null when there is none. */
  cadr: number | null;
  /** True when the model is unknown and a default CADR is assumed. */
  cadrAssumed: boolean;
  /** Air changes per hour (CADR ÷ volume), one decimal; null without a purifier. */
  ach: number | null;
  verdict: PurifierVerdict;
  /** CADR that would reach the target air changes, rounded up to 10 m³/h. */
  neededCadr: number;
}

function verdictFor(ach: number | null, cfg: AppConfig): PurifierVerdict {
  if (ach === null) return 'none';
  if (ach >= numberValue(cfg.factors.purifierCheck.targetAch)) return 'enough';
  return ach >= numberValue(cfg.factors.purifierCheck.minimumAch) ? 'borderline' : 'small';
}

/** FR-18 for every room people spend time in. Brand-neutral: no model is ever suggested. */
export function purifierChecks(profile: Profile, cfg: AppConfig): PurifierCheck[] {
  const target = numberValue(cfg.factors.purifierCheck.targetAch);
  return profile.rooms
    .filter((room) => room.occupancy.length > 0)
    .map((room) => {
      const volume = room.areaM2 * room.heightM;
      const purifier = room.purifierId ? purifierFor(room.purifierId, cfg) : null;
      const ach = purifier ? roundTo(purifier.cadr / volume, 1) : null;
      return {
        roomId: room.id,
        roomName: room.name,
        volumeM3: roundTo(volume, 1),
        cadr: purifier?.cadr ?? null,
        cadrAssumed: purifier?.defaulted ?? false,
        ach,
        verdict: verdictFor(ach, cfg),
        neededCadr: Math.ceil((target * volume) / 10) * 10,
      };
    });
}
