import type { AppConfig } from '@/config';
import { numberValue, type FlatPlan } from '@/domain';

/** FR-17: one society's combined picture from its flats' plan codes. */
export interface SocietySummary {
  flats: number;
  people: number;
  children: number;
  elders: number;
  sensitive: number;
  /** Mean of the flats' outdoor averages (whole µg/m³). */
  outdoorMean: number;
  /** Plan steps, merged across flats, most flats first. */
  collective: { actionId: string; flats: number }[];
  /** Things worth buying together, with the one-off price per flat from config. */
  groupOrder: { actionId: string; flats: number; perFlatRupees: number; totalRupees: number }[];
}

/** How many flats list each known action, most first (ties by id, so the order is stable). */
function countAcross(lists: string[][], known: Set<string>): { actionId: string; flats: number }[] {
  const counts = new Map<string, number>();
  for (const list of lists) {
    for (const id of new Set(list)) if (known.has(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts]
    .map(([actionId, flats]) => ({ actionId, flats }))
    .sort((a, b) => b.flats - a.flats || a.actionId.localeCompare(b.actionId));
}

const sum = (flats: FlatPlan[], i: number) => flats.reduce((t, f) => t + (f.h[i] ?? 0), 0);

/** Combines flats into a society summary. Prices come from config, never from the codes. */
export function mergeFlats(flats: FlatPlan[], cfg: AppConfig): SocietySummary {
  const price = new Map(cfg.actions.map((a) => [a.id, numberValue(a.oneOffRupees)]));
  const known = new Set(price.keys());
  const buyable = new Set([...known].filter((id) => (price.get(id) ?? 0) > 0));
  const outdoor = flats.reduce((t, f) => t + f.o, 0) / Math.max(1, flats.length);
  return {
    flats: flats.length,
    people: sum(flats, 0),
    children: sum(flats, 1),
    elders: sum(flats, 2),
    sensitive: sum(flats, 3),
    outdoorMean: Math.round(outdoor),
    collective: countAcross(
      flats.map((f) => f.s),
      known,
    ),
    groupOrder: countAcross(
      flats.map((f) => f.b),
      buyable,
    ).map(({ actionId, flats: n }) => {
      const perFlatRupees = price.get(actionId) ?? 0;
      return { actionId, flats: n, perFlatRupees, totalRupees: perFlatRupees * n };
    }),
  };
}
