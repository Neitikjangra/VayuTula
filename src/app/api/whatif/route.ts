import { detectSymptoms } from '@/ai/health';
import { runWhatIf } from '@/ai/whatif';
import { WhatIfRequestSchema, type WhatIfResponse } from '@/domain';
import { NO_STORE, aiRateLimiter, jsonError, logFailure, rateLimited, readJsonBody } from '@/lib';

/** Vercel: above the 20 s AI budget (AI_BUDGET_MS), so a slow AI never drops the connection. */
export const maxDuration = 30;

const MAX_BODY_BYTES = 16_384;

/**
 * POST /api/whatif — the AI maps a question to one change the engine computed and explains it
 * with those numbers only (FR-8). 503 when the AI cannot answer; the UI then says so.
 */
export async function POST(request: Request): Promise<Response> {
  const limited = rateLimited(aiRateLimiter, request);
  if (limited) return limited;
  const body = await readJsonBody(request, MAX_BODY_BYTES);
  if (!body.ok) return body.response;
  const parsed = WhatIfRequestSchema.safeParse(body.value);
  if (!parsed.success) return jsonError(400, 'invalid_request');
  const symptomNotice = detectSymptoms(parsed.data.question);
  const result = await runWhatIf(parsed.data);
  if (!result.ok) {
    logFailure('whatif', result.error);
    return Response.json(
      { error: 'ai_unavailable', symptomNotice },
      { status: 503, headers: NO_STORE },
    );
  }
  const reply: WhatIfResponse = { ...result.value, symptomNotice };
  return Response.json(reply, { headers: NO_STORE });
}
