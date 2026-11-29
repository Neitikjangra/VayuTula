import * as z from 'zod/mini';
import { PlanNumbersSchema } from './plan';

/** FR-8: questions are short; the option list is every action the engine can simulate here. */
export const MAX_WHATIF_CHARS = 300;
export const MAX_WHATIF_OPTIONS = 30;
export const MAX_WHATIF_ANSWER_CHARS = 300;

/** One change the engine has already computed for this home (no names, no location). */
export const WhatIfOptionSchema = z.object({
  actionId: z.string().check(z.regex(/^[a-z0-9-]+$/), z.maxLength(60)),
  title: z.string().check(z.trim(), z.minLength(1), z.maxLength(120)),
  costTier: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  /** One-off purchase price in ₹ (0 for free actions), from config. */
  oneOffRupees: z.int().check(z.gte(0), z.lte(200_000)),
  numbers: PlanNumbersSchema,
});
export type WhatIfOption = z.infer<typeof WhatIfOptionSchema>;

/** Body of POST /api/whatif. */
export const WhatIfRequestSchema = z.object({
  question: z.string().check(z.trim(), z.minLength(1), z.maxLength(MAX_WHATIF_CHARS)),
  lang: z.enum(['en', 'hi']),
  options: z.array(WhatIfOptionSchema).check(z.minLength(1), z.maxLength(MAX_WHATIF_OPTIONS)),
});
export type WhatIfRequest = z.infer<typeof WhatIfRequestSchema>;

/**
 * Reply of POST /api/whatif. actionId null means the question is not one the engine can answer
 * (the UI then says so and offers the questions it can answer).
 */
export const WhatIfResponseSchema = z.object({
  actionId: z.nullable(z.string()),
  answerText: z.nullable(z.string().check(z.maxLength(MAX_WHATIF_ANSWER_CHARS))),
  symptomNotice: z.boolean(),
});
export type WhatIfResponse = z.infer<typeof WhatIfResponseSchema>;
