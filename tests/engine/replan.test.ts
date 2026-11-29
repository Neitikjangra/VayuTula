import { describe, expect, it } from 'vitest';
import { planDiff, type PlanSnapshot } from '@/engine/replan';

const before: PlanSnapshot = {
  forecastKey: '28.58,77.33@2026-11-29T13',
  outdoorMean: 140,
  items: [
    { actionId: 'run-purifier-bedroom-sleep', window: { fromHour: 21, toHour: 7 } },
    { actionId: 'skip-incense', window: { fromHour: 19, toHour: 20 } },
    { actionId: 'close-kitchen-door', window: { fromHour: 20, toHour: 21 } },
  ],
};

const THRESHOLD = 20;

describe('planDiff() (FR-9)', () => {
  it('is null when the forecast has not changed', () => {
    expect(planDiff(before, { ...before, outdoorMean: 300 }, THRESHOLD)).toBeNull();
  });

  it('lists only what changed: new, dropped and moved steps, with the outdoor change', () => {
    const after: PlanSnapshot = {
      forecastKey: '28.58,77.33@2026-11-29T14',
      outdoorMean: 186,
      items: [
        { actionId: 'run-purifier-bedroom-sleep', window: { fromHour: 22, toHour: 7 } },
        { actionId: 'skip-incense', window: { fromHour: 19, toHour: 20 } },
        { actionId: 'cook-with-lid', window: { fromHour: 20, toHour: 21 } },
      ],
    };
    expect(planDiff(before, after, THRESHOLD)).toEqual({
      outdoor: { from: 140, to: 186 },
      added: ['cook-with-lid'],
      removed: ['close-kitchen-door'],
      moved: [
        {
          actionId: 'run-purifier-bedroom-sleep',
          from: { fromHour: 21, toHour: 7 },
          to: { fromHour: 22, toHour: 7 },
        },
      ],
    });
  });

  it('shows a big outdoor change even when the steps stay the same', () => {
    const after = { ...before, forecastKey: 'x@2026-11-30T09', outdoorMean: 90 };
    expect(planDiff(before, after, THRESHOLD)).toEqual({
      outdoor: { from: 140, to: 90 },
      added: [],
      removed: [],
      moved: [],
    });
  });

  it('stays quiet for a small outdoor change with the same steps', () => {
    const after = { ...before, forecastKey: 'x@2026-11-29T14', outdoorMean: 150 };
    expect(planDiff(before, after, THRESHOLD)).toBeNull();
  });

  it('leaves out the outdoor line when only the steps changed', () => {
    const after: PlanSnapshot = {
      ...before,
      forecastKey: 'x@2026-11-29T14',
      outdoorMean: 145,
      items: before.items.slice(0, 2),
    };
    expect(planDiff(before, after, THRESHOLD)).toEqual({
      outdoor: null,
      added: [],
      removed: ['close-kitchen-door'],
      moved: [],
    });
  });
});
