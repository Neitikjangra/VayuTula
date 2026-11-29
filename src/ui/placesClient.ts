import { IndiaPlacesSchema, type IndiaPlaces } from '@/domain';

/** Built by scripts/make-places.mjs; fetched only when the picker is first used. */
export const PLACES_URL = '/places/india.json';

let cached: Promise<IndiaPlaces> | null = null;

/** Every state and UT with its cities, checked against the schema; loaded once per page. */
export function loadIndiaPlaces(): Promise<IndiaPlaces> {
  cached ??= fetch(PLACES_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`places ${res.status}`);
      return res.json() as Promise<unknown>;
    })
    .then((json) => IndiaPlacesSchema.parse(json))
    .catch((error: unknown) => {
      cached = null;
      throw error;
    });
  return cached;
}

/** For tests: forget the loaded list. */
export function resetPlacesForTests(): void {
  cached = null;
}
