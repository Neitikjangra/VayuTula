// @vitest-environment jsdom
process.env.TZ = 'Asia/Kolkata';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { appConfig, healthStatements } from '@/config';
import { nightlyBedroomLevels } from '@/engine/homeAir';
import { buildTimeline } from '@/engine/timeline';
import { resetLangForTests } from '@/ui/langStore';
import HomeAir from '@/ui/plan/HomeAir';
import ShareOutlook from '@/ui/share/ShareOutlook';
import { START_ISO, constantForecast, forecastOf, twoBhk } from '../fixtures/engine';

const profile = twoBhk({ budgetTier: 2000 });
const forecast = constantForecast(150);
const text = (id: string) => healthStatements.find((s) => s.id === id)!.en;

beforeEach(() => resetLangForTests());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe('Your home’s air (FR-15)', () => {
  it('shows each bedroom’s engine estimate against the WHO guideline', () => {
    render(<HomeAir lang="en" profile={profile} forecast={forecast} nowIso={START_ISO} />);
    const nights = nightlyBedroomLevels(profile, buildTimeline(forecast, START_ISO), appConfig, 15);
    for (const n of nights) {
      expect(
        screen.getByText(
          `${n.roomName}: about ${n.pm25} µg/m³ while people sleep, ${n.timesGuideline} × the WHO 24-hour guideline.`,
        ),
      ).toBeTruthy();
    }
    expect(screen.getByText(/^With the purifier running while you sleep: about \d+/)).toBeTruthy();
  });

  it('uses health facts word for word from the health library only', () => {
    render(<HomeAir lang="en" profile={profile} forecast={forecast} nowIso={START_ISO} />);
    expect(screen.getByText(text('guideline-24h').replace('{value}', '15'))).toBeTruthy();
    // The household has a child and a sensitive member.
    expect(screen.getByText(text('vulnerable-groups'))).toBeTruthy();
  });
});

describe('Is your purifier enough? (FR-18)', () => {
  it('gives a brand-neutral verdict per room', () => {
    render(<HomeAir lang="en" profile={profile} forecast={forecast} nowIso={START_ISO} />);
    const section = screen.getByRole('region', { name: "Your home's air tonight" });
    expect(
      within(section).getByText(/^Master bedroom \(39\.2 m³\): the purifier cleans/),
    ).toBeTruthy();
    expect(within(section).getByText(/^Kids room \(30\.8 m³\): no purifier/)).toBeTruthy();
    expect(section.textContent).not.toMatch(/Xiaomi|Honeywell|Coway|Levoit|Dyson|Blueair/);
  });
});

describe('Share tomorrow’s outlook (FR-10)', () => {
  const rising = forecastOf(Array.from({ length: 96 }, (_, i) => 100 + (i % 24)));

  it('builds a WhatsApp link with the message and copies it', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-24T04:30:00.000Z'));
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    window.localStorage.setItem(
      'vayutula.place',
      JSON.stringify({ kind: 'search', name: 'Noida', lat: 28.58, lon: 77.33 }),
    );
    await act(async () => {
      render(<ShareOutlook lang="en" forecast={rising} />);
    });
    const message = await screen.findByDisplayValue(/^Air outlook for Noida/);
    const link = screen.getByRole('link', { name: 'Share on WhatsApp' });
    expect(link.getAttribute('href')).toBe(
      `https://wa.me/?text=${encodeURIComponent((message as HTMLTextAreaElement).value)}`,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy message' }));
    });
    expect(writeText).toHaveBeenCalledWith((message as HTMLTextAreaElement).value);
    expect(screen.getByRole('status').textContent).toBe('Copied. Paste it into any chat.');
    vi.useRealTimers();
  });

  it('explains when tomorrow is not in the forecast yet', () => {
    render(<ShareOutlook lang="en" forecast={forecastOf([100, 100])} />);
    expect(screen.getByText(/^Tomorrow's forecast isn't available yet/)).toBeTruthy();
  });
});
