'use client';

import Link from 'next/link';
import { t, type MessageKey } from '@/i18n';
import { BrandLogo } from './BrandLogo';
import { LanguageToggle } from './LanguageToggle';
import { useLang } from './useLang';
import { BUTTON } from './styles';

interface Props {
  heading: MessageKey;
  body: MessageKey;
  /** Shown as a "Try again" button when given (error page). */
  onRetry?: () => void;
}

/** A friendly full page for "not found" and "something went wrong", in the chosen language. */
export function StatusPage({ heading, body, onRetry }: Props) {
  const lang = useLang();
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <BrandLogo lang={lang} size="sm" />
        <LanguageToggle />
      </header>
      <h1 className="text-3xl font-bold text-fg">{t(lang, heading)}</h1>
      <p className="text-lg text-muted">{t(lang, body)}</p>
      <div className="flex flex-wrap gap-3">
        {onRetry && (
          <button type="button" onClick={onRetry} className={`${BUTTON} btn-neon `}>
            {t(lang, 'status.retry')}
          </button>
        )}
        <Link
          href="/"
          className={`${BUTTON} ${onRetry ? 'border border-line-strong text-fg' : 'btn-neon '}`}
        >
          {t(lang, 'nav.back')}
        </Link>
      </div>
    </main>
  );
}
