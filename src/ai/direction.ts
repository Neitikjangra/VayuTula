import type { PlanNumbers } from '@/domain';

/**
 * Direction check (found live: the model wrote "16 g less PM2.5" for 16 g more). The number
 * check compares values only, so every number shown is also checked for the right direction.
 */
export interface SignedNumber {
  value: number;
  /** True when the number is an improvement (less breathed in or emitted, ₹ saved). */
  better: boolean;
}

const LESS =
  /\b(less|lower|fewer|saves?|saving|cuts?|reduces?|reduction)\b|कम|बचत|बचाता|बचाती|बचाएँ/i;
const MORE = /\b(more|higher|extra|costs?|adds?|increases?)\b|ज़्यादा|ज्यादा|अधिक|ख़र्च|खर्च|लागत|बढ़/i;
const WINDOW_CHARS = 30;
const DEVANAGARI_DIGITS = '०१२३४५६७८९';

const normalise = (text: string) =>
  text.replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d))).replace(/(\d),(?=\d)/g, '$1');

const BEFORE_CHARS = 12;

/** Which direction word comes first in `part` (or last, when reading backwards). */
function firstDirection(part: string, last = false): 'better' | 'worse' | null {
  const find = (re: RegExp) => {
    const hits = [...part.matchAll(new RegExp(re.source, 'gi'))].map((m) => m.index ?? 0);
    if (hits.length === 0) return -1;
    return last ? Math.max(...hits) : Math.min(...hits);
  };
  const less = find(LESS);
  const more = find(MORE);
  if (less < 0 && more < 0) return null;
  if (more < 0) return 'better';
  if (less < 0) return 'worse';
  return (last ? less > more : less < more) ? 'better' : 'worse';
}

/**
 * The direction word right after a number ("16 g more"), or else right before it ("saves ₹60").
 */
function directionAround(text: string, start: number, end: number): 'better' | 'worse' | null {
  return (
    firstDirection(text.slice(end, end + WINDOW_CHARS)) ??
    firstDirection(text.slice(Math.max(0, start - BEFORE_CHARS), start), true)
  );
}

/** Each place the number is written (not as part of a longer number). */
function occurrences(s: string, value: number): RegExpExecArray[] {
  const pattern = new RegExp(`(?<![\\d.])${String(value).replace('.', '\\.')}(?![\\d])`, 'g');
  return [...s.matchAll(pattern)];
}

/** Errors for one number written with the wrong direction word. */
function wrongDirections(at: string, s: string, n: SignedNumber): string[] {
  const truth = n.better ? 'better' : 'worse';
  const fix = n.better ? 'less, not more' : 'more, not less';
  return occurrences(s, n.value).flatMap((m) => {
    const said = directionAround(s, m.index, m.index + m[0].length);
    return said && said !== truth
      ? [`${at} says ${n.value} is ${said}, but it is ${truth}: write ${fix}`]
      : [];
  });
}

/** Errors for numbers paired with the wrong direction word ("less" for a worse number). */
export function directionErrors(at: string, text: string, numbers: SignedNumber[]): string[] {
  const s = normalise(text);
  // A value that is both better and worse (two equal amounts) cannot be checked, nor can 0.
  const checkable = numbers.filter(
    (n) => n.value !== 0 && !numbers.some((m) => m.value === n.value && m.better !== n.better),
  );
  return [...new Set(checkable.flatMap((n) => wrongDirections(at, s, n)))];
}

/** The signed numbers of an action, as the direction check needs them (purchase is a cost). */
export function signedNumbers(n: PlanNumbers, oneOffRupees = 0): SignedNumber[] {
  return [
    { value: Math.abs(n.inhaledTotal), better: n.inhaledTotal > 0 },
    { value: Math.abs(n.pmG), better: n.pmG > 0 },
    { value: Math.abs(n.co2Kg), better: n.co2Kg > 0 },
    { value: Math.abs(n.rupees), better: n.rupees > 0 },
    ...(oneOffRupees > 0 ? [{ value: oneOffRupees, better: false }] : []),
  ];
}

/** Direction words in each language; the Hindi ones keep Hindi answers in Hindi. */
const WORDS = {
  en: {
    less: 'less',
    more: 'more',
    same: 'no change',
    saves: (v: number) => `saves ₹${v}`,
    costs: (v: number) => `costs ₹${v} more`,
  },
  hi: {
    less: 'कम',
    more: 'ज़्यादा',
    same: 'कोई बदलाव नहीं',
    saves: (v: number) => `₹${v} की बचत`,
    costs: (v: number) => `₹${v} ज़्यादा ख़र्च`,
  },
};

function rupeeFact(w: (typeof WORDS)['en'], rupees: number): string {
  if (rupees === 0) return w.same;
  return rupees > 0 ? w.saves(rupees) : w.costs(Math.abs(rupees));
}

/** The numbers with their direction spelt out, so the model never has to read a minus sign. */
export function signedFacts(n: PlanNumbers, lang: 'en' | 'hi' = 'en'): Record<string, string> {
  const w = WORDS[lang];
  const amount = (value: number, unit: string) =>
    value === 0 ? w.same : `${Math.abs(value)}${unit} ${value > 0 ? w.less : w.more}`;
  return {
    breatheInNext24h: amount(n.inhaledTotal, ' µg·h/m³'),
    pm25EmittedPerMonth: amount(n.pmG, ' g'),
    co2EmittedPerMonth: amount(n.co2Kg, ' kg'),
    rupeesPerMonth: rupeeFact(w, n.rupees),
  };
}
