'use client';

import { useMemo } from 'react';
import { appConfig } from '@/config';
import type { Profile } from '@/domain';
import { plugSchedules, type PlugSchedule as Plug } from '@/engine/plugSchedule';
import { format, t, type Lang } from '@/i18n';
import { formatNumber, hourLabel } from '../format';
import { CopyButton } from '../share/CopyButton';

const STUDY =
  'https://www.theigc.org/blogs/why-dont-households-bangladesh-adopt-indoor-air-purifiers';

function PlugRow({ lang, plug }: { lang: Lang; plug: Plug }) {
  const times = { room: plug.roomName, on: hourLabel(plug.onHour), off: hourLabel(plug.offHour) };
  return (
    <li className="panel-inset flex flex-col gap-2 p-3">
      <span className="text-base font-semibold text-fg tabular-nums">
        {format(lang, 'plug.row', times)}
      </span>
      <span className="text-sm text-muted">
        {format(lang, 'plug.cost', {
          hours: formatNumber(plug.hours, lang),
          rupees: formatNumber(plug.rupeesPerMonth, lang),
        })}
      </span>
      <div>
        <CopyButton lang={lang} text={format(lang, 'plug.copyText', times)} label="plug.copy" />
      </div>
    </li>
  );
}

/** FR-20: brand-neutral smart-plug ON/OFF times for each purifier, so it runs on its own. */
export default function PlugSchedule({ lang, profile }: { lang: Lang; profile: Profile }) {
  const plugs = useMemo(() => plugSchedules(profile, appConfig), [profile]);
  if (plugs.length === 0) return null;
  return (
    <section aria-labelledby="plug-heading" className="panel glow-lime flex flex-col gap-3 p-5">
      <h3 id="plug-heading" className="text-lg font-semibold text-fg">
        {t(lang, 'plug.heading')}
      </h3>
      <p className="text-base text-muted">{t(lang, 'plug.why')}</p>
      <ul className="flex flex-col gap-2">
        {plugs.map((p) => (
          <PlugRow key={p.roomId} lang={lang} plug={p} />
        ))}
      </ul>
      <p className="text-sm text-muted">{t(lang, 'plug.howto')}</p>
      <a href={STUDY} className="text-sm text-lime underline" rel="noopener noreferrer">
        {t(lang, 'plug.source')}
      </a>
    </section>
  );
}
