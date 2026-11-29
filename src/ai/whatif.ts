import type { WhatIfRequest } from '@/domain';
import { aiDeadline, generateJson, isUnavailable, type GenerateJson } from './client';
import { retryNote } from './prompts/intake';
import { WHATIF_JSON_SCHEMA, WHATIF_SYSTEM, buildWhatIfPrompt } from './prompts/whatif';
import { validateWhatIfOutput, type WhatIfModelOutput } from './validatorsWhatIf';

const MAX_OUTPUT_TOKENS = 400;

export type WhatIfResult = { ok: true; value: WhatIfModelOutput } | { ok: false; error: unknown };

/**
 * FR-8: the model maps the question to one change the engine already computed and explains it
 * with those numbers only. One retry with the errors; then the UI says it can't answer yet.
 */
export async function runWhatIf(
  req: WhatIfRequest,
  generate: GenerateJson = generateJson,
): Promise<WhatIfResult> {
  const prompt = buildWhatIfPrompt(req);
  const ctx = { options: req.options, lang: req.lang };
  const deadline = aiDeadline();
  let note = '';
  let error: unknown = new Error('no attempt');
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await generate({
        system: WHATIF_SYSTEM,
        user: prompt + note,
        schema: WHATIF_JSON_SCHEMA,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        deadline,
      });
      const checked = validateWhatIfOutput(raw, ctx);
      if (checked.ok) return { ok: true, value: checked.value };
      note = retryNote(checked.errors);
      error = new Error('invalid model output');
    } catch (caught) {
      error = caught;
      if (isUnavailable(caught)) break;
    }
  }
  return { ok: false, error };
}
