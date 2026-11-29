// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ProfileSchema } from '@/domain';
import { loadLang } from '@/i18n';
import { resetLangForTests } from '@/ui/langStore';
import SampleHomes from '@/ui/SampleHomes';
import { SAMPLE_IDS, sampleProfile } from '@/ui/samples';
import { twoBhk } from '../fixtures/engine';

beforeAll(async () => {
  await loadLang('hi');
});
beforeEach(() => {
  window.localStorage.clear();
  resetLangForTests();
});
afterEach(() => cleanup());

const saved = () =>
  ProfileSchema.parse(JSON.parse(window.localStorage.getItem('vayutula.profile')!));

describe('sample profiles', () => {
  it.each(SAMPLE_IDS)('%s is a valid home in English and Hindi', (id) => {
    expect(sampleProfile(id, 'en').members.length).toBeGreaterThan(0);
    expect(sampleProfile(id, 'hi').rooms[0]!.name).toMatch(/[ऀ-ॿ]/);
  });

  it('matches the brief: budget Noida and family Gurugram', () => {
    const noida = sampleProfile('budget-noida', 'en');
    expect(noida).toMatchObject({ city: 'Noida', budgetTier: 0 });
    expect(noida.members.some((m) => m.label === 'Toddler' && m.ageGroup === 'child')).toBe(true);
    expect(noida.rooms.every((r) => !r.purifierId)).toBe(true);
    expect(noida.cooking.fuel).toBe('lpg');
    expect(noida.sources.coilNightsPerWeek).toBe(3);
    const gurugram = sampleProfile('family-gurugram', 'en');
    expect(gurugram).toMatchObject({ city: 'Gurugram', budgetTier: 15000 });
    expect(gurugram.members.some((m) => m.ageGroup === 'elder')).toBe(true);
    expect(gurugram.rooms.filter((r) => r.purifierId)).toHaveLength(1);
    expect(gurugram.cooking.fuel).toBe('png');
  });
});

describe('Try a sample home', () => {
  it('loads a sample, labels it and sets its city when there is no saved home', () => {
    const reload = vi.fn();
    render(<SampleHomes lang="en" reload={reload} />);
    fireEvent.click(screen.getByRole('button', { name: /^Budget 1BHK, Noida/ }));
    expect(reload).toHaveBeenCalledTimes(1);
    expect(saved().city).toBe('Noida');
    expect(window.localStorage.getItem('vayutula.sample')).toBe('budget-noida');
    expect(JSON.parse(window.localStorage.getItem('vayutula.place')!).name).toBe('Noida');
  });

  it('asks before replacing a home of the user’s own, and keeps it on "Keep my home"', () => {
    window.localStorage.setItem('vayutula.profile', JSON.stringify(twoBhk()));
    const reload = vi.fn();
    render(<SampleHomes lang="en" reload={reload} />);
    fireEvent.click(screen.getByRole('button', { name: /^3BHK, Gurugram/ }));
    expect(screen.getByRole('alertdialog').textContent).toMatch(/replaces the home saved/);
    fireEvent.click(screen.getByRole('button', { name: 'Keep my home' }));
    expect(saved().city).toBe('Noida');
    expect(reload).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /^3BHK, Gurugram/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Replace with sample' }));
    expect(saved().city).toBe('Gurugram');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('switches between samples without asking, and shows the sample label', () => {
    window.localStorage.setItem(
      'vayutula.profile',
      JSON.stringify(sampleProfile('budget-noida', 'en')),
    );
    window.localStorage.setItem('vayutula.sample', 'budget-noida');
    const reload = vi.fn();
    render(<SampleHomes lang="en" reload={reload} />);
    expect(screen.getByText('Sample')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Set up your own home' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^3BHK, Gurugram/ }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(saved().city).toBe('Gurugram');
  });
});
