import { MAX_PLAN_CODE_CHARS, PLAN_CODE_PREFIX } from '@/domain';

const KEY = 'vayutula.flatCode';

/** Remembers this flat's latest plan code, so the society pack can add it in one tap. */
export function saveFlatCode(code: string): void {
  try {
    window.localStorage.setItem(KEY, code);
  } catch {
    // Storage blocked: the code can still be copied by hand.
  }
}

/** This flat's last plan code, or null. */
export function loadFlatCode(): string | null {
  try {
    const code = window.localStorage.getItem(KEY);
    return code && code.startsWith(PLAN_CODE_PREFIX) && code.length <= MAX_PLAN_CODE_CHARS
      ? code
      : null;
  } catch {
    return null;
  }
}
