'use client';

import dynamic from 'next/dynamic';
import { useId, useState, type FormEvent } from 'react';
import type { Place } from '@/domain';
import { GEOCODE_MAX_CHARS } from '@/domain/limits';
import { format, t, type Lang } from '@/i18n';
import type { SelectedPlace } from './forecastStorage';
import { useLang } from './useLang';
import { useLocationSearch } from './useLocationSearch';
import { BUTTON as BASE_BUTTON } from './styles';

/** The state and city picker loads after the page, so it adds nothing to the first load. */
const RegionPicker = dynamic(() => import('./RegionPicker').then((m) => m.RegionPicker), {
  ssr: false,
});

const BUTTON = `${BASE_BUTTON} disabled:opacity-60`;

function placeDetail(place: Place): string {
  return [place.admin1, place.country].filter(Boolean).join(', ');
}

function toSelected(place: Place): SelectedPlace {
  const detail = placeDetail(place);
  return { kind: 'search', name: place.name, detail, lat: place.lat, lon: place.lon };
}

interface ListProps {
  lang: Lang;
  places: Place[];
  onPick: (place: Place) => void;
}

function PlaceList({ lang, places, onPick }: ListProps) {
  if (places.length === 0) return null;
  return (
    <ul aria-label={t(lang, 'search.results')} className="flex flex-col gap-2">
      {places.map((place) => (
        <li key={place.id}>
          <button
            type="button"
            onClick={() => onPick(place)}
            className={`${BUTTON} w-full border border-line bg-panel-2 text-left text-fg hover:bg-panel-3`}
          >
            {[place.name, placeDetail(place)].filter(Boolean).join(', ')}
          </button>
        </li>
      ))}
    </ul>
  );
}

interface FormProps {
  lang: Lang;
  busy: boolean;
  onSearch: (query: string) => void;
}

function SearchForm({ lang, busy, onSearch }: FormProps) {
  const inputId = useId();
  const [query, setQuery] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(query);
  };
  return (
    <form role="search" onSubmit={submit} className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-base font-medium text-fg">
        {t(lang, 'search.label')}
      </label>
      <div className="flex gap-2">
        <input
          id={inputId}
          type="search"
          value={query}
          maxLength={GEOCODE_MAX_CHARS}
          autoComplete="off"
          enterKeyHint="search"
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-line-strong bg-panel-2 px-3 text-base text-fg"
        />
        <button type="submit" disabled={busy} className={`${BUTTON} btn-neon `}>
          {t(lang, 'search.submit')}
        </button>
      </div>
    </form>
  );
}

/** City search, "use my location", the result list and the state/city picker (FR-2). */
export function LocationSearch({ onSelect }: { onSelect: (place: SelectedPlace) => void }) {
  const lang = useLang();
  const { busy, places, message, search, locate, clear } = useLocationSearch(lang, onSelect);
  const pick = (place: Place) => {
    clear();
    onSelect(toSelected(place));
  };
  return (
    <div className="flex flex-col gap-3">
      <SearchForm lang={lang} busy={busy} onSearch={(q) => void search(q)} />
      <button
        type="button"
        onClick={locate}
        className={`${BUTTON} self-start border border-line-strong text-fg`}
      >
        {t(lang, 'location.useMine')}
      </button>
      <p role="status" className="min-h-6 text-base text-muted">
        {message ? format(lang, message.key, message.vars ?? {}) : ''}
      </p>
      <PlaceList lang={lang} places={places} onPick={pick} />
      <RegionPicker lang={lang} onSelect={onSelect} />
    </div>
  );
}
