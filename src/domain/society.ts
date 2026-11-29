import * as z from 'zod/mini';

/** FR-17: what one flat shares with its society. Counts and action ids only: no names, no place. */
export const FlatPlanSchema = z.object({
  v: z.literal(1),
  /** People, children, elders, sensitive members. */
  h: z.tuple([
    z.int().check(z.gte(1), z.lte(12)),
    z.int().check(z.gte(0), z.lte(12)),
    z.int().check(z.gte(0), z.lte(12)),
    z.int().check(z.gte(0), z.lte(12)),
  ]),
  /** Next-24 h outdoor PM2.5 average the plan was made for (µg/m³). */
  o: z.int().check(z.gte(0), z.lte(2000)),
  /** Today's plan steps, in order. */
  s: z
    .array(z.string().check(z.regex(/^[a-z0-9-]+$/), z.maxLength(60)))
    .check(z.minLength(1), z.maxLength(5)),
  /** Things worth buying for this flat (one-off price above ₹0), best first. */
  b: z.array(z.string().check(z.regex(/^[a-z0-9-]+$/), z.maxLength(60))).check(z.maxLength(3)),
});
export type FlatPlan = z.infer<typeof FlatPlanSchema>;

/** Plan codes are "VT1." + base64url(JSON); this keeps a pasted list bounded. */
export const PLAN_CODE_PREFIX = 'VT1.';
export const MAX_PLAN_CODE_CHARS = 600;
export const MAX_SOCIETY_FLATS = 60;
