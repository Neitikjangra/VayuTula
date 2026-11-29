// @vitest-environment jsdom
process.env.TZ = 'Asia/Kolkata';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { resetLangForTests } from '@/ui/langStore';
import PlanSection from '@/ui/plan/PlanSection';
import { homeKey } from '@/ui/plan/replanSnapshot';
import { constantForecast, twoBhk } from '../fixtures/engine';

const profile = twoBhk({ budgetTier: 2000 });
const forecast = constantForecast(150);
const NOON = '2026-11-24T06:30:00.000Z';

function storePrevious(over: Record<string, unknown> = {}) {
  window.localStorage.setItem(
    'vayutula.lastPlan',
    JSON.stringify({
      home: homeKey(profile),
      forecastKey: '28.58,77.33@2026-11-23T09',
      outdoorMean: 90,
      items: [
        { actionId: 'skip-incense', window: { fromHour: 19, toHour: 20 } },
        { actionId: 'air-at-cleanest-hour', window: { fromHour: 13, toHour: 14 } },
      ],
      ...over,
    }),
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem('vayutula.profile', JSON.stringify(profile));
  resetLangForTests();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(NOON));
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 503 })),
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function renderPlan() {
  await act(async () => {
    render(<PlanSection forecast={forecast} />);
  });
}

const diffCard = () => screen.queryByRole('region', { name: 'What changed since your last plan' });

describe('replan diff (FR-9)', () => {
  it('lists what changed after a forecast change, and the outdoor change as the reason', async () => {
    storePrevious();
    await renderPlan();
    const card = diffCard()!;
    expect(
      within(card).getByText('Outdoor PM2.5, next 24 h average: 90 → 150 µg/m³.'),
    ).toBeTruthy();
    expect(within(card).getByText(/^No longer in today's plan: /)).toBeTruthy();
    expect(within(card).getAllByText(/^New today: /).length).toBeGreaterThan(0);
    // Skip incense stays in the plan at the same time, so it is not listed.
    expect(card.textContent).not.toContain('Skip incense');
  });

  it('hides on "Got it"', async () => {
    storePrevious();
    await renderPlan();
    fireEvent.click(within(diffCard()!).getByRole('button', { name: 'Got it' }));
    expect(diffCard()).toBeNull();
  });

  it('stays quiet for the same forecast, and for an edited home', async () => {
    await renderPlan();
    expect(diffCard()).toBeNull();
    cleanup();
    storePrevious({ home: 'another-home' });
    await renderPlan();
    expect(diffCard()).toBeNull();
  });

  it('saves the plan shown, ready for the next forecast', async () => {
    await renderPlan();
    const saved = JSON.parse(window.localStorage.getItem('vayutula.lastPlan')!) as {
      forecastKey: string;
      items: unknown[];
    };
    expect(saved.forecastKey).toMatch(/^28\.58,77\.33@2026-11-24T12$/);
    expect(saved.items.length).toBeGreaterThanOrEqual(3);
  });
});
