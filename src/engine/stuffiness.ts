import type { AppConfig } from '@/config';
import { numberValue, type Profile } from '@/domain';
import { simulateRoom, type RoomHourly } from './indoor';
import { buildRoomInputs } from './roomInputs';
import { baselineScenario, type ScenarioRoom } from './scenario';
import { EXPOSURE_HOURS, inHourRange, type Timeline } from './timeline';

/** FR-19: the three ways to spend a night in a sealed bedroom. */
export type StuffyOptionId = 'shut' | 'shortAiring' | 'ajar';

export interface StuffyOption {
  id: StuffyOptionId;
  /** Highest CO₂ while people sleep (ppm, whole number). */
  peakPpm: number;
  /** Occupied hours ending above the stuffy level. */
  stuffyHours: number;
  /** Mean indoor PM2.5 over the occupied hours (µg/m³, whole number). */
  pm25: number;
}

export interface StuffyBedroom {
  roomId: string;
  roomName: string;
  /** Most people in the room at once. */
  sleepers: number;
  /** Local hour of the short airing (the cleanest hour in the middle of the night). */
  airingHour: number;
  stuffyPpm: number;
  options: StuffyOption[];
  verdict: StuffyOptionId;
}

export interface Co2Input {
  volumeM3: number;
  /** a, 1/h, per hour. */
  airExchange: number[];
  /** CO₂ breathed out in the room, m³/h, per hour. */
  generationM3h: number[];
  outdoorPpm: number;
}

/**
 * Hourly CO₂ (ppm, end of each hour), single-zone mass balance starting at the outdoor level:
 * C(t+1) = C_ss + (C(t) − C_ss)·e^(−a), with C_ss = C_out + G·10⁶ / (a·V).
 */
export function co2Series({ volumeM3, airExchange, generationM3h, outdoorPpm }: Co2Input) {
  let c = outdoorPpm;
  return airExchange.map((a, t) => {
    const css = outdoorPpm + ((generationM3h[t] ?? 0) * 1e6) / (a * volumeM3);
    c = css + (c - css) * Math.exp(-a);
    return c;
  });
}

const LPS_TO_M3H = 3.6;

/** CO₂ breathed out in the room each hour, from who is there and their age group. */
function generation(profile: Profile, room: ScenarioRoom, hours: number[], cfg: AppConfig) {
  const rates = cfg.factors.stuffiness.co2PerSleeperLps;
  const ageOf = new Map(profile.members.map((m) => [m.id, m.ageGroup]));
  return hours
    .map((hour) =>
      room.occupancy
        .filter((o) => inHourRange(hour, o))
        .reduce((sum, o) => sum + numberValue(rates[ageOf.get(o.memberId) ?? 'adult']), 0),
    )
    .map((lps) => lps * LPS_TO_M3H);
}

/** The room's model inputs with the window changed during the given hours. */
function withWindow(input: RoomHourly, hours: number[], a: number, p: number, share = 1) {
  const airExchange = [...input.airExchange];
  const penetration = [...input.penetration];
  for (const t of hours) {
    airExchange[t] = (airExchange[t] ?? 0) + (a - (airExchange[t] ?? 0)) * share;
    penetration[t] = (penetration[t] ?? 0) + (p - (penetration[t] ?? 0)) * share;
  }
  return { ...input, airExchange, penetration };
}

interface Night {
  cOut: number[];
  occupied: number[];
  gen: number[];
  stuffy: number;
  outdoorPpm: number;
}

function score(id: StuffyOptionId, input: RoomHourly, night: Night): StuffyOption {
  const co2 = co2Series({
    volumeM3: input.volumeM3,
    airExchange: input.airExchange,
    generationM3h: night.gen,
    outdoorPpm: night.outdoorPpm,
  });
  const pm = simulateRoom(night.cOut, input);
  const at = (s: number[]) => night.occupied.map((t) => s[t] ?? 0);
  const pmMean = at(pm).reduce((a, b) => a + b, 0) / night.occupied.length;
  return {
    id,
    peakPpm: Math.round(Math.max(...at(co2))),
    stuffyHours: at(co2).filter((c) => c > night.stuffy).length,
    pm25: Math.round(pmMean),
  };
}

/** The cleanest occupied hour, skipping the first and the last two so the airing lowers the peak. */
function airingIndex(occupied: number[], cOut: number[], room: ScenarioRoom, hours: number[]) {
  const occ = (h: number) => room.occupancy.some((o) => inHourRange((h + 24) % 24, o));
  const inMiddle = occupied.filter((t) => {
    const h = hours[t] ?? 0;
    return occ(h - 1) && occ(h + 1) && occ(h + 2);
  });
  const middle = inMiddle.length > 0 ? inMiddle : occupied;
  return middle.reduce(
    (best, t) => ((cOut[t] ?? 0) < (cOut[best] ?? 0) ? t : best),
    middle[0] ?? 0,
  );
}

/** Keep shut unless stuffy; a window ajar if tonight's PM2.5 through it stays low; else a short airing. */
function verdictOf(options: StuffyOption[], stuffy: number, ceiling: number): StuffyOptionId {
  const shut = options.find((o) => o.id === 'shut');
  const ajar = options.find((o) => o.id === 'ajar');
  if (!shut || shut.peakPpm <= stuffy) return 'shut';
  return ajar && ajar.pm25 <= ceiling ? 'ajar' : 'shortAiring';
}

interface Ctx {
  profile: Profile;
  cfg: AppConfig;
  hours: number[];
  cOut: number[];
  ceiling: number;
}

/** Keep shut, a short airing at one hour, and a window ajar while people sleep. */
function optionsFor(cfg: AppConfig, input: RoomHourly, night: Night, airing: number) {
  const f = cfg.factors;
  const v = numberValue;
  const share = v(f.stuffiness.shortAiringMinutes) / 60;
  const aired = withWindow(
    input,
    [airing],
    v(f.airExchange.airing),
    v(f.penetration.airing),
    share,
  );
  const ajar = withWindow(input, night.occupied, v(f.airExchange.ajar), v(f.penetration.airing));
  return [
    score('shut', input, night),
    score('shortAiring', aired, night),
    score('ajar', ajar, night),
  ];
}

/** The three options for one room, or null when nobody sleeps there. */
function bedroomOf(ctx: Ctx, room: ScenarioRoom, input: RoomHourly, name: string) {
  const f = ctx.cfg.factors;
  const gen = generation(ctx.profile, room, ctx.hours, ctx.cfg);
  const occupied = gen.flatMap((g, t) => (g > 0 ? [t] : []));
  if (room.kind !== 'bedroom' || occupied.length === 0) return null;
  const stuffy = numberValue(f.stuffiness.stuffyCo2Ppm);
  const night: Night = {
    cOut: ctx.cOut,
    occupied,
    gen,
    stuffy,
    outdoorPpm: numberValue(f.stuffiness.outdoorCo2Ppm),
  };
  const airing = airingIndex(occupied, ctx.cOut, room, ctx.hours);
  const options = optionsFor(ctx.cfg, input, night, airing);
  const counts = ctx.hours.map((h) => room.occupancy.filter((o) => inHourRange(h, o)).length);
  return {
    roomId: room.id,
    roomName: name,
    sleepers: Math.max(...counts),
    airingHour: ctx.hours[airing] ?? 0,
    stuffyPpm: stuffy,
    options,
    verdict: verdictOf(options, stuffy, ctx.ceiling),
  };
}

/**
 * FR-19: for each occupied bedroom, overnight CO₂ (stuffiness) against PM2.5 let in, for keeping
 * the window shut, a short airing at the cleanest occupied hour, or a window ajar all night.
 * `guideline` is the WHO 24-hour PM2.5 value from health-library.json.
 */
export function stuffyBedrooms(
  profile: Profile,
  timeline: Timeline,
  cfg: AppConfig,
  guideline: number,
): StuffyBedroom[] {
  const s = baselineScenario(profile, cfg);
  const span = Math.min(EXPOSURE_HOURS, timeline.cOut.length);
  const cOut = timeline.cOut.slice(0, span);
  const hours = timeline.localHours.slice(0, span);
  const inputs = buildRoomInputs(s, { ...timeline, cOut, localHours: hours }, cfg);
  const ceiling = numberValue(cfg.ranking.stuffiness.ajarMaxTimesGuideline) * guideline;
  const ctx: Ctx = { profile, cfg, hours, cOut, ceiling };
  return s.rooms.flatMap((room, i) => {
    const input = inputs[i];
    const r = input ? bedroomOf(ctx, room, input, profile.rooms[i]?.name ?? room.id) : null;
    return r ? [r] : [];
  });
}
