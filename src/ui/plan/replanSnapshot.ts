import type { PlanResponse, Profile } from '@/domain';
import type { PlanSnapshot } from '@/engine/replan';
import type { PlanData } from './planData';

/** The plan as shown: its forecast, outdoor average, steps and their time windows. */
export function snapshotOf(plan: PlanResponse, data: PlanData): PlanSnapshot {
  return {
    forecastKey: data.forecastKey,
    outdoorMean: data.request.outdoorMean,
    items: plan.items.map((item) => ({
      actionId: item.actionId,
      window: data.candidates.find((c) => c.actionId === item.actionId)?.timeWindow ?? null,
    })),
  };
}

/** Short fingerprint of the home (on this device only): changes whenever the profile does. */
export function homeKey(profile: Profile): string {
  // The language does not change the home, so switching it never shows a diff.
  const text = JSON.stringify({ ...profile, lang: null });
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}
