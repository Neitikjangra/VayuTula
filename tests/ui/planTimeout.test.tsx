// @vitest-environment jsdom
process.env.TZ = 'Asia/Kolkata';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import { displayTula } from '@/engine/display';
import { onePerGroup } from '@/engine/plan';
import { rankActions } from '@/engine/rank';
import { resetLangForTests } from '@/ui/langStore';
import { PLAN_CLIENT_TIMEOUT_MS } from '@/ui/plan/planClient';
import PlanSection from '@/ui/plan/PlanSection';
import { constantForecast, twoBhk } from '../fixtures/engine';

const forecast = constantForecast(150);
const profile = twoBhk({ budgetTier: 2000 });
const NOON = '2026-11-24T06:30:00.000Z';

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem('vayutula.profile', JSON.stringify(profile));
  resetLangForTests();
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(new Date(NOON));
  // An AI that never answers: the request only ends when it is aborted.
  vi.stubGlobal(
    'fetch',
    vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('aborted', 'AbortError')),
          );
        }),
    ),
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('AI plan timeout (8 s, client-visible)', () => {
  it('keeps the engine plan and says the AI wording is unavailable after 8 s', async () => {
    expect(PLAN_CLIENT_TIMEOUT_MS).toBe(8000);
    await act(async () => {
      render(<PlanSection forecast={forecast} />);
    });
    expect(screen.getByText('Adding AI-written reasons…')).toBeTruthy();
    expect(screen.queryByText('AI wording unavailable, numbers unchanged.')).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PLAN_CLIENT_TIMEOUT_MS + 10);
    });
    expect(screen.getByText('AI wording unavailable, numbers unchanged.')).toBeTruthy();
    expect(screen.queryByText('Adding AI-written reasons…')).toBeNull();
    // Numbers unchanged: the first step still shows the engine's own breathe-in value.
    const top = displayTula(onePerGroup(rankActions(profile, forecast, NOON))[0]!.tula);
    const list = screen.getByRole('list', { name: "Today's plan" });
    expect(list.textContent).toContain(top.inhaledTotal.toLocaleString('en-IN'));
    expect(within(list).queryByText('AI-written reason')).toBeNull();
  });

  it('does not show the note before the limit', async () => {
    await act(async () => {
      render(<PlanSection forecast={forecast} />);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PLAN_CLIENT_TIMEOUT_MS - 1000);
    });
    expect(screen.queryByText('AI wording unavailable, numbers unchanged.')).toBeNull();
  });
});
