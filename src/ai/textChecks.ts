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

/**
 * Checks shared by every AI text shown to users (PRD 6 guardrails): length, health advice,
 * markup and links, time format, script and language, and the number check.
 */
export function textErrors(at: string, text: string, rules: TextRules): string[] {
  const t = text.trim();
  if (!t) return [`${at} is empty`];
  const errors: string[] = [];
  if (t.length > rules.maxChars) errors.push(`${at} is longer than ${rules.maxChars} characters`);
  if (containsHealthAdvice(t))
    errors.push(`${at} must not contain medical advice, medicines or doses`);
  if (/[<>]|https?:|www\./i.test(t)) errors.push(`${at} must not contain HTML or links`);
  if (BROKEN_TIME.test(t)) errors.push(`${at} must write times as HH:00, e.g. 22:00–07:00`);
  if (OTHER_SCRIPT.test(t)) errors.push(`${at} must use only Latin or Devanagari letters`);
  if (DEVANAGARI.test(t) !== (rules.lang === 'hi'))
    errors.push(
      `${at} must be written in ${rules.lang === 'hi' ? 'Hindi (Devanagari)' : 'English'}`,
    );
  if (rules.lang === 'hi' && ENGLISH_IN_HINDI.test(t))
    errors.push(`${at} must be written in Hindi words, not English ones`);
  const extra = unexpectedNumbers(t, rules.allowedNumbers);
  if (extra.length > 0)
    errors.push(`${at} uses numbers not computed for this action: ${extra.join(', ')}`);
  errors.push(...directionErrors(at, t, rules.signed));
  return errors;
}
