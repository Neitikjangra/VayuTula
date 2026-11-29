'use client';

import { useMemo } from 'react';
import { appConfig, isKeyProvisional } from '@/config';
import health from '@/config/health-library.json';
import { numberValue, type Forecast, type Profile } from '@/domain';
import {
  stuffyBedrooms,
  type StuffyBedroom,
  type StuffyOption,
  type StuffyOptionId,
} from '@/engine/stuffiness';
import { buildTimeline } from '@/engine/timeline';
import { format, t, type Lang, type MessageKey } from '@/i18n';
import { formatNumber, hourLabel } from '../format';

const WHO_24H = health.values.who24hPm25.value;
const MINUTES = numberValue(appConfig.factors.stuffiness.shortAiringMinutes);
const SOURCE = appConfig.factors.stuffiness.co2PerSleeperLps.adult.source;
const STUFFY_PPM = numberValue(appConfig.factors.stuffiness.stuffyCo2Ppm);
const VERDICT_KEY: Record<StuffyOptionId, MessageKey> = {
  shut: 'stuffy.verdict.shut',
  shortAiring: 'stuffy.verdict.shortAiring',
  ajar: 'stuffy.verdict.ajar',
};
const OPTION_KEY: Record<StuffyOptionId, MessageKey> = {
  shut: 'stuffy.option.shut',
  shortAiring: 'stuffy.option.shortAiring',
  ajar: 'stuffy.option.ajar',
};
const PROVISIONAL = isKeyProvisional('factors.stuffiness.stuffyCo2Ppm');

function verdictText(lang: Lang, room: StuffyBedroom): string {
  const pick = room.options.find((o) => o.id === room.verdict);
  return format(lang, VERDICT_KEY[room.verdict], {
    room: room.roomName,
    pm25: formatNumber(pick?.pm25 ?? 0, lang),
    minutes: formatNumber(MINUTES, lang),
    hour: hourLabel(room.airingHour),
  });
}

function OptionRow({ lang, room, o }: { lang: Lang; room: StuffyBedroom; o: StuffyOption }) {
  const picked = o.id === room.verdict;
  const n = (v: number) => formatNumber(v, lang);
  return (
    <li className={`panel-inset flex flex-col gap-1 p-3 ${picked ? 'border-lime' : ''}`}>
      <span className="flex flex-wrap items-center gap-2 font-medium text-fg">
        {format(lang, OPTION_KEY[o.id], {
          minutes: n(MINUTES),
          hour: hourLabel(room.airingHour),
        })}
        {picked && (
          <span className="rounded-full bg-lime px-2 py-0.5 text-sm font-semibold text-ink">
            {t(lang, 'stuffy.pick')}
          </span>
        )}
      </span>
      <span className="text-sm text-muted">
        {format(lang, 'stuffy.co2', { hours: n(o.stuffyHours), ppm: n(o.peakPpm) })}
      </span>
      <span className="text-sm text-muted">{format(lang, 'stuffy.pm', { pm25: n(o.pm25) })}</span>
    </li>
  );
}

interface Props {
  lang: Lang;
  profile: Profile;
  forecast: Forecast;
  nowIso: string;
}

/** FR-19: overnight stuffiness (CO₂) against smog let in, for each occupied bedroom. */
export default function StuffyRoom({ lang, profile, forecast, nowIso }: Props) {
  const rooms = useMemo(
    () => stuffyBedrooms(profile, buildTimeline(forecast, nowIso), appConfig, WHO_24H),
    [profile, forecast, nowIso],
  );
  if (rooms.length === 0) return null;
  return (
    <section aria-labelledby="stuffy-heading" className="panel glow-violet flex flex-col gap-4 p-5">
      <h3 id="stuffy-heading" className="text-lg font-semibold text-fg">
        {t(lang, 'stuffy.heading')}
      </h3>
      {rooms.map((room) => (
        <div key={room.roomId} className="flex flex-col gap-2">
          <p className="text-base font-medium text-fg">{verdictText(lang, room)}</p>
          <ul className="grid grid-cols-1 gap-2">
            {room.options.map((o) => (
              <OptionRow key={o.id} lang={lang} room={room} o={o} />
            ))}
          </ul>
        </div>
      ))}
      <p className="flex flex-wrap gap-x-2 text-sm text-muted">
        <span>{format(lang, 'stuffy.note', { ppm: formatNumber(STUFFY_PPM, lang) })}</span>
        {PROVISIONAL && <span className="text-orange">{t(lang, 'tula.provisional')}</span>}
      </p>
      <a href={SOURCE} className="text-sm text-lime underline" rel="noopener noreferrer">
        {t(lang, 'stuffy.source')}
      </a>
    </section>
  );
}
