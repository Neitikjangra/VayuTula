'use client';

import { useState } from 'react';
import { t, type Lang, type MessageKey } from '@/i18n';

export const SHARE_BUTTON =
  'min-h-11 rounded-lg px-4 py-2 text-base font-medium focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sky-800';

type Copy = 'idle' | 'copied' | 'failed';

/** Copies `text`, then says whether it worked (announced politely). */
export function CopyButton({
  lang,
  text,
  label = 'share.copy',
}: {
  lang: Lang;
  text: string;
  label?: MessageKey;
}) {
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
        className={`${SHARE_BUTTON} border border-sky-900 text-sky-900`}
      >
        {t(lang, label)}
      </button>
      <p role="status" className="w-full text-sm text-slate-800">
        {state === 'idle' ? '' : t(lang, state === 'copied' ? 'share.copied' : 'share.copyFailed')}
      </p>
    </>
  );
}
