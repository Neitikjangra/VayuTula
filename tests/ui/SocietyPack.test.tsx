// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { FlatPlan } from '@/domain';
import { resetLangForTests } from '@/ui/langStore';
import SocietyPack from '@/ui/society/SocietyPack';
import { encodePlanCode } from '@/ui/society/planCode';

const flats: FlatPlan[] = [
  {
    v: 1,
    h: [4, 1, 1, 1],
    o: 180,
    s: ['skip-incense', 'close-kitchen-door'],
    b: ['diy-box-fan-filter'],
  },
  { v: 1, h: [2, 0, 0, 0], o: 170, s: ['skip-incense', 'metro-instead-of-car'], b: [] },
  {
    v: 1,
    h: [5, 2, 1, 2],
    o: 190,
    s: ['skip-incense', 'cook-with-lid'],
    b: ['diy-box-fan-filter'],
  },
];
const codes = flats.map(encodePlanCode);

beforeEach(() => {
  window.localStorage.clear();
  resetLangForTests();
});
afterEach(() => cleanup());

async function combine(text: string) {
  fireEvent.change(screen.getByLabelText('Plan codes, one per line'), { target: { value: text } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Combine' }));
  });
}

describe('society pack (FR-17)', () => {
  it('turns 3 flats into one valid WhatsApp message, merging a repeated code', async () => {
    render(<SocietyPack />);
    await combine([...codes, codes[0]].join('\n'));
    expect(screen.getByText('3 flats combined.')).toBeTruthy();
    expect(screen.getByText('Merged 1 duplicate code(s).')).toBeTruthy();
    const message = (screen.getByLabelText('Message for the society group') as HTMLTextAreaElement)
      .value;
    expect(message).toMatch(/^Society air plan: 3 flats, 11 people/);
    expect(message.length).toBeLessThan(1000);
    expect(screen.getByRole('link', { name: 'Share on WhatsApp' }).getAttribute('href')).toBe(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
    );
  });

  it('says how many codes could not be read', async () => {
    render(<SocietyPack />);
    await combine(`${codes[1]}\nnot-a-code`);
    expect(screen.getByText('Skipped 1 code(s) that could not be read.')).toBeTruthy();
    expect(screen.getByText('1 flat combined.')).toBeTruthy();
    const message = (screen.getByLabelText('Message for the society group') as HTMLTextAreaElement)
      .value;
    expect(message).toMatch(/(1 flat)/);
    expect(message).not.toMatch(/1 flats/);
  });

  it('asks for a code when none is valid', async () => {
    render(<SocietyPack />);
    await combine('hello');
    expect(screen.getByText('Paste at least one plan code.')).toBeTruthy();
    expect(screen.queryByLabelText('Message for the society group')).toBeNull();
  });

  it('adds this flat’s own code in one tap', () => {
    window.localStorage.setItem('vayutula.flatCode', codes[2]!);
    render(<SocietyPack />);
    fireEvent.click(screen.getByRole('button', { name: "Add my flat's code" }));
    expect((screen.getByLabelText('Plan codes, one per line') as HTMLTextAreaElement).value).toBe(
      codes[2],
    );
  });
});
