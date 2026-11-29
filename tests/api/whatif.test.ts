import type * as AiClient from '@/ai/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WhatIfResponseSchema } from '@/domain';

const generateJson = vi.fn();
vi.mock('@/ai/client', async (importOriginal) => ({
  ...(await importOriginal<typeof AiClient>()),
  generateJson: (req: unknown) => generateJson(req),
}));

const { POST } = await import('@/app/api/whatif/route');

afterEach(() => {
  generateJson.mockReset();
  vi.restoreAllMocks();
});

let ip = 0;
function post(body: unknown) {
  ip += 1;
  return POST(
    new Request('http://localhost/api/whatif', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.1.0.${ip}` },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

const valid = {
  question: 'Should we buy induction? My son wheezes at night.',
  lang: 'en',
  options: [
    {
      actionId: 'switch-to-induction',
      title: 'Switch to an induction cooktop',
      costTier: 2,
      oneOffRupees: 3000,
      numbers: { inhaledTotal: 1210, pmG: 7, co2Kg: -8.4, rupees: -120 },
    },
  ],
};

describe('POST /api/whatif (FR-8)', () => {
  it('answers with the chosen action and an engine-number explanation', async () => {
    generateJson.mockResolvedValue({
      actionId: 'switch-to-induction',
      answerText: 'Induction means 1,210 µg·h/m³ less over 24 h; it costs ₹3,000 once.',
    });
    const res = await post(valid);
    expect(res.status).toBe(200);
    const body = WhatIfResponseSchema.parse(await res.json());
    expect(body.actionId).toBe('switch-to-induction');
    // "wheezes" is a symptom: the UI shows the fixed see-a-doctor statement.
    expect(body.symptomNotice).toBe(true);
  });

  it('returns 503 (not a guess) when the AI cannot answer', async () => {
    generateJson.mockRejectedValue(new Error('down'));
    const res = await post(valid);
    expect(res.status).toBe(503);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it.each([
    ['an empty question', { ...valid, question: ' ' }],
    ['a question over 300 characters', { ...valid, question: 'x'.repeat(301) }],
    ['no options', { ...valid, options: [] }],
    ['a bad action id', { ...valid, options: [{ ...valid.options[0], actionId: 'DROP TABLE' }] }],
  ])('rejects %s with 400', async (_label, body) => {
    expect((await post(body)).status).toBe(400);
    expect(generateJson).not.toHaveBeenCalled();
  });

  it('rejects a body that is not JSON', async () => {
    expect((await post('not json')).status).toBe(400);
  });
});
