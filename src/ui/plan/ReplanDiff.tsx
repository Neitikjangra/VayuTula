'use client';

import type { HourRange } from '@/domain';
import type { PlanDiff, PlanSnapshot } from '@/engine/replan';
import { format, t, type Lang } from '@/i18n';
import { formatNumber, hourLabel } from '../format';
import { actionTitle } from './ActionCard';
import { useReplan } from './useReplan';

function windowText(lang: Lang, w: HourRange | null): string {
  return w ? `${hourLabel(w.fromHour)}–${hourLabel(w.toHour)}` : t(lang, 'replan.anyTime');
}

/** One line per change, and nothing for steps that stayed the same (FR-9). */
function lines(lang: Lang, d: PlanDiff): string[] {
  const title = (id: string) => actionTitle(lang, id);
  return [
    ...(d.outdoor
      ? [
          format(lang, 'replan.outdoor', {
            from: formatNumber(d.outdoor.from, lang),
            to: formatNumber(d.outdoor.to, lang),
          }),
        ]
      : []),
    ...d.added.map((id) => format(lang, 'replan.added', { title: title(id) })),
    ...d.removed.map((id) => format(lang, 'replan.removed', { title: title(id) })),
    ...d.moved.map((m) =>
      format(lang, 'replan.moved', {
        title: title(m.actionId),
        from: windowText(lang, m.from),
        to: windowText(lang, m.to),
      }),
    ),
  ];
}

/** FR-9: "What changed since your last plan", shown after a forecast change. */
export function ReplanDiff({
  lang,
  snapshot,
  home,
}: {
  lang: Lang;
  snapshot: PlanSnapshot;
  home: string;
}) {
  const { diff, dismiss } = useReplan(snapshot, home);
  if (!diff) return null;
  return (
    <section
      aria-labelledby="replan-heading"
      className="flex flex-col gap-2 rounded-xl border-2 border-amber-700 bg-amber-50 p-4"
    >
      <h3 id="replan-heading" className="text-lg font-semibold text-slate-900">
        {t(lang, 'replan.heading')}
      </h3>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-base text-slate-900">
        {lines(lang, diff).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={dismiss}
        className="min-h-11 self-start rounded-lg border border-slate-700 px-4 py-2 text-base font-medium text-slate-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sky-800"
      >
        {t(lang, 'replan.dismiss')}
      </button>
    </section>
  );
}
