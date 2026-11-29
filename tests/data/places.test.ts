import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { IndiaPlacesSchema, REGION_IDS } from '@/domain';
import en from '@/i18n/en.json';
import hi from '@/i18n/hi.json';

const places = IndiaPlacesSchema.parse(
  JSON.parse(readFileSync('public/places/india.json', 'utf8')),
);
const city = (region: string, name: string) =>
  places.regions.find((r) => r.id === region)?.cities.find((c) => c[0] === name);

describe('public/places/india.json (GeoNames, CC BY 4.0)', () => {
  it('has all 28 states and 8 union territories, in picker order, each with cities', () => {
    expect(places.regions.map((r) => r.id)).toEqual([...REGION_IDS]);
    expect(places.regions.filter((r) => r.kind === 'state')).toHaveLength(28);
    expect(places.regions.filter((r) => r.kind === 'ut')).toHaveLength(8);
    expect(places.regions.every((r) => r.cities.length > 0)).toBe(true);
  });

  it('files well-known cities under their current state, inside India', () => {
    expect(city('uttar-pradesh', 'Noida')).toBeDefined();
    expect(city('haryana', 'Gurugram')).toBeDefined();
    expect(city('ladakh', 'Leh')).toBeDefined();
    expect(city('telangana', 'Hyderabad')).toBeDefined();
    for (const r of places.regions)
      for (const [, lat, lon] of r.cities) {
        expect(lat).toBeGreaterThan(5);
        expect(lat).toBeLessThan(38);
        expect(lon).toBeGreaterThan(67);
        expect(lon).toBeLessThan(98);
      }
  });

  it('has no repeated city name within a state', () => {
    for (const r of places.regions) {
      const names = r.cities.map((c) => c[0]);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('names every region in English and Hindi', () => {
    for (const id of REGION_IDS) {
      expect(en).toHaveProperty([`region.${id}`]);
      expect(hi).toHaveProperty([`region.${id}`]);
    }
  });
});
