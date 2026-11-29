'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { Forecast } from '@/domain';
import { t } from '@/i18n';
import { BrandLogo } from './BrandLogo';
import { ForecastPanel } from './ForecastPanel';
import { LanguageToggle } from './LanguageToggle';
import { PlanSectionClient } from './plan/PlanSectionClient';
import { SiteFooter } from './SiteFooter';
import { useLang } from './useLang';

/** Sample homes load on demand (they pull in the profile schema). */
const SampleHomes = dynamic(() => import('./SampleHomes'), { ssr: false });
/** FR-10 loads only once a forecast is shown. */
const ShareOutlook = dynamic(() => import('./share/ShareOutlook'), { ssr: false });

/** Home page: name, promise, language switch, today's plan, the forecast and "delete my data". */
export function HomeIntro() {
  const lang = useLang();
  const [forecast, setForecast] = useState<Forecast | null>(null);
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-4 rounded-3xl bg-ink p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1>
            <BrandLogo lang={lang} decorative />
            <span className="sr-only">{t(lang, 'app.name')}</span>
          </h1>
          <LanguageToggle />
        </div>
        <p className="text-3xl leading-tight font-bold text-white">{t(lang, 'app.tagline')}</p>
        <p className="text-base leading-relaxed text-neutral-300">{t(lang, 'home.promise')}</p>
      </header>
      <SampleHomes lang={lang} />
      <PlanSectionClient forecast={forecast} />
      <ForecastPanel onForecast={setForecast} />
      {forecast && <ShareOutlook lang={lang} forecast={forecast} />}
      <SiteFooter lang={lang} />
    </main>
  );
}
