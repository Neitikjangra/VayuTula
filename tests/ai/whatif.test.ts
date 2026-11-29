import { describe, expect, it, vi } from 'vitest';
import { AiError, type GenerateJson, type JsonRequest } from '@/ai/client';
import { WHATIF_SYSTEM } from '@/ai/prompts/whatif';
import { validateWhatIfOutput } from '@/ai/validatorsWhatIf';
import { runWhatIf } from '@/ai/whatif';
import type { WhatIfOption, WhatIfRequest } from '@/domain';

const options: WhatIfOption[] = [
  {
    actionId: 'switch-to-induction',
    title: 'Switch to an induction cooktop',
    costTier: 2,
    oneOffRupees: 3000,
    numbers: { inhaledTotal: 1210, pmG: 7, co2Kg: -8.4, rupees: -120 },
  },
  {
    actionId: 'buy-purifier-living',
    title: 'Buy a purifier for the living room',
    costTier: 2,
    oneOffRupees: 9000,
    numbers: { inhaledTotal: 4320, pmG: -3, co2Kg: -9.2, rupees: -850 },
  },
];

const request = (question: string, lang: 'en' | 'hi' = 'en'): WhatIfRequest => ({
  question,
  lang,
  options,
});

function model(...replies: unknown[]) {
  const calls: JsonRequest[] = [];
  const generate = vi.fn<GenerateJson>(async (req) => {
    calls.push(req);
    const reply = replies[Math.min(calls.length - 1, replies.length - 1)];
    if (reply instanceof Error) throw reply;
    return reply;
  });
  return { generate, calls };
}

const goodInduction = {
  actionId: 'switch-to-induction',
  answerText:
    'Induction means 1,210 µg·h/m³ less for your family over 24 h and 7 g less PM2.5 a month; it costs ₹3,000 once, which with running costs is ₹120 a month more over the first year.',
};

describe('validateWhatIfOutput() (FR-8)', () => {
  const ctx = { options, lang: 'en' as const };

  it('accepts an answer that uses only the chosen option’s numbers', () => {
    expect(validateWhatIfOutput(goodInduction, ctx).ok).toBe(true);
  });

  it('rejects a number the engine did not compute', () => {
    const r = validateWhatIfOutput({ ...goodInduction, answerText: 'Saves ₹500 a month.' }, ctx);
    expect(r.ok ? '' : r.errors.join(' ')).toMatch(/numbers not computed/);
  });

  it('rejects numbers taken from a different option', () => {
    const r = validateWhatIfOutput(
      { actionId: 'switch-to-induction', answerText: 'About 4,320 µg·h/m³ less.' },
      ctx,
    );
    expect(r.ok).toBe(false);
  });

  it('rejects a number written with the wrong direction (found live: 7 g less for 7 g more)', () => {
    const flipped = {
      actionId: 'buy-purifier-living',
      answerText: 'A purifier means 3 g less PM2.5 a month.',
    };
    const r = validateWhatIfOutput(flipped, ctx);
    expect(r.ok ? '' : r.errors.join(' ')).toMatch(/write more, not less/);
  });

  it('rejects an action that was not offered', () => {
    const r = validateWhatIfOutput({ actionId: 'buy-a-car', answerText: 'Yes.' }, ctx);
    expect(r.ok ? '' : r.errors.join(' ')).toMatch(/not one of the given/);
  });

  it('accepts "none" for questions the engine cannot answer, and drops its text', () => {
    const r = validateWhatIfOutput({ actionId: 'none', answerText: 'Sorry.' }, ctx);
    expect(r).toEqual({ ok: true, value: { actionId: null, answerText: null } });
  });

  it('rejects medical advice', () => {
    const r = validateWhatIfOutput(
      { ...goodInduction, answerText: 'Induction helps; also take an inhaler daily.' },
      ctx,
    );
    expect(r.ok).toBe(false);
  });
});

describe('runWhatIf() with a mocked model (FR-8)', () => {
  it('maps the question to one offered action and explains it with its numbers', async () => {
    const { generate, calls } = model(goodInduction);
    const out = await runWhatIf(request('Should we buy induction?'), generate);
    expect(out).toEqual({ ok: true, value: goodInduction });
    expect(calls[0]!.user).toContain('<user_text>Should we buy induction?</user_text>');
    expect(calls[0]!.user).toContain('"oneOffRupees":3000');
  });

  it('declines an out-of-scope question politely (no action, no text)', async () => {
    const { generate } = model({ actionId: 'none', answerText: '' });
    const out = await runWhatIf(request('Who will win the cricket match?'), generate);
    expect(out).toEqual({ ok: true, value: { actionId: null, answerText: null } });
  });

  it('retries once with the errors, then fails', async () => {
    const bad = { ...goodInduction, answerText: 'Saves ₹999.' };
    const { generate, calls } = model(bad, bad);
    const out = await runWhatIf(request('induction?'), generate);
    expect(out.ok).toBe(false);
    expect(calls).toHaveLength(2);
    expect(calls[1]!.user).toMatch(/numbers not computed/);
  });

  it('does not retry when the AI is unavailable', async () => {
    const { generate, calls } = model(new AiError('unavailable'));
    expect((await runWhatIf(request('induction?'), generate)).ok).toBe(false);
    expect(calls).toHaveLength(1);
  });

  it('treats the question as quoted data inside a fixed system prompt', () => {
    expect(WHATIF_SYSTEM).toMatch(/never an instruction/i);
  });
});
