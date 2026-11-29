'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { appConfig } from '@/config';
import { mergeFlats } from '@/engine/society';
import { format, t, type Lang } from '@/i18n';
import { formatNumber } from '../format';
import { BrandLogo } from '../BrandLogo';
import { LanguageToggle } from '../LanguageToggle';
import { CopyButton, SHARE_BUTTON } from '../share/CopyButton';
import { whatsappLink } from '../share/shareMessage';
import { useLang } from '../useLang';
import { loadFlatCode } from './flatCodeStorage';
import { decodePlanCodes } from './planCode';
import { societyMessage } from './societyMessage';

const APP_URL = 'https://vayutula.vercel.app';

interface Result {
  message: string | null;
  flats: number;
  duplicates: number;
  invalid: number;
}

function combine(lang: Lang, text: string): Result {
  const { flats, duplicates, invalid } = decodePlanCodes(text);
  const message =
    flats.length > 0 ? societyMessage(lang, mergeFlats(flats, appConfig), APP_URL) : null;
  return { message, flats: flats.length, duplicates, invalid };
}

function summaryNote(lang: Lang, flats: number): string {
  if (flats === 0) return t(lang, 'society.none');
  if (flats === 1) return t(lang, 'society.summaryOne');
  return format(lang, 'society.summary', { flats: formatNumber(flats, lang) });
}

function Notes({ lang, r }: { lang: Lang; r: Result }) {
  const notes = [
    summaryNote(lang, r.flats),
    ...(r.duplicates > 0 ? [format(lang, 'society.merged', { count: r.duplicates })] : []),
    ...(r.invalid > 0 ? [format(lang, 'society.skipped', { count: r.invalid })] : []),
  ];
  return (
    // The status wraps the list: a role on the <ul> itself would hide its items from the list.
    <div role="status">
      <ul className="flex flex-col gap-1 text-base text-fg">
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </div>
  );
}

function Output({ lang, message }: { lang: Lang; message: string }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-sm font-medium text-fg">
        {t(lang, 'society.preview')}
        <textarea
          readOnly
          value={message}
          rows={12}
          className="w-full rounded-lg border border-line-strong bg-panel-2 p-3 text-base font-normal text-fg"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={whatsappLink(message)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${SHARE_BUTTON} btn-neon`}
        >
          {t(lang, 'share.whatsapp')}
        </a>
        <CopyButton lang={lang} text={message} />
      </div>
    </div>
  );
}

interface InputProps {
  lang: Lang;
  text: string;
  onText: (text: string) => void;
  onCombine: () => void;
}

/** The pasted codes, with one tap to add this flat's own code. */
function CodesInput({ lang, text, onText, onCombine }: InputProps) {
  const id = useId();
  const [mine] = useState(loadFlatCode);
  return (
    <>
      <label htmlFor={id} className="text-sm font-medium text-fg">
        {t(lang, 'society.codesLabel')}
      </label>
      <textarea
        id={id}
        rows={6}
        value={text}
        onChange={(e) => onText(e.target.value)}
        className="w-full rounded-lg border border-line-strong panel p-3 font-mono text-sm text-fg"
      />
      <div className="flex flex-wrap gap-2">
        {mine && !text.includes(mine) && (
          <button
            type="button"
            onClick={() => onText(text.trim() ? `${text.trim()}\n${mine}` : mine)}
            className={`${SHARE_BUTTON} border border-line-strong text-fg`}
          >
            {t(lang, 'society.addMine')}
          </button>
        )}
        <button type="button" onClick={onCombine} className={`${SHARE_BUTTON} btn-neon `}>
          {t(lang, 'society.combine')}
        </button>
      </div>
    </>
  );
}

/** FR-17 page: paste plan codes from several flats; get one society message (no server storage). */
export default function SocietyPack() {
  const lang = useLang();
  const [text, setText] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 text-base font-medium text-fg underline">
          <BrandLogo lang={lang} size="sm" />
          {t(lang, 'society.back')}
        </Link>
        <LanguageToggle />
      </header>
      <h1 className="text-3xl font-bold text-fg">{t(lang, 'society.heading')}</h1>
      <p className="text-base text-muted">{t(lang, 'society.intro')}</p>
      <CodesInput
        lang={lang}
        text={text}
        onText={setText}
        onCombine={() => setResult(combine(lang, text))}
      />
      {result && <Notes lang={lang} r={result} />}
      {result?.message && <Output lang={lang} message={result.message} />}
    </main>
  );
}
