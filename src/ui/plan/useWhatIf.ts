'use client';

import { useState } from 'react';
import type { WhatIfOption } from '@/domain';
import type { Lang } from '@/i18n';
import { postWhatIf } from './whatifClient';

/** What the what-if card shows. */
export type WhatIfAnswer =
  | { kind: 'idle' }
  | { kind: 'busy' }
  /** An engine result; text is the AI's explanation, or null for a suggestion tapped directly. */
  | { kind: 'answer'; actionId: string; text: string | null }
  | { kind: 'declined' }
  | { kind: 'failed' }
  | { kind: 'rateLimited' };

/** FR-8 state: free-text questions go to the AI; suggestions are answered by the engine alone. */
export function useWhatIf(lang: Lang, options: WhatIfOption[]) {
  const [answer, setAnswer] = useState<WhatIfAnswer>({ kind: 'idle' });
  const [symptom, setSymptom] = useState(false);

  async function ask(question: string): Promise<void> {
    const text = question.trim();
    if (!text || answer.kind === 'busy') return;
    setAnswer({ kind: 'busy' });
    const outcome = await postWhatIf({ question: text, lang, options });
    if (outcome.kind !== 'ok') return setAnswer({ kind: outcome.kind });
    setSymptom((s) => s || outcome.value.symptomNotice);
    const { actionId, answerText } = outcome.value;
    const known = actionId !== null && options.some((o) => o.actionId === actionId);
    setAnswer(known ? { kind: 'answer', actionId, text: answerText } : { kind: 'declined' });
  }

  const pick = (actionId: string) => setAnswer({ kind: 'answer', actionId, text: null });
  return { answer, symptom, ask, pick };
}
