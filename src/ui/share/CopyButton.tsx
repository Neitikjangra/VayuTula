'use client';

import { useState } from 'react';
import { t, type Lang, type MessageKey } from '@/i18n';
import { BUTTON as SHARE_BUTTON } from '../styles';

export { SHARE_BUTTON };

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
        className={`${SHARE_BUTTON} border border-line-strong text-fg`}
      >
        {t(lang, label)}
      </button>
      <p role="status" className="w-full text-sm text-muted">
        {state === 'idle' ? '' : t(lang, state === 'copied' ? 'share.copied' : 'share.copyFailed')}
      </p>
    </>
  );
}
