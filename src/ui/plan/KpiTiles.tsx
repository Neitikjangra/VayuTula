'use client';

import { useMemo } from 'react';
import health from '@/config/health-library.json';
import type { Forecast } from '@/domain';
import { airBand, dashboardKpis } from '@/engine/dashboard';
import { format, t, type Lang, type MessageKey } from '@/i18n';
import { formatNumber, hourLabel } from '../format';
import { BAND_COLOUR, Ring } from './Ring';

const WHO_24H = health.values.who24hPm25.value;
/** The WHO multiple at which the ring is full. */
const RING_FULL_TIMES = 10;

function Tile({
  label,
  value,
  unit,
  sub,
  accent,
}: {
  label: string;
  value: string;
  unit: string;
  sub: string;
  accent: string;
}) {
  return (
    <li className="panel flex flex-col gap-1 p-4">
      <span className="text-sm text-muted">{label}</span>
      <span className="flex items-baseline gap-1">
        <span className="text-3xl font-bold tracking-tight text-fg tabular-nums">{value}</span>
        <span className="text-sm text-muted">{unit}</span>
      </span>
      <span className="flex items-center gap-2 text-sm text-fg">
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full"
          style={{ background: accent, boxShadow: `0 0 8px ${accent}` }}
        />
        {sub}
      </span>
    </li>
  );
}

/** The WHO multiple as a ring: full at 10× the guideline. */
function WhoTile({ lang, times, colour }: { lang: Lang; times: number; colour: string }) {
  const n = (v: number) => formatNumber(v, lang);
  return (
    <li className="panel flex items-center gap-3 p-4">
      <Ring fraction={times / RING_FULL_TIMES} colour={colour} size={80}>
        <span className="text-xl font-bold text-fg tabular-nums">
          {format(lang, 'kpi.times', { value: n(times) })}
        </span>
      </Ring>
      <span className="text-sm text-muted">{format(lang, 'kpi.who', { value: n(WHO_24H) })}</span>
    </li>
  );
}

/** The dashboard's headline numbers: outdoor now, next-24 h average and peak, and the WHO multiple. */
export function KpiTiles({
  lang,
  forecast,
  nowIso,
}: {
  lang: Lang;
  forecast: Forecast;
  nowIso: string;
}) {
  const k = useMemo(() => dashboardKpis(forecast, nowIso, WHO_24H), [forecast, nowIso]);
  const band = (v: number) => t(lang, `band.${airBand(v, WHO_24H)}` as MessageKey);
  const colour = (v: number) => BAND_COLOUR[airBand(v, WHO_24H)];
  const n = (v: number) => formatNumber(v, lang);
  return (
    <ul aria-label={t(lang, 'kpi.label')} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile
        label={t(lang, 'kpi.now')}
        value={n(k.outdoorNow)}
        sub={band(k.outdoorNow)}
        unit={t(lang, 'kpi.unit')}
        accent={colour(k.outdoorNow)}
      />
      <Tile
        label={t(lang, 'kpi.mean')}
        value={n(k.mean24h)}
        sub={band(k.mean24h)}
        unit={t(lang, 'kpi.unit')}
        accent={colour(k.mean24h)}
      />
      <Tile
        label={t(lang, 'kpi.peak')}
        value={n(k.peak24h)}
        sub={format(lang, 'kpi.peakAt', { hour: hourLabel(k.peakHour) })}
        unit={t(lang, 'kpi.unit')}
        accent={colour(k.peak24h)}
      />
      <WhoTile lang={lang} times={k.timesGuideline} colour={colour(k.mean24h)} />
    </ul>
  );
}
