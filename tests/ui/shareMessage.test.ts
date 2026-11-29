// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import type { DayOutlook } from '@/engine/outlook';
import { loadLang } from '@/i18n';
import { MAX_SHARE_CHARS, shareMessage, whatsappLink } from '@/ui/share/shareMessage';
import { twoBhk } from '../fixtures/engine';

beforeAll(async () => {
  await loadLang('hi');
});

const outlook: DayOutlook = {
  date: '2026-11-25',
  mean: 186,
  peak: 265,
  timesGuideline: 12.4,
  worst: { fromHour: 21, toHour: 0 },
  cleanest: { fromHour: 13, toHour: 16 },
};
const noida = { kind: 'search' as const, name: 'Noida', lat: 28.58, lon: 77.33 };
const URL_ = 'https://vayutula.vercel.app';

describe('shareMessage() (FR-10)', () => {
  it('gives tomorrow’s numbers, the windows and 3 collective actions', () => {
    const text = shareMessage('en', outlook, noida, 15, URL_);
    expect(text).toContain('Noida');
    expect(text).toContain('186 µg/m³');
    expect(text).toContain('12.4');
    expect(text).toContain('21:00–00:00');
    expect(text).toContain('13:00–16:00');
    expect(text).toMatch(/1\. .+\n2\. .+\n3\. .+/);
    expect(text).toContain(URL_);
  });

  it.each(['en', 'hi'] as const)('stays under 1,000 characters in %s', (lang) => {
    const long = { ...noida, name: 'N'.repeat(200) };
    expect(shareMessage(lang, outlook, long, 15, URL_).length).toBeLessThan(MAX_SHARE_CHARS);
  });

  it('contains no personal data: no names, rooms or coordinates', () => {
    const text = shareMessage('en', outlook, noida, 15, URL_);
    const home = twoBhk();
    for (const word of [...home.members.map((m) => m.label), ...home.rooms.map((r) => r.name)])
      expect(text).not.toContain(word);
    expect(text).not.toMatch(/28\.5|77\.3/);
  });

  it('never names a place found from browser location', () => {
    const device = { kind: 'device' as const, name: '28.58, 77.33', lat: 28.58, lon: 77.33 };
    const text = shareMessage('en', outlook, device, 15, URL_);
    expect(text).toContain('our area');
    expect(text).not.toMatch(/28\.5|77\.3/);
  });

  it('is written in Hindi for Hindi users', () => {
    expect(shareMessage('hi', outlook, noida, 15, URL_)).toMatch(/[ऀ-ॿ]/);
  });
});

describe('whatsappLink()', () => {
  it('opens WhatsApp with the message as encoded text', () => {
    const link = whatsappLink('Air & smog: 186 µg/m³\nline 2');
    expect(link.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(link.slice('https://wa.me/?text='.length))).toBe(
      'Air & smog: 186 µg/m³\nline 2',
    );
  });
});
