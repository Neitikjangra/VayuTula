'use client';

import { useEffect, useMemo, useState } from 'react';
import health from '@/config/health-library.json';
import type { Forecast } from '@/domain/forecast';
import { tomorrowOutlook } from '@/engine/outlook';
import { t, type Lang } from '@/i18n';
import { loadPlace } from '../forecastStorage';
import type { SelectedPlace } from '../selectedPlace';
import { shareMessage, whatsappLink } from './shareMessage';

const WHO_24H = health.values.who24hPm25.value;
const APP_URL = 'https://vayutula.vercel.app';
const BUTTON =
  'min-h-11 rounded-lg px-4 py-2 text-base font-medium focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sky-800';

type Copy = 'idle' | 'copied' | 'failed';

function CopyButton({ lang, text }: { lang: Lang; text: string }) {
  const [state, setState] = useState<Copy>('idle');
  const copy = () =>
    void navigator.clipboard
      .writeText(text)
      .then(() => setState('copied'))
      .catch(() => setState('failed'));
  return (
    <>
      <button
        type="button"
        onClick={copy}
        className={`${BUTTON} border border-sky-900 text-sky-900`}
      >
        {t(lang, 'share.copy')}
      </button>
      <p role="status" className="w-full text-sm text-slate-800">
        {state === 'idle' ? '' : t(lang, state === 'copied' ? 'share.copied' : 'share.copyFailed')}
      </p>
    </>
  );
}

/** The message for the stored place, or null while tomorrow is not in the forecast. */
function useShareText(lang: Lang, forecast: Forecast): string | null {
  const [nowIso] = useState(() => new Date().toISOString());
  const [place, setPlace] = useState<SelectedPlace | null>(null);
  useEffect(() => {
    void loadPlace().then(setPlace);
  }, [forecast]);
  return useMemo(() => {
    const outlook = tomorrowOutlook(forecast, nowIso, WHO_24H);
    return outlook ? shareMessage(lang, outlook, place, WHO_24H, APP_URL) : null;
  }, [lang, forecast, nowIso, place]);
}

function ShareActions({ lang, text }: { lang: Lang; text: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={whatsappLink(text)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${BUTTON} bg-emerald-800 text-white`}
      >
        {t(lang, 'share.whatsapp')}
      </a>
      <CopyButton lang={lang} text={text} />
    </div>
  );
}

/** FR-10: tomorrow's outlook and 3 collective actions as a WhatsApp-ready message (no personal data). */
export default function ShareOutlook({ lang, forecast }: { lang: Lang; forecast: Forecast }) {
  const text = useShareText(lang, forecast);
  return (
    <section
      aria-labelledby="share-heading"
      className="flex flex-col gap-3 rounded-xl border border-slate-300 bg-white p-4"
    >
      <h2 id="share-heading" className="text-xl font-bold text-slate-900">
        {t(lang, 'share.heading')}
      </h2>
      {text === null ? (
        <p className="text-base text-slate-800">{t(lang, 'share.unavailable')}</p>
      ) : (
        <>
          <p className="text-base text-slate-800">{t(lang, 'share.intro')}</p>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-900">
            {t(lang, 'share.preview')}
            <textarea
              readOnly
              value={text}
              rows={10}
              className="w-full rounded-lg border border-slate-500 bg-slate-50 p-3 text-base font-normal text-slate-900"
            />
          </label>
          <ShareActions lang={lang} text={text} />
        </>
      )}
    </section>
  );
}
