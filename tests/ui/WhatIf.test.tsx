// @vitest-environment jsdom
process.env.TZ = 'Asia/Kolkata';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { WhatIfRequest } from '@/domain';
import { resetLangForTests } from '@/ui/langStore';
import WhatIf from '@/ui/plan/WhatIf';
import { START_ISO, constantForecast, twoBhk } from '../fixtures/engine';

const profile = twoBhk({ budgetTier: 0 });
const forecast = constantForecast(150);
const sent: WhatIfRequest[] = [];
let reply: () => Response;

beforeEach(() => {
  resetLangForTests();
  sent.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)) as WhatIfRequest);
      return reply();
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const card = () => screen.getByRole('region', { name: 'Ask "what if"' });

async function ask(question: string) {
  fireEvent.change(within(card()).getByLabelText('Your question'), {
    target: { value: question },
  });
  await act(async () => {
    fireEvent.click(within(card()).getByRole('button', { name: 'Ask' }));
  });
}

describe('What-if (FR-8)', () => {
  it('sends only the question and the engine’s options (no names), then shows the answer', async () => {
    reply = () =>
      Response.json({
        actionId: 'switch-to-induction',
        answerText: 'Induction keeps cooking smoke down.',
        symptomNotice: false,
      });
    render(<WhatIf lang="en" profile={profile} forecast={forecast} nowIso={START_ISO} />);
    await ask('Should we buy induction?');
    expect(sent[0]!.options.map((o) => o.actionId)).toContain('switch-to-induction');
    expect(JSON.stringify(sent[0])).not.toMatch(/Mum|Dad|Dadi|Kid|Noida|28\.58/);
    const answer = within(card()).getByRole('heading', { level: 4 }).closest('div')!;
    expect(within(answer).getByText('AI-written reason')).toBeTruthy();
    expect(within(answer).getByText('Induction keeps cooking smoke down.')).toBeTruthy();
    expect(within(answer).getByText('Breathe in')).toBeTruthy();
    expect(within(answer).getByText(/^One-off price: ₹3,000/)).toBeTruthy();
  });

  it('declines a question the engine cannot answer, and offers ones it can', async () => {
    reply = () => Response.json({ actionId: null, answerText: null, symptomNotice: false });
    render(<WhatIf lang="en" profile={profile} forecast={forecast} nowIso={START_ISO} />);
    await ask('Will it rain tomorrow?');
    expect(within(card()).getByText(/^I can't answer that yet/)).toBeTruthy();
    expect(within(card()).getAllByRole('button', { name: /^What if: / }).length).toBeGreaterThan(0);
  });

  it('answers a suggestion straight from the engine, even with the AI down', async () => {
    reply = () => new Response(null, { status: 503 });
    render(<WhatIf lang="en" profile={profile} forecast={forecast} nowIso={START_ISO} />);
    await ask('anything');
    expect(within(card()).getByText(/^The AI helper didn't answer/)).toBeTruthy();
    fireEvent.click(within(card()).getAllByRole('button', { name: /^What if: / })[0]!);
    expect(
      within(card()).getByText('Here is what this change would do for your home:'),
    ).toBeTruthy();
    expect(within(card()).queryByText('AI-written reason')).toBeNull();
  });

  it('shows the see-a-doctor statement when the question mentions symptoms', async () => {
    reply = () =>
      Response.json({ actionId: 'switch-to-induction', answerText: null, symptomNotice: true });
    render(<WhatIf lang="en" profile={profile} forecast={forecast} nowIso={START_ISO} />);
    await ask('My son wheezes, should we buy induction?');
    expect(within(card()).getByRole('alert').textContent).toMatch(/consult a doctor/);
  });
});
