'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Forecast, PlanResponse, Profile } from '@/domain';
import { displayTula } from '@/engine/display';
import { todayTotals } from '@/engine/meter';
import { t, type Lang, type MessageKey } from '@/i18n';
import { loadProfile } from '../profileStorage';
import { useLang } from '../useLang';
import { ActionCard } from './ActionCard';
import { NudgeBanner } from './NudgeBanner';
import { planData, type PlanData } from './planData';
import { PlanItemCard } from './PlanItemCard';
import { ReplanDiff } from './ReplanDiff';
import { FlatCode } from '../society/FlatCode';
import { homeKey, snapshotOf } from './replanSnapshot';
import { TulaMeter } from './TulaMeter';
import { usePlan } from './usePlan';
import { useTicks } from './useTicks';

/** FR-15 and FR-18 load after the plan, so they add nothing to the first load. */
const HomeAir = dynamic(() => import('./HomeAir'), { ssr: false });
/** FR-8 also loads on demand. */
const WhatIf = dynamic(() => import('./WhatIf'), { ssr: false });

function Message({ lang, message }: { lang: Lang; message: MessageKey }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <p className="text-base text-neutral-800">{t(lang, message)}</p>
      {message === 'plan.noProfile' && (
        <Link
          href="/setup"
          className="min-h-11 rounded-lg bg-ink px-4 py-2 text-base font-medium text-white"
        >
          {t(lang, 'nav.setup')}
        </Link>
      )}
    </div>
  );
}

interface ListProps {
  lang: Lang;
  profile: Profile;
  data: PlanData;
  plan: PlanResponse;
  done: string[];
  toggle: (actionId: string) => void;
}

function PlanList({ lang, profile, data, plan, done, toggle }: ListProps) {
  const budget = t(lang, `budget.${profile.budgetTier}`);
  return (
    <ol aria-labelledby="plan-heading" className="flex flex-col gap-3">
      {plan.items.map((item) => {
        const ranked = data.ranked.find((r) => r.action.id === item.actionId);
        const candidate = data.candidates.find((c) => c.actionId === item.actionId);
        if (!ranked || !candidate) return null;
        return (
          <PlanItemCard
            key={item.actionId}
            {...{ lang, ranked, candidate, data, budget }}
            whyText={item.whyText}
            members={profile.members}
            done={done.includes(item.actionId)}
            onToggle={() => toggle(item.actionId)}
          />
        );
      })}
    </ol>
  );
}

type SectionProps = Omit<ListProps, 'plan' | 'done' | 'toggle'>;

function AllActions({ lang, profile, data }: SectionProps) {
  return (
    <details className="rounded-xl border border-neutral-300 bg-white p-4">
      <summary className="min-h-11 cursor-pointer py-2 text-lg font-semibold text-ink">
        {t(lang, 'plan.allActions')}
      </summary>
      <p className="mb-3 text-base text-neutral-700">{t(lang, 'plan.intro')}</p>
      <ol className="flex flex-col gap-3">
        {data.ranked.map((r) => (
          <ActionCard key={r.action.id} lang={lang} ranked={r} members={profile.members} />
        ))}
      </ol>
    </details>
  );
}

/** The displayed Tula numbers of each plan step, for today's meter. */
function planSteps(plan: PlanResponse, data: PlanData) {
  return plan.items.flatMap((item) => {
    const ranked = data.ranked.find((r) => r.action.id === item.actionId);
    return ranked ? [{ actionId: item.actionId, tula: displayTula(ranked.tula) }] : [];
  });
}

function TodayPlan({ lang, profile, data }: SectionProps) {
  const { plan, writing, aiUnavailable } = usePlan(profile, data);
  const { done, toggle } = useTicks();
  const totals = todayTotals(planSteps(plan, data), done);
  return (
    <>
      <p className="text-base text-neutral-700">{t(lang, 'plan.todayIntro')}</p>
      {aiUnavailable && (
        <p role="status" className="text-sm text-neutral-700">
          {t(lang, 'plan.aiUnavailable')}
        </p>
      )}
      {writing && (
        <p role="status" className="text-sm text-neutral-700">
          {t(lang, 'plan.writing')}
        </p>
      )}
      <ReplanDiff lang={lang} snapshot={snapshotOf(plan, data)} home={homeKey(profile)} />
      <TulaMeter lang={lang} totals={totals} members={profile.members} />
      <PlanList {...{ lang, profile, data, plan, done, toggle }} />
      <AllActions {...{ lang, profile, data }} />
      <FlatCode {...{ lang, profile, plan, data }} />
    </>
  );
}

interface ExtrasProps {
  lang: Lang;
  profile: Profile;
  forecast: Forecast;
  nowIso: string;
  data: PlanData;
}

/** Your home's air (FR-15, FR-18) and what-if (FR-8), reusing the plan's simulations. */
function Extras({ lang, profile, forecast, nowIso, data }: ExtrasProps) {
  return (
    <>
      <HomeAir lang={lang} profile={profile} forecast={forecast} nowIso={nowIso} />
      <WhatIf
        lang={lang}
        profile={profile}
        forecast={forecast}
        nowIso={nowIso}
        ranked={data.ranked}
      />
    </>
  );
}

/** Home: purifier nudge (FR-16), today's 3–5 actions (FR-6) with why panels (FR-7), all actions. */
export default function PlanSection({ forecast }: { forecast: Forecast | null }) {
  const lang = useLang();
  const [profile] = useState(loadProfile);
  const [nowIso] = useState(() => new Date().toISOString());
  const result = useMemo(
    () => planData(profile, forecast, nowIso, lang),
    [profile, forecast, nowIso, lang],
  );
  return (
    <section aria-labelledby="plan-heading" className="flex flex-col gap-4">
      {profile && <NudgeBanner lang={lang} profile={profile} />}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="plan-heading" className="text-2xl font-bold text-ink">
          {t(lang, 'plan.todayHeading')}
        </h2>
        {profile && (
          <Link href="/setup" className="text-base font-medium text-ink underline">
            {t(lang, 'nav.editHome')}
          </Link>
        )}
      </div>
      <div aria-live="polite" className="flex flex-col gap-3">
        {result.ok && profile ? (
          <TodayPlan lang={lang} profile={profile} data={result.data} />
        ) : (
          <Message lang={lang} message={result.ok ? 'plan.none' : result.message} />
        )}
      </div>
      {result.ok && profile && forecast && (
        <Extras
          lang={lang}
          profile={profile}
          forecast={forecast}
          nowIso={nowIso}
          data={result.data}
        />
      )}
    </section>
  );
}
