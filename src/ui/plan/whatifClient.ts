import type { AppConfig } from '@/config';
import {
  numberValue,
  WhatIfResponseSchema,
  type Forecast,
  type Profile,
  type WhatIfOption,
  type WhatIfRequest,
  type WhatIfResponse,
} from '@/domain';
import { displayTula } from '@/engine/display';
import { whatIfOptions, type WhatIfChoice } from '@/engine/whatif';
import type { Lang } from '@/i18n';
import { actionTitle } from './ActionCard';

/** Longer than the server's 20 s AI budget, so a slow answer still arrives. */
const WHATIF_CLIENT_TIMEOUT_MS = 25_000;
const MAX_OPTIONS = 30;

export type WhatIfOutcome =
  { kind: 'ok'; value: WhatIfResponse } | { kind: 'rateLimited' } | { kind: 'failed' };

/** The engine's what-if choices for this home, with the numbers exactly as displayed. */
export function choicesFor(
  profile: Profile,
  forecast: Forecast,
  nowIso: string,
  cfg: AppConfig,
  known: WhatIfChoice[] = [],
): WhatIfChoice[] {
  return whatIfOptions(profile, forecast, nowIso, cfg, known).slice(0, MAX_OPTIONS);
}

/** What the AI may see of a choice: its id, title, price and displayed numbers. */
export function toOption(lang: Lang, c: WhatIfChoice): WhatIfOption {
  const d = displayTula(c.tula);
  return {
    actionId: c.action.id,
    title: actionTitle(lang, c.action.id),
    costTier: c.action.costTier,
    oneOffRupees: numberValue(c.action.oneOffRupees),
    numbers: { inhaledTotal: d.inhaledTotal, pmG: d.pmG, co2Kg: d.co2Kg, rupees: d.rupees },
  };
}

/** POST /api/whatif. Any failure other than the rate limit means "the AI did not answer". */
export async function postWhatIf(body: WhatIfRequest): Promise<WhatIfOutcome> {
  let response: Response;
  try {
    response = await fetch('/api/whatif', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(WHATIF_CLIENT_TIMEOUT_MS),
    });
  } catch {
    return { kind: 'failed' };
  }
  if (response.status === 429) return { kind: 'rateLimited' };
  if (!response.ok) return { kind: 'failed' };
  const parsed = WhatIfResponseSchema.safeParse(await response.json().catch(() => null));
  return parsed.success ? { kind: 'ok', value: parsed.data } : { kind: 'failed' };
}
