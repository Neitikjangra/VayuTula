import type { SocietySummary } from '@/engine/society';
import { format, t, type Lang } from '@/i18n';
import { formatNumber } from '../format';
import { actionTitle } from '../plan/ActionCard';

/** The society message must fit one WhatsApp message comfortably. */
export const MAX_SOCIETY_CHARS = 1000;
const MAX_LINES = 5;

function steps(lang: Lang, s: SocietySummary, n: number): string[] {
  return s.collective.slice(0, n).map((c, i) =>
    format(lang, c.flats === 1 ? 'society.stepLineOne' : 'society.stepLine', {
      n: i + 1,
      title: actionTitle(lang, c.actionId),
      flats: formatNumber(c.flats, lang),
    }),
  );
}

function orders(lang: Lang, s: SocietySummary, n: number): string[] {
  return s.groupOrder.slice(0, n).map((g) =>
    format(lang, g.flats === 1 ? 'society.orderLineOne' : 'society.orderLine', {
      title: actionTitle(lang, g.actionId),
      price: formatNumber(g.perFlatRupees, lang),
      flats: formatNumber(g.flats, lang),
      total: formatNumber(g.totalRupees, lang),
    }),
  );
}

function build(lang: Lang, s: SocietySummary, url: string, n: number): string {
  const head = format(lang, s.flats === 1 ? 'society.messageHeadOne' : 'society.messageHead', {
    flats: formatNumber(s.flats, lang),
    people: formatNumber(s.people, lang),
    children: formatNumber(s.children, lang),
    elders: formatNumber(s.elders, lang),
    outdoor: formatNumber(s.outdoorMean, lang),
  });
  const order = orders(lang, s, n);
  return [
    head,
    '',
    t(lang, 'society.messageSteps'),
    ...steps(lang, s, n),
    ...(order.length > 0 ? ['', t(lang, 'society.messageOrder'), ...order] : []),
    '',
    format(lang, 'society.messageFoot', { url }),
  ].join('\n');
}

/**
 * FR-17: one WhatsApp-ready message for the society. Lists shrink until it fits; numbers are
 * the engine's merged counts and config prices only. No flat is named.
 */
export function societyMessage(lang: Lang, s: SocietySummary, url: string): string {
  for (let n = MAX_LINES; n > 0; n--) {
    const text = build(lang, s, url, n);
    if (text.length < MAX_SOCIETY_CHARS) return text;
  }
  return build(lang, s, url, 1).slice(0, MAX_SOCIETY_CHARS - 1);
}
