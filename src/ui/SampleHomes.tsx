'use client';

import Link from 'next/link';
import { useState } from 'react';
import { t, type Lang } from '@/i18n';
import { savePlace } from './forecastStorage';
import { loadProfile, saveProfile } from './profileStorage';
import { SAMPLE_IDS, SAMPLE_KEY, SAMPLE_PLACES, sampleProfile, type SampleId } from './samples';

const BUTTON =
  'min-h-11 rounded-lg px-4 py-2 text-base font-medium focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-lime';

function currentSample(): SampleId | null {
  try {
    const id = window.localStorage.getItem(SAMPLE_KEY);
    return SAMPLE_IDS.find((s) => s === id) ?? null;
  } catch {
    return null;
  }
}

/** Saves the sample as the home on this device (with its city), then reloads the plan. */
export function loadSample(
  id: SampleId,
  lang: Lang,
  reload = () => window.location.reload(),
): void {
  saveProfile(sampleProfile(id, lang));
  savePlace(SAMPLE_PLACES[id]);
  try {
    window.localStorage.setItem(SAMPLE_KEY, id);
    window.localStorage.removeItem('vayutula.ticks');
  } catch {
    // Storage blocked: the sample still shows until the page is closed.
  }
  reload();
}

function Confirm({ lang, onYes, onNo }: { lang: Lang; onYes: () => void; onNo: () => void }) {
  return (
    <div
      role="alertdialog"
      aria-labelledby="sample-confirm"
      className="flex flex-col gap-2 rounded-xl border-2 border-orange bg-orange-soft p-3"
    >
      <p id="sample-confirm" className="text-base text-fg">
        {t(lang, 'sample.confirm')}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onYes} className={`${BUTTON} btn-neon `}>
          {t(lang, 'sample.replace')}
        </button>
        <button
          type="button"
          onClick={onNo}
          className={`${BUTTON} border border-line-strong text-fg`}
        >
          {t(lang, 'sample.keep')}
        </button>
      </div>
    </div>
  );
}

/** Labels the saved home as a sample, with a way to set up one's own. */
function ActiveSample({ lang, id }: { lang: Lang; id: SampleId }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-base text-fg">
      <span className="rounded-full border border-lime bg-lime px-2 py-0.5 text-sm font-medium text-ink">
        {t(lang, 'sample.badge')}
      </span>
      <span>{t(lang, `sample.name.${id}`)}</span>
      <Link href="/setup" className="font-medium underline">
        {t(lang, 'sample.ownHome')}
      </Link>
    </p>
  );
}

/** "Try a sample home": two ready-made homes, never replacing the user's own without asking. */
export default function SampleHomes({ lang, reload }: { lang: Lang; reload?: () => void }) {
  const [active] = useState(currentSample);
  const [asking, setAsking] = useState<SampleId | null>(null);
  const choose = (id: SampleId) => {
    const ownHome = loadProfile() !== null && active === null;
    if (ownHome) setAsking(id);
    else loadSample(id, lang, reload);
  };
  return (
    <section
      aria-labelledby="samples-heading"
      className="flex flex-col gap-3 rounded-2xl border border-line panel p-4"
    >
      <h2 id="samples-heading" className="text-lg font-semibold text-fg">
        {t(lang, 'sample.heading')}
      </h2>
      {active && <ActiveSample lang={lang} id={active} />}
      <div className="flex flex-col gap-2 sm:flex-row">
        {SAMPLE_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => choose(id)}
            className={`${BUTTON} text-left ${active === id ? 'btn-neon' : 'btn-ghost'}`}
          >
            <span className="block font-semibold">{t(lang, `sample.name.${id}`)}</span>
            <span className="block text-sm font-normal">{t(lang, `sample.detail.${id}`)}</span>
          </button>
        ))}
      </div>
      {asking && (
        <Confirm
          lang={lang}
          onYes={() => loadSample(asking, lang, reload)}
          onNo={() => setAsking(null)}
        />
      )}
    </section>
  );
}
