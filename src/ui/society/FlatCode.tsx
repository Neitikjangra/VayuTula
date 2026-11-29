'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo } from 'react';
import type { PlanResponse, Profile } from '@/domain';
import { t, type Lang } from '@/i18n';
import type { PlanData } from '../plan/planData';
import { CopyButton } from '../share/CopyButton';
import { encodePlanCode, flatPlanFrom } from './planCode';
import { saveFlatCode } from './flatCodeStorage';

interface Props {
  lang: Lang;
  profile: Profile;
  plan: PlanResponse;
  data: PlanData;
}

/** FR-17: this flat's plan code to share with the society (counts and action ids only). */
export function FlatCode({ lang, profile, plan, data }: Props) {
  const id = useId();
  const code = useMemo(
    () => encodePlanCode(flatPlanFrom(profile, plan, data)),
    [profile, plan, data],
  );
  useEffect(() => saveFlatCode(code), [code]);
  return (
    <section
      aria-labelledby={`${id}-h`}
      className="flex flex-col gap-2 rounded-xl border border-slate-300 bg-white p-4"
    >
      <h3 id={`${id}-h`} className="text-lg font-semibold text-slate-900">
        {t(lang, 'flatCode.heading')}
      </h3>
      <p className="text-base text-slate-800">{t(lang, 'flatCode.intro')}</p>
      <label htmlFor={id} className="text-sm font-medium text-slate-900">
        {t(lang, 'flatCode.label')}
      </label>
      <input
        id={id}
        readOnly
        value={code}
        className="min-h-11 w-full rounded-lg border border-slate-500 bg-slate-50 px-3 font-mono text-sm text-slate-900"
      />
      <div className="flex flex-wrap items-center gap-2">
        <CopyButton lang={lang} text={code} />
        <Link
          href="/society"
          className="min-h-11 rounded-lg px-4 py-2 text-base font-medium text-sky-900 underline"
        >
          {t(lang, 'flatCode.open')}
        </Link>
      </div>
    </section>
  );
}
