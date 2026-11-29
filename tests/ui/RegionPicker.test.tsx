// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { REGION_IDS, type IndiaPlaces } from '@/domain';
import { RegionPicker } from '@/ui/RegionPicker';
import { resetPlacesForTests } from '@/ui/placesClient';

const UTS = 8;
const places: IndiaPlaces = {
  source: 'GeoNames',
  license: 'CC BY 4.0',
  regions: REGION_IDS.map((id, i) => ({
    id,
    name: id,
    kind: i < REGION_IDS.length - UTS ? 'state' : 'ut',
    cities:
      id === 'uttar-pradesh'
        ? [
            ['Lucknow', 26.85, 80.95],
            ['Noida', 28.57, 77.32],
          ]
        : [['Town', 20, 80]],
  })),
};

function stubFetch(ok = true) {
  const fetchMock = vi
    .fn()
    .mockResolvedValue({ ok, status: ok ? 200 : 500, json: () => Promise.resolve(places) });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  resetPlacesForTests();
});

describe('State and city picker (FR-2)', () => {
  it('loads on first use, lists all 28 states and 8 UTs, then picks a city with its position', async () => {
    const fetchMock = stubFetch();
    const onSelect = vi.fn();
    render(<RegionPicker lang="en" onSelect={onSelect} />);
    expect(fetchMock).not.toHaveBeenCalled();
    const state = screen.getByLabelText('State or union territory');
    fireEvent.focus(state);
    await waitFor(() => expect(screen.getByRole('option', { name: 'Uttar Pradesh' })).toBeTruthy());
    expect(fetchMock).toHaveBeenCalledWith('/places/india.json');
    expect(screen.getByRole('group', { name: 'States' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Union territories' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Ladakh' })).toBeTruthy();
    fireEvent.change(state, { target: { value: 'uttar-pradesh' } });
    expect(screen.getByText('2 places')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('City or town'), { target: { value: '1' } });
    expect(onSelect).toHaveBeenCalledWith({
      kind: 'search',
      name: 'Noida',
      detail: 'Uttar Pradesh, India',
      lat: 28.57,
      lon: 77.32,
    });
  });

  it('shows state names in Hindi', async () => {
    stubFetch();
    render(<RegionPicker lang="hi" onSelect={vi.fn()} />);
    fireEvent.focus(screen.getByLabelText('राज्य या केंद्र शासित प्रदेश'));
    await waitFor(() => expect(screen.getByRole('option', { name: 'उत्तर प्रदेश' })).toBeTruthy());
  });

  it('says so when the list fails to load, and keeps the city menu disabled', async () => {
    stubFetch(false);
    render(<RegionPicker lang="en" onSelect={vi.fn()} />);
    fireEvent.focus(screen.getByLabelText('State or union territory'));
    await waitFor(() =>
      expect(screen.getByText("The city list didn't load. Search by name instead.")).toBeTruthy(),
    );
    expect((screen.getByLabelText('City or town') as HTMLSelectElement).disabled).toBe(true);
  });
});
