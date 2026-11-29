import { describe, expect, it } from 'vitest';
import { appConfig } from '@/config';
import { templatePlan } from '@/domain';
import { rankActions } from '@/engine/rank';
import { planData } from '@/ui/plan/planData';
import { sampleProfile } from '@/ui/samples';
import { START_ISO, constantForecast } from '../fixtures/engine';

const forecast = constantForecast(180);
const noida = sampleProfile('budget-noida', 'en');

describe('"Skip the coil in the bedroom tonight" (free action, Liu et al. 2003)', () => {
  it('is a free, low-effort action for homes that burn coils, with a cited source', () => {
    const action = appConfig.actions.find((a) => a.id === 'skip-coil-tonight')!;
    expect(action).toMatchObject({ costTier: 0, effort: 1, modifies: { type: 'skipCoil' } });
    expect(action.citation.source).toMatch(/PMC1241646/);
  });

  it('reaches the plan of the ₹0 Noida sample home (coils 3 nights a week)', () => {
    const result = planData(noida, forecast, START_ISO, 'en');
    if (!result.ok) throw new Error('no plan');
    const plan = templatePlan(result.data.candidates);
    expect(plan.items.map((i) => i.actionId)).toContain('skip-coil-tonight');
    const step = result.data.candidates.find((c) => c.actionId === 'skip-coil-tonight')!;
    expect(step.numbers.inhaledTotal).toBeGreaterThan(0);
    // It covers the night: the coil hours from config.
    expect(step.timeWindow).toEqual({ fromHour: 21, toHour: 5 });
  });

  it('keeps free-first order', () => {
    const ranked = rankActions(noida, forecast, START_ISO);
    const tiers = ranked.map((r) => r.action.costTier);
    expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
  });

  it('does not apply to a home without coils', () => {
    const home = sampleProfile('family-gurugram', 'en');
    const ids = rankActions(home, forecast, START_ISO).map((r) => r.action.id);
    expect(ids).not.toContain('skip-coil-tonight');
  });
});
