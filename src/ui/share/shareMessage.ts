import type { DayOutlook } from '@/engine/outlook';
import { format, t, type Lang } from '@/i18n';
import { formatDay, formatNumber, hourLabel } from '../format';
import type { SelectedPlace } from '../selectedPlace';

/** FR-10: the message must stay under 1,000 characters. */
export const MAX_SHARE_CHARS = 1000;
const MAX_PLACE_CHARS = 60;

/** A searched city by name; a browser location is never named (it could reveal a home). */
function placeText(lang: Lang, place: SelectedPlace | null): string {
  if (!place || place.kind !== 'search') return t(lang, 'share.ourArea');
  return place.name.slice(0, MAX_PLACE_CHARS);
}

/**
 * FR-10: a WhatsApp-ready message with tomorrow's outlook and 3 collective actions. Every number
 * comes from the engine's outlook; nothing about the household is included.
 */
export function shareMessage(
  lang: Lang,
  outlook: DayOutlook,
  place: SelectedPlace | null,
  guideline: number,
  url: string,
): string {
  const text = format(lang, 'share.message', {
    place: placeText(lang, place),
    date: formatDay(outlook.date, lang),
    mean: formatNumber(outlook.mean, lang),
    times: formatNumber(outlook.timesGuideline, lang),
    who: formatNumber(guideline, lang),
    peak: formatNumber(outlook.peak, lang),
    worstFrom: hourLabel(outlook.worst.fromHour),
    worstTo: hourLabel(outlook.worst.toHour),
    cleanFrom: hourLabel(outlook.cleanest.fromHour),
    cleanTo: hourLabel(outlook.cleanest.toHour),
    a1: t(lang, 'share.action1'),
    a2: t(lang, 'share.action2'),
    a3: t(lang, 'share.action3'),
    url,
  });
  return text.slice(0, MAX_SHARE_CHARS - 1);
}

/** wa.me share link: opens WhatsApp (app or web) with the text ready to send to any chat. */
export function whatsappLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
