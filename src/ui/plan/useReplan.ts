'use client';

import { useEffect, useMemo, useState } from 'react';
import * as z from 'zod/mini';
import { appConfig } from '@/config';
import { numberValue } from '@/domain';
import { planDiff, type PlanDiff, type PlanSnapshot } from '@/engine/replan';

const KEY = 'vayutula.lastPlan';
const Hour = z.int().check(z.gte(0), z.lte(24));
const Window = z.nullable(z.object({ fromHour: Hour, toHour: Hour }));
const StoredSchema = z.object({
  home: z.string().check(z.maxLength(64)),
  forecastKey: z.string().check(z.maxLength(80)),
  outdoorMean: z.number(),
  items: z
    .array(z.object({ actionId: z.string().check(z.maxLength(60)), window: Window }))
    .check(z.maxLength(8)),
});
type Stored = PlanSnapshot & { home: string };

function load(): Stored | null {
  try {
    const parsed = StoredSchema.safeParse(JSON.parse(window.localStorage.getItem(KEY) ?? 'null'));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function save(s: Stored): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage blocked: no diff next time, the plan still shows.
  }
}

/**
 * FR-9: compares this plan with the one shown for the previous forecast of the same home.
 * `home` changes when the profile changes, so an edited home never shows a diff.
 */
export function useReplan(current: PlanSnapshot, home: string) {
  const [dismissed, setDismissed] = useState(false);
  // The plan shown for the previous forecast: read once per forecast, before this one is saved.
  const base = useMemo(() => {
    const stored = load();
    return stored && stored.forecastKey !== current.forecastKey ? stored : null;
  }, [current.forecastKey]);
  const saved = JSON.stringify({ ...current, home });
  useEffect(() => save(JSON.parse(saved) as Stored), [saved]);
  const threshold = numberValue(appConfig.ranking.replan.thresholdUgM3);
  const diff: PlanDiff | null =
    base && base.home === home && !dismissed ? planDiff(base, current, threshold) : null;
  return { diff, dismiss: () => setDismissed(true) };
}
