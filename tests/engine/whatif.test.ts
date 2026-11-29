import { describe, expect, it } from 'vitest';
import { appConfig } from '@/config';
import { rankActions } from '@/engine/rank';
import { whatIfOptions } from '@/engine/whatif';
import { START_ISO, constantForecast, twoBhk } from '../fixtures/engine';

const forecast = constantForecast(150);

describe('whatIfOptions() (FR-8)', () => {
  it('includes changes above the household budget, so "should we buy induction?" works at ₹0', () => {
    const profile = twoBhk({ budgetTier: 0 });
    const ids = whatIfOptions(profile, forecast, START_ISO, appConfig).map((o) => o.action.id);
    expect(ids).toContain('switch-to-induction');
    expect(rankActions(profile, forecast, START_ISO).map((r) => r.action.id)).not.toContain(
      'switch-to-induction',
    );
  });

  it('gives exactly the engine numbers the ranked list shows for the same action', () => {
    const profile = twoBhk({ budgetTier: 15000 });
    const options = whatIfOptions(profile, forecast, START_ISO, appConfig);
    for (const r of rankActions(profile, forecast, START_ISO)) {
      expect(options.find((o) => o.action.id === r.action.id)?.tula).toEqual(r.tula);
    }
  });

  it('reuses simulations it is given instead of running them again', () => {
    const profile = twoBhk({ budgetTier: 0 });
    const ranked = rankActions(profile, forecast, START_ISO);
    const marked = ranked.map((r) => ({
      action: r.action,
      tula: { ...r.tula, co2AvoidedKg: 999 },
    }));
    const options = whatIfOptions(profile, forecast, START_ISO, appConfig, marked);
    for (const r of ranked) {
      expect(options.find((o) => o.action.id === r.action.id)?.tula.co2AvoidedKg).toBe(999);
    }
  });

  it('leaves out actions that do not apply to this home', () => {
    const home = twoBhk({
      sources: { incensePerDay: 2, coilNightsPerWeek: 0, smokerIndoors: false },
    });
    const ids = whatIfOptions(home, forecast, START_ISO, appConfig).map((o) => o.action.id);
    // This home burns no coils and nobody smokes indoors.
    expect(ids).not.toContain('vaporiser-instead-of-coil');
    expect(ids).not.toContain('smoke-outside');
  });
});
