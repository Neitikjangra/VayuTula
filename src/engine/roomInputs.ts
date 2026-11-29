import type { AppConfig } from '@/config';
import type { RoomHourly } from './indoor';
import { isOccupied, type Scenario, type ScenarioRoom } from './scenario';
import { sourceSeries } from './sources';
import { inHourRange, type Timeline } from './timeline';

/** Index of the cleanest hour in [start, end) whose local hour is within [first, last], or -1. */
function cleanestIn(timeline: Timeline, start: number, end: number, window: number[]) {
  const [first = 7, last = 18] = window;
  const pm = (t: number) => timeline.cOut[t] ?? Infinity;
  const inWindow = (t: number) => {
    const hour = timeline.localHours[t] ?? -1;
    return hour >= first && hour <= last;
  };
  let best = -1;
  for (let t = start; t < end; t++) {
    if (inWindow(t) && (best < 0 || pm(t) < pm(best))) best = t;
  }
  return best;
}

/** Index of the cleanest daytime hour in each 24-hour block of the timeline. */
export function cleanestHours(timeline: Timeline, window: number[]): Set<number> {
  const picks = new Set<number>();
  const n = timeline.cOut.length;
  for (let block = 0; block < n; block += 24) {
    const best = cleanestIn(timeline, block, Math.min(block + 24, n), window);
    if (best >= 0) picks.add(best);
  }
  return picks;
}

function airingHours(
  s: Scenario,
  room: ScenarioRoom,
  timeline: Timeline,
  cleanest: Set<number>,
): Set<number> {
  const hours = new Set(s.airing.cleanestHour ? cleanest : []);
  if (s.airing.kitchenAfterMeals && room.kind === 'kitchen') {
    const after = s.cooking.mealHours.map((h) => (h + 1) % 24);
    timeline.localHours.forEach((hour, t) => {
      if (after.includes(hour)) hours.add(t);
    });
  }
  return hours;
}

function purifierOn(room: ScenarioRoom, hour: number): number {
  if (!room.purifier) return 0;
  const scheduled = room.baseHours !== null && inHourRange(hour, room.baseHours);
  return scheduled || (room.runWhenOccupied && isOccupied(room, hour)) ? 1 : 0;
}

/** Hourly model inputs for every room in the scenario, in room order. */
export function buildRoomInputs(s: Scenario, timeline: Timeline, cfg: AppConfig): RoomHourly[] {
  const f = cfg.factors;
  const sources = sourceSeries(s, timeline, cfg);
  const cleanest = cleanestHours(timeline, f.schedules.airingWindow.value);
  return s.rooms.map((room, i) => {
    const airing = airingHours(s, room, timeline, cleanest);
    const a = f.airExchange[room.windowType].value;
    const p = f.penetration[room.windowType].value;
    return {
      volumeM3: room.volumeM3,
      deposition: f.deposition.value,
      airExchange: timeline.cOut.map((_, t) => (airing.has(t) ? f.airExchange.airing.value : a)),
      penetration: timeline.cOut.map((_, t) => (airing.has(t) ? f.penetration.airing.value : p)),
      purifierCadr: room.purifier?.cadr ?? 0,
      purifierFraction: timeline.localHours.map((hour) => purifierOn(room, hour)),
      sourceUgPerHour: sources[i] ?? timeline.cOut.map(() => 0),
    };
  });
}
