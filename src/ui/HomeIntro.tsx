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
    <main
      id="main"
      className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10"
    >
      <header className="flex flex-col gap-4 panel glow-lime p-6 text-fg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1>
            <BrandLogo lang={lang} decorative />
            <span className="sr-only">{t(lang, 'app.name')}</span>
          </h1>
          <LanguageToggle />
        </div>
        <p className="max-w-3xl text-3xl leading-tight font-bold tracking-tight text-fg sm:text-4xl lg:text-5xl">
          {t(lang, 'app.tagline')}
        </p>
        <p className="max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          {t(lang, 'home.promise')}
        </p>
      </header>
      <SampleHomes lang={lang} />
      <PlanSectionClient forecast={forecast} />
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <ForecastPanel onForecast={setForecast} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          {forecast && <ShareOutlook lang={lang} forecast={forecast} />}
        </div>
      </div>
      <SiteFooter lang={lang} />
    </main>
  );
}
