'use client';

import { useId, useMemo, useState, type FormEvent } from 'react';
import { appConfig, healthStatements } from '@/config';
import { MAX_WHATIF_CHARS, type Forecast, type Member, type Profile } from '@/domain';
import { displayTula } from '@/engine/display';
import type { WhatIfChoice } from '@/engine/whatif';
import { format, t, type Lang } from '@/i18n';
import { formatNumber } from '../format';
import { actionTitle } from './ActionCard';
import { TulaScale } from './TulaScale';
import { useWhatIf, type WhatIfAnswer } from './useWhatIf';
import { choicesFor, toOption } from './whatifClient';

const BUTTON =
  'min-h-11 rounded-lg px-4 py-2 text-base font-medium focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet-deep';
const MAX_SUGGESTIONS = 4;
const CONSULT = healthStatements.find((s) => s.id === 'consult-doctor');

/** The biggest changes worth asking about: purchases and switches first, by breathe-in gain. */
function suggestions(choices: WhatIfChoice[]): WhatIfChoice[] {
  return [...choices]
    .filter((c) => c.action.costTier > 0 || c.action.group === 'commute-mode')
    .sort((a, b) => displayTula(b.tula).inhaledTotal - displayTula(a.tula).inhaledTotal)
    .slice(0, MAX_SUGGESTIONS);
}

function Suggestions({
  lang,
  list,
  onPick,
}: {
  lang: Lang;
  list: WhatIfChoice[];
  onPick: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {list.map((c) => (
        <button
          key={c.action.id}
          type="button"
          onClick={() => onPick(c.action.id)}
          className={`${BUTTON} border border-ink text-left text-ink`}
        >
          {format(lang, 'whatif.chip', { title: actionTitle(lang, c.action.id) })}
        </button>
      ))}
    </div>
  );
}

interface AnswerProps {
  lang: Lang;
  answer: Extract<WhatIfAnswer, { kind: 'answer' }>;
  choice: WhatIfChoice;
  members: Member[];
}

/** The engine's numbers for the change, with the AI's explanation when there is one. */
function Answer({ lang, answer, choice, members }: AnswerProps) {
  const price = toOption(lang, choice).oneOffRupees;
  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-2 rounded-lg border border-neutral-300 bg-surface p-3"
    >
      <h4 className="text-base font-semibold text-ink">{actionTitle(lang, choice.action.id)}</h4>
      {answer.text && (
        <span className="self-start rounded-full border border-neutral-500 px-2 text-xs text-neutral-800">
          {t(lang, 'plan.aiWritten')}
        </span>
      )}
      <p className="text-base text-ink">{answer.text ?? t(lang, 'whatif.engineAnswer')}</p>
      <TulaScale lang={lang} tula={displayTula(choice.tula)} members={members} />
      {price > 0 && (
        <p className="text-sm text-neutral-800">
          {format(lang, 'whatif.price', { value: formatNumber(price, lang) })}
        </p>
      )}
    </div>
  );
}

function Status({ lang, answer }: { lang: Lang; answer: WhatIfAnswer }) {
  const key = {
    busy: 'whatif.thinking',
    declined: 'whatif.declined',
    failed: 'whatif.failed',
    rateLimited: 'intake.rateLimited',
  } as const;
  if (!(answer.kind in key)) return null;
  return (
    <p role="status" className="text-base text-neutral-800">
      {t(lang, key[answer.kind as keyof typeof key])}
    </p>
  );
}

function QuestionForm({
  lang,
  busy,
  onAsk,
}: {
  lang: Lang;
  busy: boolean;
  onAsk: (q: string) => void;
}) {
  const id = useId();
  const [text, setText] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onAsk(text);
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {t(lang, 'whatif.label')}
      </label>
      <input
        id={id}
        type="text"
        required
        maxLength={MAX_WHATIF_CHARS}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t(lang, 'whatif.placeholder')}
        className="min-h-11 w-full rounded-lg border border-neutral-500 bg-white px-3 text-base text-ink"
      />
      <button
        type="submit"
        disabled={busy}
        className={`${BUTTON} self-end bg-ink text-white disabled:opacity-60`}
      >
        {t(lang, busy ? 'whatif.thinking' : 'whatif.ask')}
      </button>
    </form>
  );
}

interface Props {
  lang: Lang;
  profile: Profile;
  forecast: Forecast;
  nowIso: string;
  /** The ranked list's simulations, reused so nothing is simulated twice. */
  ranked?: WhatIfChoice[];
}

/** FR-8: ask "what if"; the engine computes, the AI only explains (numbers checked). */
export default function WhatIf({ lang, profile, forecast, nowIso, ranked }: Props) {
  const choices = useMemo(
    () => choicesFor(profile, forecast, nowIso, appConfig, ranked),
    [profile, forecast, nowIso, ranked],
  );
  const options = useMemo(() => choices.map((c) => toOption(lang, c)), [choices, lang]);
  const { answer, symptom, ask, pick } = useWhatIf(lang, options);
  const chosen =
    answer.kind === 'answer' ? choices.find((c) => c.action.id === answer.actionId) : undefined;
  return (
    <section
      aria-labelledby="whatif-heading"
      className="flex flex-col gap-3 rounded-xl border border-neutral-300 bg-white p-4"
    >
      <h3 id="whatif-heading" className="text-lg font-semibold text-ink">
        {t(lang, 'whatif.heading')}
      </h3>
      <p className="text-base text-neutral-800">{t(lang, 'whatif.intro')}</p>
      <QuestionForm lang={lang} busy={answer.kind === 'busy'} onAsk={(q) => void ask(q)} />
      <Suggestions lang={lang} list={suggestions(choices)} onPick={pick} />
      <Status lang={lang} answer={answer} />
      {symptom && CONSULT && (
        <p
          role="alert"
          className="rounded-lg border-2 border-orange bg-orange-soft p-3 text-base text-ink"
        >
          {lang === 'hi' ? CONSULT.hi : CONSULT.en}
        </p>
      )}
      {answer.kind === 'answer' && chosen && (
        <Answer lang={lang} answer={answer} choice={chosen} members={profile.members} />
      )}
    </section>
  );
}
