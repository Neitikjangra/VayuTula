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
import { HomeView3D } from './HomeView3D';
import { KpiTiles } from './KpiTiles';
import { homeKey, snapshotOf } from './replanSnapshot';
import { TulaMeter } from './TulaMeter';
import { usePlan } from './usePlan';
import { useTicks } from './useTicks';

/** FR-15 and FR-18 load after the plan, so they add nothing to the first load. */
const HomeAir = dynamic(() => import('./HomeAir'), { ssr: false });
/** FR-8 also loads on demand. */
const WhatIf = dynamic(() => import('./WhatIf'), { ssr: false });
/** FR-19 and FR-20 load on demand too. */
const StuffyRoom = dynamic(() => import('./StuffyRoom'), { ssr: false });
const PlugSchedule = dynamic(() => import('./PlugSchedule'), { ssr: false });

function Message({ lang, message }: { lang: Lang; message: MessageKey }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <p className="text-base text-muted">{t(lang, message)}</p>
      {message === 'plan.noProfile' && (
        <Link
          href="/setup"
          className="min-h-11 rounded-lg btn-neon px-4 py-2 text-base font-medium "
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
    <details className="rounded-xl border border-line panel p-4">
      <summary className="min-h-11 cursor-pointer py-2 text-lg font-semibold text-fg">
        {t(lang, 'plan.allActions')}
      </summary>
      <p className="mb-3 text-base text-muted">{t(lang, 'plan.intro')}</p>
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
      <p className="text-base text-muted">{t(lang, 'plan.todayIntro')}</p>
      {aiUnavailable && (
        <p role="status" className="text-sm text-muted">
          {t(lang, 'plan.aiUnavailable')}
        </p>
      )}
      {writing && (
        <p role="status" className="text-sm text-muted">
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

/** The 3D home, home air (FR-15, 18), stuffy room (FR-19), plug (FR-20), what-if (FR-8). */
function Extras({ lang, profile, forecast, nowIso, data }: ExtrasProps) {
  return (
    <>
      <HomeView3D lang={lang} profile={profile} forecast={forecast} nowIso={nowIso} />
      <HomeAir lang={lang} profile={profile} forecast={forecast} nowIso={nowIso} />
      <StuffyRoom lang={lang} profile={profile} forecast={forecast} nowIso={nowIso} />
      <PlugSchedule lang={lang} profile={profile} />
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

function PlanHeading({ lang, hasHome }: { lang: Lang; hasHome: boolean }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="plan-heading" className="text-2xl font-bold tracking-tight text-fg">
        {t(lang, 'plan.todayHeading')}
      </h2>
      {hasHome && (
        <Link href="/setup" className="text-base font-medium text-lime underline">
          {t(lang, 'nav.editHome')}
        </Link>
      )}
    </div>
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
  const ready = result.ok && profile && forecast;
  return (
    <section aria-labelledby="plan-heading" className="flex flex-col gap-6">
      {ready && <KpiTiles lang={lang} forecast={forecast} nowIso={nowIso} />}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-7">
          {profile && <NudgeBanner lang={lang} profile={profile} />}
          <PlanHeading lang={lang} hasHome={profile !== null} />
          <div aria-live="polite" className="flex flex-col gap-4">
            {result.ok && profile ? (
              <TodayPlan lang={lang} profile={profile} data={result.data} />
            ) : (
              <Message lang={lang} message={result.ok ? 'plan.none' : result.message} />
            )}
          </div>
        </div>
        {ready && (
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
            <Extras
              lang={lang}
              profile={profile}
              forecast={forecast}
              nowIso={nowIso}
              data={result.data}
            />
          </div>
        )}
      </div>
    </section>
  );
}
