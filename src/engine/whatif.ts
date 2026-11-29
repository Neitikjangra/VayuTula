import type { AppConfig } from '@/config';
import type { ActionDef, Forecast, Profile, TulaScore } from '@/domain';
import { isApplicable } from './applicability';
import { baselineScenario } from './scenario';
import { buildTimeline } from './timeline';
import { evaluateAction, evaluateScenario } from './tula';

/** FR-8: one change the engine has simulated for this home. */
export interface WhatIfChoice {
  action: ActionDef;
  tula: TulaScore;
}

/**
 * Every change that applies to this home, simulated, whatever its price: a what-if may ask about
 * something above today's budget ("should we buy induction?"). Same numbers as the ranked list.
 */
export function whatIfOptions(
  profile: Profile,
  forecast: Forecast,
  startIso: string,
  cfg: AppConfig,
): WhatIfChoice[] {
  const timeline = buildTimeline(forecast, startIso);
  const baseline = evaluateScenario(profile, baselineScenario(profile, cfg), timeline, cfg);
  return cfg.actions
    .filter((action) => isApplicable(action, profile))
    .map((action) => ({ action, tula: evaluateAction(profile, action, timeline, cfg, baseline) }));
}
