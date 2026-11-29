'use client';

import { useId, useState } from 'react';
import type { Member, PlanCandidate } from '@/domain';
import { displayTula } from '@/engine/display';
import type { RankedAction } from '@/engine/rank';
import { format, t, type Lang } from '@/i18n';
import { formatNumber, hourLabel } from '../format';
import { Badges, actionTitle } from './ActionCard';
import type { PlanData } from './planData';
import { TulaScale } from './TulaScale';
import { WhyPanel } from './WhyPanel';

/** Built-in reason from the engine's displayed numbers, used when there is no AI text. */
export function templateReason(lang: Lang, c: PlanCandidate): string {
  const { inhaledTotal, rupees, co2Kg } = c.numbers;
  if (inhaledTotal > 0)
    return format(lang, 'plan.reasonInhaled', { value: formatNumber(inhaledTotal, lang) });
  if (rupees > 0) return format(lang, 'plan.reasonRupees', { value: formatNumber(rupees, lang) });
  if (co2Kg > 0) return format(lang, 'plan.reasonCo2', { value: formatNumber(co2Kg, lang) });
  return t(lang, 'plan.reasonGeneric');
}

function windowText(lang: Lang, c: PlanCandidate): string {
  const w = c.timeWindow;
  return w
    ? format(lang, 'plan.window', { from: hourLabel(w.fromHour), to: hourLabel(w.toHour) })
    : t(lang, 'plan.anyTime');
}

function Reason({
  lang,
  whyText,
  candidate,
}: {
  lang: Lang;
  whyText: string | null;
  candidate: PlanCandidate;
}) {
  return (
    <p className="flex flex-col gap-1 text-base text-fg">
      {whyText && (
        <span className="self-start rounded-full border border-line-strong px-2 text-xs text-muted">
          {t(lang, 'plan.aiWritten')}
        </span>
      )}
      <span>{whyText ?? templateReason(lang, candidate)}</span>
    </p>
  );
}

const OUTLINE_BUTTON =
  'min-h-11 self-start rounded-lg border border-line-strong px-4 py-2 text-base font-medium text-fg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-lime';

const DONE_BUTTON =
  'min-h-11 self-start rounded-lg px-4 py-2 text-base font-medium focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-lime';

/** "Mark as done" / "Done": ticks the step for today's Tula meter (aria-pressed). */
function DoneToggle({ lang, done, onToggle }: { lang: Lang; done: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={done}
      onClick={onToggle}
      className={done ? `${DONE_BUTTON} btn-neon` : OUTLINE_BUTTON}
    >
      {t(lang, done ? 'plan.isDone' : 'plan.markDone')}
    </button>
  );
}

interface Props {
  lang: Lang;
  ranked: RankedAction;
  candidate: PlanCandidate;
  whyText: string | null;
  members: Member[];
  data: PlanData;
  budget: string;
  done: boolean;
  onToggle: () => void;
}

/** "Why this step?" with its panel (FR-7). */
function WhyToggle(props: Omit<Props, 'whyText' | 'members' | 'done' | 'onToggle'>) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={OUTLINE_BUTTON}
      >
        {t(props.lang, 'plan.why')}
      </button>
      {open && <WhyPanel id={panelId} {...props} />}
    </>
  );
}

/** One plan item (FR-6): title, badges, time window, reason, Tula scale, done tick and why panel. */
export function PlanItemCard(props: Props) {
  const { lang, ranked, candidate, whyText, members, done, onToggle } = props;
  return (
    <li className={`panel flex flex-col gap-3 p-5 ${done ? 'glow-lime' : ''}`}>
      <h3 className="text-lg font-semibold text-fg">{actionTitle(lang, candidate.actionId)}</h3>
      <Badges lang={lang} ranked={ranked} />
      <p className="text-base font-medium text-fg">{windowText(lang, candidate)}</p>
      <Reason lang={lang} whyText={whyText} candidate={candidate} />
      <TulaScale lang={lang} tula={displayTula(ranked.tula)} members={members} />
      <div className="flex flex-wrap gap-2">
        <DoneToggle lang={lang} done={done} onToggle={onToggle} />
        <WhyToggle
          lang={lang}
          ranked={ranked}
          candidate={candidate}
          data={props.data}
          budget={props.budget}
        />
      </div>
    </li>
  );
}
