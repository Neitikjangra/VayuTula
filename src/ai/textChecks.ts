import { directionErrors, type SignedNumber } from './direction';
import { containsHealthAdvice } from './health';
import { unexpectedNumbers } from './numbers';

export const DEVANAGARI = /[ऀ-ॿ]/;
/** English words that must not appear in a Hindi answer (found live: "5204 µg·h/m³ less over 24"). */
const ENGLISH_IN_HINDI = /\b(less|more|saves?|costs?|over|month|for|and|the|with|per)\b/i;
/**
 * A letter from another script (found live: Arabic "س" inside the Hindi "साँس"). Common letters
 * such as the micro sign in "µg" and Greek "μ" are allowed.
 */
export const OTHER_SCRIPT =
  /[^\P{L}\p{Script=Latin}\p{Script=Devanagari}\p{Script=Common}\p{Script=Greek}]/u;
/** HTML or a link anywhere in AI text or a user question. */
export const MARKUP_OR_LINK = /[<>]|https?:|www\./i;

/**
 * An hour followed by a colon but no minutes ("19: से 20:", found live). The minutes of a
 * correct time may be followed by punctuation ("21:00–07:00: …"), so a number after a colon
 * never counts.
 */
const BROKEN_TIME = /(?<![:\d])\d{1,2}:(?!\d{2})/;

export interface TextRules {
  maxChars: number;
  lang: 'en' | 'hi';
  /** Every number in the text must be one of these engine values (as displayed). */
  allowedNumbers: number[];
  /** The same engine values with their sign, for the direction check. */
  signed: SignedNumber[];
}

/** A fixed check: when it fails, the text is rejected with this message. */
interface Check {
  fails: (t: string, rules: TextRules) => boolean;
  message: (rules: TextRules) => string;
}

const CHECKS: Check[] = [
  {
    fails: (t, r) => t.length > r.maxChars,
    message: (r) => `is longer than ${r.maxChars} characters`,
  },
  {
    fails: (t) => containsHealthAdvice(t),
    message: () => 'must not contain medical advice, medicines or doses',
  },
  { fails: (t) => MARKUP_OR_LINK.test(t), message: () => 'must not contain HTML or links' },
  {
    fails: (t) => BROKEN_TIME.test(t),
    message: () => 'must write times as HH:00, e.g. 22:00–07:00',
  },
  {
    fails: (t) => OTHER_SCRIPT.test(t),
    message: () => 'must use only Latin or Devanagari letters',
  },
  {
    fails: (t, r) => DEVANAGARI.test(t) !== (r.lang === 'hi'),
    message: (r) => `must be written in ${r.lang === 'hi' ? 'Hindi (Devanagari)' : 'English'}`,
  },
  {
    fails: (t, r) => r.lang === 'hi' && ENGLISH_IN_HINDI.test(t),
    message: () => 'must be written in Hindi words, not English ones',
  },
];

/**
 * Checks shared by every AI text shown to users (PRD 6 guardrails): length, health advice,
 * markup and links, time format, script and language, and the number check.
 */
export function textErrors(at: string, text: string, rules: TextRules): string[] {
  const t = text.trim();
  if (!t) return [`${at} is empty`];
  const errors = CHECKS.filter((c) => c.fails(t, rules)).map((c) => `${at} ${c.message(rules)}`);
  const extra = unexpectedNumbers(t, rules.allowedNumbers);
  if (extra.length > 0)
    errors.push(`${at} uses numbers not computed for this action: ${extra.join(', ')}`);
  errors.push(...directionErrors(at, t, rules.signed));
  return errors;
}
