'use client';

import { useMemo, type CSSProperties } from 'react';
import { appConfig } from '@/config';
import health from '@/config/health-library.json';
import type { Forecast, Profile } from '@/domain';
import { roomLevels, type RoomLevel } from '@/engine/dashboard';
import { buildTimeline } from '@/engine/timeline';
import { format, t, type Lang, type MessageKey } from '@/i18n';
import { formatNumber } from '../format';
import { BAND_COLOUR } from './Ring';

const WHO_24H = health.values.who24hPm25.value;
const SIZE = 64;
const MIN_H = 10;
const MAX_H = 56;
const GAP = 34;
/** Level at which a block reaches full height (10× the WHO guideline). */
const FULL_AT = 150;

/** The tilted floor the room blocks stand on. */
const FLOOR: CSSProperties = {
  gap: GAP,
  backgroundImage:
    'linear-gradient(var(--color-line) 1px, transparent 1px), linear-gradient(90deg, var(--color-line) 1px, transparent 1px)',
  backgroundSize: '16px 16px',
  transform: 'rotateX(58deg) rotateZ(-38deg)',
  transformStyle: 'preserve-3d',
};

const heightOf = (pm25: number) => MIN_H + Math.min(1, pm25 / FULL_AT) * (MAX_H - MIN_H);
const face = (style: CSSProperties): CSSProperties => ({ position: 'absolute', ...style });

/** The faces of one block (front, side, lit top and a floating marker), as styles. */
function faces(h: number, c: string): { style: CSSProperties; pulse?: boolean }[] {
  return [
    { style: face({ inset: 0, background: 'rgb(0 0 0 / 0.45)', filter: 'blur(6px)' }) },
    {
      style: face({
        left: 0,
        top: SIZE - h,
        width: SIZE,
        height: h,
        transformOrigin: 'bottom',
        transform: 'rotateX(-90deg)',
        background: `color-mix(in srgb, ${c} 55%, #000)`,
      }),
    },
    {
      style: face({
        left: SIZE - h,
        top: 0,
        width: h,
        height: SIZE,
        transformOrigin: 'right',
        transform: 'rotateY(90deg)',
        background: `color-mix(in srgb, ${c} 35%, #000)`,
      }),
    },
    ...topFaces(h, c),
  ];
}

function topFaces(h: number, c: string): { style: CSSProperties; pulse?: boolean }[] {
  return [
    {
      style: face({
        inset: 0,
        transform: `translateZ(${h}px)`,
        background: `linear-gradient(135deg, color-mix(in srgb, ${c} 90%, #fff), ${c})`,
        boxShadow: `0 0 28px ${c}`,
        borderRadius: 4,
      }),
    },
    {
      pulse: true,
      style: face({
        left: SIZE / 2 - 6,
        top: SIZE / 2 - 6,
        width: 12,
        height: 12,
        borderRadius: 999,
        transform: `translateZ(${h + 22}px)`,
        background: c,
        boxShadow: `0 0 16px 4px ${c}`,
      }),
    },
  ];
}

/** One room as a lit 3D block: taller and warmer means more PM2.5. Decorative only. */
function Block({ room }: { room: RoomLevel }) {
  const list = faces(heightOf(room.pm25), BAND_COLOUR[room.band]);
  return (
    <div className="relative" style={{ width: SIZE, height: SIZE, transformStyle: 'preserve-3d' }}>
      {list.map((f, i) => (
        <div key={i} className={f.pulse ? 'pulse-glow' : undefined} style={f.style} />
      ))}
    </div>
  );
}

function RoomList({ lang, rooms }: { lang: Lang; rooms: RoomLevel[] }) {
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {rooms.map((r) => (
        <li
          key={r.roomId}
          className="panel-inset flex items-center gap-3 px-3 py-2 text-sm text-fg"
        >
          <span
            aria-hidden="true"
            className="h-3 w-3 shrink-0 rounded-sm"
            style={{
              background: BAND_COLOUR[r.band],
              boxShadow: `0 0 10px ${BAND_COLOUR[r.band]}`,
            }}
          />
          {format(lang, 'home3d.room', {
            room: r.roomName,
            value: formatNumber(r.pm25, lang),
            band: t(lang, `band.${r.band}` as MessageKey),
          })}
        </li>
      ))}
    </ul>
  );
}

interface Props {
  lang: Lang;
  profile: Profile;
  forecast: Forecast;
  nowIso: string;
}

/** The home in 3D: each room's estimated PM2.5 over the next 24 h, from the indoor model. */
export function HomeView3D({ lang, profile, forecast, nowIso }: Props) {
  const rooms = useMemo(
    () => roomLevels(profile, buildTimeline(forecast, nowIso), appConfig, WHO_24H),
    [profile, forecast, nowIso],
  );
  const cols = rooms.length > 4 ? 3 : 2;
  return (
    <section
      aria-labelledby="home3d-heading"
      className="panel glow-lime flex flex-col gap-4 overflow-hidden p-5"
    >
      <h3 id="home3d-heading" className="text-lg font-semibold text-fg">
        {t(lang, 'home3d.heading')}
      </h3>
      <div
        aria-hidden="true"
        className="grid h-60 place-items-center sm:h-72"
        style={{ perspective: 1000 }}
      >
        <div
          className="grid rounded-2xl border border-line bg-panel-3/60 p-6"
          style={{ ...FLOOR, gridTemplateColumns: `repeat(${cols}, ${SIZE}px)` }}
        >
          {rooms.map((r) => (
            <Block key={r.roomId} room={r} />
          ))}
        </div>
      </div>
      <RoomList lang={lang} rooms={rooms} />
      <p className="text-sm text-muted">{t(lang, 'home3d.note')}</p>
    </section>
  );
}
