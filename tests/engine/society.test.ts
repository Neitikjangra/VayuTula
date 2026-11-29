import { describe, expect, it } from 'vitest';
import { appConfig } from '@/config';
import type { FlatPlan } from '@/domain';
import { mergeFlats } from '@/engine/society';

const flat = (over: Partial<FlatPlan>): FlatPlan => ({
  v: 1,
  h: [4, 1, 1, 1],
  o: 180,
  s: ['run-purifier-bedroom-sleep', 'skip-incense', 'close-kitchen-door'],
  b: ['diy-box-fan-filter'],
  ...over,
});

/** The three sample flats from the acceptance test (FR-17). */
const flats: FlatPlan[] = [
  flat({}),
  flat({ h: [2, 0, 0, 0], o: 170, s: ['skip-incense', 'metro-instead-of-car'], b: [] }),
  flat({
    h: [5, 2, 1, 2],
    o: 190,
    s: ['close-kitchen-door', 'skip-incense', 'cook-with-lid'],
    b: ['diy-box-fan-filter', 'seal-window-gaps'],
  }),
];

describe('mergeFlats() (FR-17)', () => {
  const summary = mergeFlats(flats, appConfig);

  it('adds up the households and averages the outdoor level', () => {
    expect(summary).toMatchObject({
      flats: 3,
      people: 11,
      children: 3,
      elders: 2,
      sensitive: 3,
      outdoorMean: 180,
    });
  });

  it('merges the same step across flats into one line, most flats first', () => {
    expect(summary.collective.slice(0, 2)).toEqual([
      { actionId: 'skip-incense', flats: 3 },
      { actionId: 'close-kitchen-door', flats: 2 },
    ]);
    expect(new Set(summary.collective.map((c) => c.actionId)).size).toBe(summary.collective.length);
  });

  it('builds a group-order list with the per-flat price from config', () => {
    expect(summary.groupOrder).toEqual([
      { actionId: 'diy-box-fan-filter', flats: 2, perFlatRupees: 2000, totalRupees: 4000 },
      { actionId: 'seal-window-gaps', flats: 1, perFlatRupees: 500, totalRupees: 500 },
    ]);
  });

  it('ignores step ids that are not in the action catalogue', () => {
    const odd = mergeFlats([flat({ s: ['not-an-action'], b: ['also-not'] })], appConfig);
    expect(odd.collective).toEqual([]);
    expect(odd.groupOrder).toEqual([]);
  });
});
