'use client';

import { useId, useState } from 'react';
import type { IndiaPlaces, Region } from '@/domain';
import { format, isMessageKey, t, type Lang } from '@/i18n';
import type { SelectedPlace } from './forecastStorage';
import { formatNumber } from './format';
import { loadIndiaPlaces } from './placesClient';

const SELECT =
  'min-h-11 w-full rounded-lg border border-line-strong bg-panel-2 px-3 text-base text-fg disabled:opacity-60';

type Load = { state: 'idle' | 'loading' | 'failed' } | { state: 'ready'; places: IndiaPlaces };

export function regionName(lang: Lang, region: Region): string {
  const key = `region.${region.id}`;
  return isMessageKey(key) ? t(lang, key) : region.name;
}

function RegionOptions({ lang, regions }: { lang: Lang; regions: Region[] }) {
  const group = (kind: Region['kind'], label: string) => (
    <optgroup label={label}>
      {regions
        .filter((r) => r.kind === kind)
        .map((r) => (
          <option key={r.id} value={r.id}>
            {regionName(lang, r)}
          </option>
        ))}
    </optgroup>
  );
  return (
    <>
      {group('state', t(lang, 'picker.statesGroup'))}
      {group('ut', t(lang, 'picker.utsGroup'))}
    </>
  );
}

/** Loads the list the first time the state menu is used. */
function usePlaces() {
  const [load, setLoad] = useState<Load>({ state: 'idle' });
  const start = () => {
    if (load.state !== 'idle' && load.state !== 'failed') return;
    setLoad({ state: 'loading' });
    loadIndiaPlaces().then(
      (places) => setLoad({ state: 'ready', places }),
      () => setLoad({ state: 'failed' }),
    );
  };
  return { load, start };
}

function CitySelect(props: {
  lang: Lang;
  region: Region | undefined;
  onPick: (index: number) => void;
}) {
  const id = useId();
  const { lang, region, onPick } = props;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-base font-medium text-fg">
        {t(lang, 'picker.city')}
      </label>
      <select
        id={id}
        className={SELECT}
        disabled={!region}
        defaultValue=""
        key={region?.id ?? 'none'}
        onChange={(e) => onPick(Number(e.target.value))}
      >
        <option value="" disabled>
          {t(lang, 'picker.cityPlaceholder')}
        </option>
        {region?.cities.map(([name], i) => (
          <option key={`${name}-${i}`} value={i}>
            {name}
          </option>
        ))}
      </select>
      {region && (
        <span className="text-sm text-muted">
          {format(lang, 'picker.count', { count: formatNumber(region.cities.length, lang) })}
        </span>
      )}
    </div>
  );
}

function StateSelect(props: {
  lang: Lang;
  regions: Region[];
  value: string;
  onOpen: () => void;
  onChange: (id: string) => void;
}) {
  const id = useId();
  const { lang, regions, value, onOpen, onChange } = props;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-base font-medium text-fg">
        {t(lang, 'picker.state')}
      </label>
      <select
        id={id}
        className={SELECT}
        value={value}
        onFocus={onOpen}
        onPointerDown={onOpen}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{t(lang, 'picker.statePlaceholder')}</option>
        <RegionOptions lang={lang} regions={regions} />
      </select>
    </div>
  );
}

function status(lang: Lang, load: Load): string {
  if (load.state === 'loading') return t(lang, 'picker.loading');
  return load.state === 'failed' ? t(lang, 'picker.failed') : '';
}

/** Every Indian state and UT, then its cities (GeoNames), as an alternative to search (FR-2). */
export function RegionPicker(props: { lang: Lang; onSelect: (place: SelectedPlace) => void }) {
  const { lang, onSelect } = props;
  const { load, start } = usePlaces();
  const [regionId, setRegionId] = useState('');
  const regions = load.state === 'ready' ? load.places.regions : [];
  const region = regions.find((r) => r.id === regionId);
  const pickCity = (i: number) => {
    const city = region?.cities[i];
    if (!region || !city) return;
    const detail = format(lang, 'picker.detail', { state: regionName(lang, region) });
    onSelect({ kind: 'search', name: city[0], detail, lat: city[1], lon: city[2] });
  };
  return (
    <fieldset className="panel-inset flex flex-col gap-3 p-4">
      <legend className="px-1 text-base font-semibold text-fg">{t(lang, 'picker.legend')}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <StateSelect
          lang={lang}
          regions={regions}
          value={regionId}
          onOpen={start}
          onChange={setRegionId}
        />
        <CitySelect lang={lang} region={region} onPick={pickCity} />
      </div>
      <p role="status" className="min-h-5 text-sm text-muted">
        {status(lang, load)}
      </p>
      <p className="text-sm text-muted">{t(lang, 'picker.source')}</p>
    </fieldset>
  );
}
