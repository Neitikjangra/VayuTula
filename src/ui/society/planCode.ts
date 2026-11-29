import {
  FlatPlanSchema,
  MAX_PLAN_CODE_CHARS,
  MAX_SOCIETY_FLATS,
  numberValue,
  PLAN_CODE_PREFIX,
  type FlatPlan,
  type PlanResponse,
  type Profile,
} from '@/domain';
import { householdSummary } from '@/engine/plan';
import type { PlanData } from '../plan/planData';

const MAX_BUYS = 3;
const MAX_STEPS = 5;

/** This flat's share for the society pack: counts, outdoor average, plan steps, best buys. */
export function flatPlanFrom(profile: Profile, plan: PlanResponse, data: PlanData): FlatPlan {
  const h = householdSummary(profile);
  const buys = data.ranked
    .filter((r) => numberValue(r.action.oneOffRupees) > 0)
    .slice(0, MAX_BUYS)
    .map((r) => r.action.id);
  return {
    v: 1,
    h: [Math.max(1, h.people), h.children, h.elders, h.sensitive],
    o: Math.round(data.request.outdoorMean),
    s: plan.items.slice(0, MAX_STEPS).map((i) => i.actionId),
    b: buys,
  };
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

function fromBase64Url(text: string): string {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** "VT1." + base64url(JSON): short, safe to paste anywhere, readable by any VayuTula. */
export function encodePlanCode(flat: FlatPlan): string {
  return PLAN_CODE_PREFIX + toBase64Url(new TextEncoder().encode(JSON.stringify(flat)));
}

function decodeOne(code: string): FlatPlan | null {
  if (!code.startsWith(PLAN_CODE_PREFIX) || code.length > MAX_PLAN_CODE_CHARS) return null;
  try {
    const parsed = FlatPlanSchema.safeParse(JSON.parse(fromBase64Url(code.slice(4))));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** One code per line. Identical codes count once; anything unreadable is skipped and counted. */
export function decodePlanCodes(text: string): {
  flats: FlatPlan[];
  duplicates: number;
  invalid: number;
} {
  const lines = text
    .split(/\s+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const unique = [...new Set(lines)].slice(0, MAX_SOCIETY_FLATS);
  const flats = unique.map(decodeOne);
  return {
    flats: flats.filter((f): f is FlatPlan => f !== null),
    duplicates: lines.length - new Set(lines).size,
    invalid: flats.filter((f) => f === null).length,
  };
}
