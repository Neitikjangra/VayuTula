import * as z from 'zod/mini';
import { BREATHE_IN_HOURS, MAX_WHATIF_ANSWER_CHARS, type WhatIfOption } from '@/domain';
import { signedNumbers } from './direction';
import { textErrors } from './textChecks';
import { stripNulls, type Validation } from './validators';

const WhatIfModelOutputSchema = z.object({
  actionId: z.string(),
  answerText: z.optional(z.string()),
});

/** actionId null: the question is not one the engine can answer (the text is then dropped). */
export interface WhatIfModelOutput {
  actionId: string | null;
  answerText: string | null;
}

export interface WhatIfContext {
  options: WhatIfOption[];
  lang: 'en' | 'hi';
}

/** Numbers an answer may use: the chosen option's displayed values, its price and 24 (h). */
function allowedNumbers(o: WhatIfOption): number[] {
  const { inhaledTotal, pmG, co2Kg, rupees } = o.numbers;
  return [inhaledTotal, pmG, co2Kg, rupees, o.oneOffRupees, BREATHE_IN_HOURS];
}

/** Schema, action, number, health and language checks for the what-if reply (FR-8). */
export function validateWhatIfOutput(
  raw: unknown,
  ctx: WhatIfContext,
): Validation<WhatIfModelOutput> {
  const parsed = WhatIfModelOutputSchema.safeParse(stripNulls(raw));
  if (!parsed.success) return { ok: false, errors: ['reply must be {"actionId","answerText"}'] };
  const { actionId, answerText = '' } = parsed.data;
  if (actionId === 'none') return { ok: true, value: { actionId: null, answerText: null } };
  const option = ctx.options.find((o) => o.actionId === actionId);
  if (!option) return { ok: false, errors: [`${actionId} is not one of the given options`] };
  const errors = textErrors('answerText', answerText, {
    maxChars: MAX_WHATIF_ANSWER_CHARS,
    lang: ctx.lang,
    allowedNumbers: allowedNumbers(option),
    signed: signedNumbers(option.numbers, option.oneOffRupees),
  });
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { actionId, answerText: answerText.trim() } };
}
