import type { HourRange } from '@/domain';

/** What a plan looked like: which forecast it was for, the outdoor average and its steps. */
export interface PlanSnapshot {
  /** Place and forecast hour the plan was made for; a new key means a new forecast. */
  forecastKey: string;
  /** Next-24 h outdoor PM2.5 average (µg/m³, as displayed). */
  outdoorMean: number;
  items: { actionId: string; window: HourRange | null }[];
}

/** FR-9: only what changed between two plans for different forecasts. */
export interface PlanDiff {
  /** Shown only when the outdoor average moved by at least the threshold. */
  outdoor: { from: number; to: number } | null;
  added: string[];
  removed: string[];
  moved: { actionId: string; from: HourRange | null; to: HourRange | null }[];
}

const sameWindow = (a: HourRange | null, b: HourRange | null) =>
  a?.fromHour === b?.fromHour && a?.toHour === b?.toHour;

/**
 * The plan diff after a forecast change, or null when the forecast is the same or nothing
 * worth showing changed (steps identical and the outdoor average moved less than `threshold`).
 */
export function planDiff(
  before: PlanSnapshot,
  after: PlanSnapshot,
  threshold: number,
): PlanDiff | null {
  if (before.forecastKey === after.forecastKey) return null;
  const was = new Map(before.items.map((i) => [i.actionId, i.window]));
  const now = new Map(after.items.map((i) => [i.actionId, i.window]));
  const added = after.items.map((i) => i.actionId).filter((id) => !was.has(id));
  const removed = before.items.map((i) => i.actionId).filter((id) => !now.has(id));
  const moved = after.items.flatMap((i) => {
    const from = was.get(i.actionId);
    return from && !sameWindow(from, i.window)
      ? [{ actionId: i.actionId, from, to: i.window }]
      : [];
  });
  const bigChange = Math.abs(after.outdoorMean - before.outdoorMean) >= threshold;
  const outdoor = bigChange ? { from: before.outdoorMean, to: after.outdoorMean } : null;
  if (!outdoor && added.length + removed.length + moved.length === 0) return null;
  return { outdoor, added, removed, moved };
}
