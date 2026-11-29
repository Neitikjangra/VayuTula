// @vitest-environment jsdom
process.env.TZ = 'Asia/Kolkata';

import { beforeAll, describe, expect, it } from 'vitest';
import { appConfig } from '@/config';
import { FlatPlanSchema, numberValue, type FlatPlan } from '@/domain';
import { mergeFlats } from '@/engine/society';
import { loadLang } from '@/i18n';
import { planData } from '@/ui/plan/planData';
import { decodePlanCodes, encodePlanCode, flatPlanFrom } from '@/ui/society/planCode';
import { MAX_SOCIETY_CHARS, societyMessage } from '@/ui/society/societyMessage';
import { START_ISO, constantForecast, twoBhk } from '../fixtures/engine';

beforeAll(async () => {
  await loadLang('hi');
});

const profile = twoBhk({ budgetTier: 2000 });
const result = planData(profile, constantForecast(150), START_ISO, 'en');
if (!result.ok) throw new Error('fixture has no plan');
const plan = {
  source: 'template' as const,
  items: result.data.candidates.slice(0, 4).map((c) => ({ actionId: c.actionId, whyText: null })),
};

describe('plan codes (FR-17)', () => {
  const mine = flatPlanFrom(profile, plan, result.data);

  it('holds only counts, the outdoor average and action ids', () => {
    expect(FlatPlanSchema.parse(mine)).toEqual(mine);
    expect(mine.h).toEqual([4, 1, 1, 1]);
    expect(mine.s).toEqual(plan.items.map((i) => i.actionId));
    const code = encodePlanCode(mine);
    const decoded = atob(code.slice(4).replace(/-/g, '+').replace(/_/g, '/'));
    expect(decoded).not.toMatch(/Mum|Dad|Dadi|Kid|Noida|Master|28\.5|77\.3/);
  });

  it('round-trips and lists only things with a one-off price as buys', () => {
    const code = encodePlanCode(mine);
    expect(code.startsWith('VT1.')).toBe(true);
    expect(decodePlanCodes(code).flats).toEqual([mine]);
    for (const id of mine.b) {
      const action = appConfig.actions.find((a) => a.id === id)!;
      expect(numberValue(action.oneOffRupees)).toBeGreaterThan(0);
    }
  });

  it('merges duplicate codes and skips invalid lines, saying how many', () => {
    const other: FlatPlan = { v: 1, h: [2, 0, 0, 0], o: 170, s: ['skip-incense'], b: [] };
    const text = [
      encodePlanCode(mine),
      `  ${encodePlanCode(mine)}  `,
      'hello',
      'VT1.not-base64!',
      encodePlanCode(other),
    ].join('\n');
    expect(decodePlanCodes(text)).toEqual({ flats: [mine, other], duplicates: 1, invalid: 2 });
  });
});

describe('society message (FR-17)', () => {
  const flats: FlatPlan[] = [
    {
      v: 1,
      h: [4, 1, 1, 1],
      o: 180,
      s: ['skip-incense', 'close-kitchen-door'],
      b: ['diy-box-fan-filter'],
    },
    { v: 1, h: [2, 0, 0, 0], o: 170, s: ['skip-incense'], b: [] },
    {
      v: 1,
      h: [5, 2, 1, 2],
      o: 190,
      s: ['skip-incense', 'cook-with-lid'],
      b: ['diy-box-fan-filter', 'seal-window-gaps'],
    },
  ];
  const summary = mergeFlats(flats, appConfig);

  it('gives the totals, the shared steps and the group order with prices', () => {
    const text = societyMessage('en', summary, 'https://vayutula.vercel.app');
    expect(text).toContain('3 flats');
    expect(text).toContain('11 people');
    expect(text).toMatch(/Skip incense.*\(3 flats\)/);
    expect(text).toContain('₹2,000 a flat × 2 = ₹4,000');
  });

  it.each(['en', 'hi'] as const)(
    'stays under 1,000 characters in %s, even for a big society',
    (lang) => {
      const big = mergeFlats(
        Array.from({ length: 60 }, (_, i) => ({
          ...flats[i % 3]!,
          s: appConfig.actions.slice(i % 10, (i % 10) + 5).map((a) => a.id),
          b: appConfig.actions
            .filter((a) => numberValue(a.oneOffRupees) > 0)
            .slice(0, 3)
            .map((a) => a.id),
        })),
        appConfig,
      );
      expect(societyMessage(lang, big, 'https://vayutula.vercel.app').length).toBeLessThan(
        MAX_SOCIETY_CHARS,
      );
    },
  );
});
