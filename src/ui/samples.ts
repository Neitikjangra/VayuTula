import { ProfileSchema, type Profile, type ProfileInput } from '@/domain';
import { isMessageKey, t, type Lang, type MessageKey } from '@/i18n';
import type { SelectedPlace } from './selectedPlace';

export const SAMPLE_IDS = ['budget-noida', 'family-gurugram'] as const;
export type SampleId = (typeof SAMPLE_IDS)[number];

/** Marks the saved home as a sample, so it is labelled and can be replaced without asking. */
export const SAMPLE_KEY = 'vayutula.sample';

export const SAMPLE_PLACES: Record<SampleId, SelectedPlace> = {
  'budget-noida': { kind: 'search', name: 'Noida', lat: 28.57, lon: 77.32 },
  'family-gurugram': { kind: 'search', name: 'Gurugram', lat: 28.46, lon: 77.03 },
};

const NOTHING_SMOKY = { incensePerDay: 0, coilNightsPerWeek: 0, smokerIndoors: false };

/** Member and room names are message keys, translated when the sample is loaded. */
type SampleData = Omit<ProfileInput, 'lang'>;
const L = (key: MessageKey) => key;

/** Budget 1BHK, Noida: toddler, ₹0 budget, no purifier, gas stove, coils 3 nights a week. */
const BUDGET_NOIDA: SampleData = {
  city: 'Noida',
  lat: 28.57,
  lon: 77.32,
  members: [
    { id: 'p1', label: L('sample.parent1'), ageGroup: 'adult', sensitive: false },
    { id: 'p2', label: L('sample.parent2'), ageGroup: 'adult', sensitive: false },
    { id: 'kid', label: L('sample.toddler'), ageGroup: 'child', sensitive: false },
  ],
  rooms: [
    {
      id: 'bed',
      name: L('sample.bedroom'),
      kind: 'bedroom',
      areaM2: 11,
      windowType: 'leaky',
      occupancy: [
        { memberId: 'p1', fromHour: 22, toHour: 7 },
        { memberId: 'p2', fromHour: 22, toHour: 7 },
        { memberId: 'kid', fromHour: 20, toHour: 7 },
      ],
    },
    {
      id: 'hall',
      name: L('sample.hall'),
      kind: 'living',
      areaM2: 14,
      windowType: 'leaky',
      occupancy: [
        { memberId: 'p1', fromHour: 7, toHour: 22 },
        { memberId: 'kid', fromHour: 7, toHour: 20 },
        { memberId: 'p2', fromHour: 19, toHour: 22 },
      ],
    },
    { id: 'kitchen', name: L('sample.kitchen'), kind: 'kitchen', areaM2: 5, occupancy: [] },
  ],
  cooking: {
    fuel: 'lpg',
    mealsPerDay: 2,
    mealHours: [8, 20],
    chimney: false,
    kitchenDoor: false,
  },
  sources: { ...NOTHING_SMOKY, coilNightsPerWeek: 3 },
  commute: { mode: 'twoWheeler', kmPerDay: 12, daysPerWeek: 6 },
  budgetTier: 0,
};

/** 3BHK, Gurugram: grandparent, one purifier, PNG stove, ₹15,000 budget. */
const FAMILY_GURUGRAM: SampleData = {
  city: 'Gurugram',
  lat: 28.46,
  lon: 77.03,
  members: [
    { id: 'p1', label: L('sample.parent1'), ageGroup: 'adult', sensitive: false },
    { id: 'p2', label: L('sample.parent2'), ageGroup: 'adult', sensitive: false },
    { id: 'kid', label: L('sample.child'), ageGroup: 'child', sensitive: false },
    { id: 'gp', label: L('sample.grandparent'), ageGroup: 'elder', sensitive: true },
  ],
  rooms: [
    {
      id: 'master',
      name: L('sample.masterBedroom'),
      kind: 'bedroom',
      areaM2: 14,
      windowType: 'average',
      purifierId: 'philips-ac1711',
      occupancy: [
        { memberId: 'p1', fromHour: 22, toHour: 7 },
        { memberId: 'p2', fromHour: 22, toHour: 7 },
      ],
    },
    {
      id: 'kids',
      name: L('sample.kidsRoom'),
      kind: 'bedroom',
      areaM2: 11,
      windowType: 'average',
      occupancy: [{ memberId: 'kid', fromHour: 21, toHour: 7 }],
    },
    {
      id: 'gp-room',
      name: L('sample.grandparentRoom'),
      kind: 'bedroom',
      areaM2: 12,
      windowType: 'leaky',
      occupancy: [{ memberId: 'gp', fromHour: 21, toHour: 6 }],
    },
    {
      id: 'living',
      name: L('sample.livingRoom'),
      kind: 'living',
      areaM2: 20,
      windowType: 'average',
      occupancy: [
        { memberId: 'gp', fromHour: 6, toHour: 21 },
        { memberId: 'kid', fromHour: 15, toHour: 21 },
        { memberId: 'p1', fromHour: 19, toHour: 22 },
        { memberId: 'p2', fromHour: 19, toHour: 22 },
      ],
    },
    { id: 'kitchen', name: L('sample.kitchen'), kind: 'kitchen', areaM2: 8, occupancy: [] },
  ],
  cooking: {
    fuel: 'png',
    mealsPerDay: 3,
    mealHours: [8, 13, 20],
    chimney: true,
    kitchenDoor: false,
  },
  sources: { ...NOTHING_SMOKY, incensePerDay: 1 },
  commute: { mode: 'car', kmPerDay: 25, daysPerWeek: 5 },
  budgetTier: 15000,
};

const SAMPLES: Record<SampleId, SampleData> = {
  'budget-noida': BUDGET_NOIDA,
  'family-gurugram': FAMILY_GURUGRAM,
};

const name = (lang: Lang, key: string) => (isMessageKey(key) ? t(lang, key) : key);

/** A sample home in the chosen language, validated like any saved profile. */
export function sampleProfile(id: SampleId, lang: Lang): Profile {
  const data = SAMPLES[id];
  return ProfileSchema.parse({
    ...data,
    lang,
    members: data.members.map((m) => ({ ...m, label: name(lang, m.label) })),
    rooms: data.rooms.map((r) => ({ ...r, name: name(lang, r.name) })),
  });
}
