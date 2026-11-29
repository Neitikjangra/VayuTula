// Builds public/places/india.json (every Indian state and UT with its cities) from GeoNames.
// Download https://download.geonames.org/export/dump/cities1000.zip (unzip it) and
// admin1CodesASCII.txt into one folder, then run: node scripts/make-places.mjs <folder>
// Data: GeoNames (https://www.geonames.org), CC BY 4.0. Places with 1,000+ people.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node scripts/make-places.mjs <folder with GeoNames files>');

/** Region ids in picker order (must match REGION_IDS in src/domain/places.ts). */
const REGIONS = [
  ['andhra-pradesh', 'Andhra Pradesh', 'state'],
  ['arunachal-pradesh', 'Arunachal Pradesh', 'state'],
  ['assam', 'Assam', 'state'],
  ['bihar', 'Bihar', 'state'],
  ['chhattisgarh', 'Chhattisgarh', 'state'],
  ['goa', 'Goa', 'state'],
  ['gujarat', 'Gujarat', 'state'],
  ['haryana', 'Haryana', 'state'],
  ['himachal-pradesh', 'Himachal Pradesh', 'state'],
  ['jharkhand', 'Jharkhand', 'state'],
  ['karnataka', 'Karnataka', 'state'],
  ['kerala', 'Kerala', 'state'],
  ['madhya-pradesh', 'Madhya Pradesh', 'state'],
  ['maharashtra', 'Maharashtra', 'state'],
  ['manipur', 'Manipur', 'state'],
  ['meghalaya', 'Meghalaya', 'state'],
  ['mizoram', 'Mizoram', 'state'],
  ['nagaland', 'Nagaland', 'state'],
  ['odisha', 'Odisha', 'state'],
  ['punjab', 'Punjab', 'state'],
  ['rajasthan', 'Rajasthan', 'state'],
  ['sikkim', 'Sikkim', 'state'],
  ['tamil-nadu', 'Tamil Nadu', 'state'],
  ['telangana', 'Telangana', 'state'],
  ['tripura', 'Tripura', 'state'],
  ['uttar-pradesh', 'Uttar Pradesh', 'state'],
  ['uttarakhand', 'Uttarakhand', 'state'],
  ['west-bengal', 'West Bengal', 'state'],
  ['andaman-and-nicobar-islands', 'Andaman and Nicobar Islands', 'ut'],
  ['chandigarh', 'Chandigarh', 'ut'],
  ['dadra-and-nagar-haveli-and-daman-and-diu', 'Dadra and Nagar Haveli and Daman and Diu', 'ut'],
  ['delhi', 'Delhi', 'ut'],
  ['jammu-and-kashmir', 'Jammu and Kashmir', 'ut'],
  ['ladakh', 'Ladakh', 'ut'],
  ['lakshadweep', 'Lakshadweep', 'ut'],
  ['puducherry', 'Puducherry', 'ut'],
];

const key = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
/** GeoNames admin1 names that differ from today's names (older names, merged UTs). */
const ALIASES = {
  orissa: 'odisha',
  pondicherry: 'puducherry',
  nationalcapitalterritoryofdelhi: 'delhi',
  ncr: 'delhi',
  andamanandnicobar: 'andaman-and-nicobar-islands',
  dadraandnagarhaveli: 'dadra-and-nagar-haveli-and-daman-and-diu',
  damananddiu: 'dadra-and-nagar-haveli-and-daman-and-diu',
  jammuandkashmir: 'jammu-and-kashmir',
};
const byKey = new Map(REGIONS.map(([id, name]) => [key(name), id]));
const regionFor = (name) => ALIASES[key(name)] ?? byKey.get(key(name));

/** admin1 code ("IN.36") → region id. */
const admin1 = new Map();
for (const line of readFileSync(join(dir, 'admin1CodesASCII.txt'), 'utf8').split('\n')) {
  const [code, name] = line.split('\t');
  if (!code?.startsWith('IN.')) continue;
  const id = regionFor(name);
  if (!id) throw new Error(`no region for GeoNames admin1 ${code} "${name}"`);
  admin1.set(code.slice(3), id);
}

/** Ladakh's districts (Leh, Kargil), in case GeoNames still files them under Jammu and Kashmir. */
const LADAKH_TOWNS = /^(leh|kargil)$/i;
const cities = new Map(REGIONS.map(([id]) => [id, new Map()]));
for (const line of readFileSync(join(dir, 'cities1000.txt'), 'utf8').split('\n')) {
  const c = line.split('\t');
  if (c[8] !== 'IN') continue;
  let id = admin1.get(c[10]);
  if (!id) continue;
  if (id === 'jammu-and-kashmir' && LADAKH_TOWNS.test(c[1])) id = 'ladakh';
  const [name, lat, lon, pop] = [c[1], Number(c[4]), Number(c[5]), Number(c[14])];
  const seen = cities.get(id).get(name);
  if (!seen || pop > seen.pop) cities.get(id).set(name, { name, lat, lon, pop });
}

const round = (v) => Math.round(v * 1e4) / 1e4;
const regions = REGIONS.map(([id, name, kind]) => {
  const list = [...cities.get(id).values()].sort((a, b) => a.name.localeCompare(b.name));
  if (list.length === 0) throw new Error(`no cities for ${id}`);
  return { id, name, kind, cities: list.map((p) => [p.name, round(p.lat), round(p.lon)]) };
});

const out = {
  source: 'GeoNames cities1000 (https://www.geonames.org)',
  license: 'CC BY 4.0',
  regions,
};
mkdirSync('public/places', { recursive: true });
writeFileSync('public/places/india.json', JSON.stringify(out));
const total = regions.reduce((n, r) => n + r.cities.length, 0);
console.log(`${regions.length} regions, ${total} places`);
for (const r of regions) console.log(`${r.id}: ${r.cities.length}`);
