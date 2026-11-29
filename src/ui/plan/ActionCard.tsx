'use client';

import type { Member } from '@/domain';
import { displayTula, type RankedAction } from '@/engine';
import { format, isMessageKey, t, type Lang } from '@/i18n';
import { TulaScale } from './TulaScale';

/** Translated action title; falls back to the id if a title is missing (tested not to happen). */
export function actionTitle(lang: Lang, id: string): string {
  const key = `action.${id}`;
  return isMessageKey(key) ? t(lang, key) : id;
}

/** Cost tier, confidence and the provisional badge for an action. */
export function Badges({ lang, ranked }: { lang: Lang; ranked: RankedAction }) {
  const tula = displayTula(ranked.tula);
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-neutral-800">
      <span
        className={`rounded-full border border-ink px-2 py-0.5 font-medium text-ink ${ranked.action.costTier === 0 ? 'bg-lime' : 'bg-violet-soft'}`}
      >
        {t(lang, `tier.${ranked.action.costTier}`)}
      </span>
      <span>
        {format(lang, 'tula.confidence', { level: t(lang, `confidence.${tula.confidence}`) })}
      </span>
      {tula.provisional && (
        <span
          className="rounded-full border border-orange bg-orange-soft px-2 py-0.5 font-medium text-ink"
          title={t(lang, 'tula.provisionalHint')}
        >
          {t(lang, 'tula.provisional')}
        </span>
      )}
    </p>
  );
}

/** One ranked action with its cost tier, confidence, provisional badge and Tula scale. */
export function ActionCard({
  lang,
  ranked,
  members,
}: {
  lang: Lang;
  ranked: RankedAction;
  members: Member[];
}) {
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-neutral-300 bg-white p-4">
      <h3 className="text-lg font-semibold text-ink">{actionTitle(lang, ranked.action.id)}</h3>
      <Badges lang={lang} ranked={ranked} />
      <TulaScale lang={lang} tula={displayTula(ranked.tula)} members={members} />
    </li>
  );
}
