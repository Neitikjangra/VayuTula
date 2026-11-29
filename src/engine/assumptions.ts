import { numberValue, type ActionDef, type CommuteMode, type Fuel } from '@/domain';
import type { Scenario } from './scenario';
import { cookingEmissionKey } from './sources';

const FUEL_KEYS: Record<Fuel, string[]> = {
  lpg: [
    'factors.fuelUse.lpgKgPerMeal',
    'factors.co2.lpgKgPerKg',
    'tariffs.lpgPerCylinder',
    'tariffs.lpgCylinderKg',
  ],
  png: ['factors.fuelUse.pngM3PerMeal', 'factors.co2.pngKgPerM3', 'tariffs.pngPerM3'],
  biomass: [
    'factors.fuelUse.biomassKgPerMeal',
    'factors.co2.biomassKgPerKg',
    'tariffs.biomassPerKg',
  ],
  induction: ['factors.fuelUse.inductionKwhPerMeal'],
};

const MODE_TARIFFS: Record<CommuteMode, string[]> = {
  none: [],
  walkCycle: [],
  car: ['tariffs.petrolPerLitre', 'tariffs.carKmPerLitre'],
  twoWheeler: ['tariffs.petrolPerLitre', 'tariffs.twoWheelerKmPerLitre'],
  bus: ['tariffs.busFarePerKm'],
  metro: ['tariffs.metroFarePerKm'],
};

const ELECTRICITY = [
  'tariffs.electricityPerKwh',
  'factors.co2.gridKgPerKwh',
  'factors.pm.gridGPerKwh',
];
const AIRING = [
  'factors.airExchange.airing',
  'factors.penetration.airing',
  'factors.schedules.airingWindow',
];

const INCENSE = [
  'factors.emission.incensePerStick',
  'factors.schedules.incenseHours',
  'tariffs.incensePerStick',
];
const COIL = [
  'factors.emission.coilPerNight',
  'factors.schedules.coilHours',
  'factors.devices.vaporiserWatts',
  'tariffs.coilRupees',
  'tariffs.vaporiserRefillPerNight',
  ...ELECTRICITY,
];
const SMOKING = [
  'factors.emission.cigarette',
  'factors.behaviour.cigarettesPerDayIndoors',
  'factors.schedules.smokingHours',
];

function cookingKeys(fuel: Fuel): string[] {
  const keys = [`factors.emission.${cookingEmissionKey(fuel)}`, ...(FUEL_KEYS[fuel] ?? [])];
  return fuel === 'induction' ? [...keys, ...ELECTRICITY] : keys;
}

function modeKeys(mode: CommuteMode): string[] {
  return [
    `factors.transport.${mode}.co2KgPerKm`,
    `factors.transport.${mode}.pmGPerKm`,
    ...MODE_TARIFFS[mode],
  ];
}

type Modifies = ActionDef['modifies'];
type KeysOf = (m: Modifies, base: Scenario, s: Scenario) => string[];

const withCooking =
  (keys: string[]): KeysOf =>
  (_m, base) => [...keys, ...cookingKeys(base.cooking.fuel)];
const commuteKeys: KeysOf = (_m, base, s) => [
  ...modeKeys(base.commute.mode),
  ...modeKeys(s.commute.mode),
];

/** The config values each kind of action rests on; unlisted types use electricity. */
const CHANGE_KEYS: Partial<Record<Modifies['type'], KeysOf>> = {
  airAtCleanestHour: () => AIRING,
  airKitchenAfterMeals: withCooking(AIRING),
  closeKitchenDoor: withCooking(['factors.behaviour.kitchenLeakShare']),
  addChimney: withCooking(['factors.behaviour.chimneyCapture']),
  scaleCooking: (m, base) =>
    withCooking(m.type === 'scaleCooking' ? [`factors.behaviour.${m.factorKey}`] : [])(
      m,
      base,
      base,
    ),
  setFuel: (_m, base, s) => [...cookingKeys(base.cooking.fuel), ...cookingKeys(s.cooking.fuel)],
  setIncense: () => INCENSE,
  replaceCoil: () => COIL,
  skipCoil: () => COIL,
  smokeOutside: () => SMOKING,
  setCommuteMode: commuteKeys,
  scaleCommute: commuteKeys,
};

function changeKeys(action: ActionDef, base: Scenario, s: Scenario): string[] {
  const keysOf = CHANGE_KEYS[action.modifies.type];
  return keysOf ? keysOf(action.modifies, base, s) : ELECTRICITY;
}

/** Config keys an action's Tula numbers depend on (for the why panel and the provisional badge). */
export function assumptionKeys(action: ActionDef, base: Scenario, s: Scenario): string[] {
  const keys = new Set<string>(['factors.deposition', ...changeKeys(action, base, s)]);
  for (const room of [...base.rooms, ...s.rooms]) {
    keys.add(`factors.airExchange.${room.windowType}`);
    keys.add(`factors.penetration.${room.windowType}`);
    if (room.purifier)
      keys.add(`purifiers.${room.purifier.id}.cadr`).add(`purifiers.${room.purifier.id}.watts`);
  }
  if (s.addedPurifier) {
    keys
      .add(`purifiers.${s.addedPurifier.id}.filterRupees`)
      .add(`purifiers.${s.addedPurifier.id}.filterLifeMonths`);
  }
  if (numberValue(action.oneOffRupees) > 0) keys.add(`actions.${action.id}.oneOffRupees`);
  return [...keys].sort();
}
