import * as z from 'zod/mini';

/** The 28 states and 8 union territories, in the order the picker lists them. */
export const REGION_IDS = [
  'andhra-pradesh',
  'arunachal-pradesh',
  'assam',
  'bihar',
  'chhattisgarh',
  'goa',
  'gujarat',
  'haryana',
  'himachal-pradesh',
  'jharkhand',
  'karnataka',
  'kerala',
  'madhya-pradesh',
  'maharashtra',
  'manipur',
  'meghalaya',
  'mizoram',
  'nagaland',
  'odisha',
  'punjab',
  'rajasthan',
  'sikkim',
  'tamil-nadu',
  'telangana',
  'tripura',
  'uttar-pradesh',
  'uttarakhand',
  'west-bengal',
  'andaman-and-nicobar-islands',
  'chandigarh',
  'dadra-and-nagar-haveli-and-daman-and-diu',
  'delhi',
  'jammu-and-kashmir',
  'ladakh',
  'lakshadweep',
  'puducherry',
] as const;
export type RegionId = (typeof REGION_IDS)[number];

/** One city: name, latitude, longitude (GeoNames). */
const CitySchema = z.tuple([
  z.string().check(z.minLength(1)),
  z.number().check(z.gte(-90), z.lte(90)),
  z.number().check(z.gte(-180), z.lte(180)),
]);

export const RegionSchema = z.object({
  id: z.enum(REGION_IDS),
  name: z.string(),
  kind: z.enum(['state', 'ut']),
  cities: z.array(CitySchema).check(z.minLength(1)),
});
export type Region = z.infer<typeof RegionSchema>;

/** public/places/india.json, built by scripts/make-places.mjs from GeoNames. */
export const IndiaPlacesSchema = z.object({
  source: z.string(),
  license: z.string(),
  regions: z.array(RegionSchema).check(z.length(REGION_IDS.length)),
});
export type IndiaPlaces = z.infer<typeof IndiaPlacesSchema>;
