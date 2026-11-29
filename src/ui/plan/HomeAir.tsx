'use client';

import { useMemo } from 'react';
import { appConfig, healthStatements, healthValues, type HealthStatement } from '@/config';
import { numberValue, type Forecast, type Profile } from '@/domain';
import {
  nightlyBedroomLevels,
  purifierChecks,
  type BedroomNight,
  type PurifierCheck,
} from '@/engine/homeAir';
import { buildTimeline } from '@/engine/timeline';
import { format, t, type Lang } from '@/i18n';
import { formatNumber } from '../format';

const WHO_24H = numberValue(healthValues.who24hPm25);
const TARGET_ACH = numberValue(appConfig.factors.purifierCheck.targetAch);

/** A health-library statement, word for word, with its number filled in (never written here). */
function statement(lang: Lang, id: string): string | null {
  const s: HealthStatement | undefined = healthStatements.find((x) => x.id === id);
  if (!s) return null;
  const text = lang === 'hi' ? s.hi : s.en;
  return s.valueKey ? text.replace('{value}', formatNumber(WHO_24H, lang)) : text;
}

function checkLines(lang: Lang, c: PurifierCheck): string[] {
  const vars = {
    room: c.roomName,
    volume: formatNumber(c.volumeM3, lang),
    ach: formatNumber(c.ach ?? 0, lang),
    needed: formatNumber(c.neededCadr, lang),
    target: formatNumber(TARGET_ACH, lang),
  };
  if (c.verdict === 'none') return [format(lang, 'purifierCheck.none', vars)];
  return [
    format(lang, 'purifierCheck.has', vars),
    ...(c.cadrAssumed ? [t(lang, 'purifierCheck.assumed')] : []),
    format(lang, `purifierCheck.${c.verdict}`, vars),
  ];
}

/** FR-18: "Is your purifier enough?" per room, from room size and CADR only (brand-neutral). */
function PurifierChecks({ lang, profile }: { lang: Lang; profile: Profile }) {
  const checks = useMemo(() => purifierChecks(profile, appConfig), [profile]);
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-base font-semibold text-ink">{t(lang, 'purifierCheck.heading')}</h4>
      <ul className="flex flex-col gap-2 text-base text-ink">
        {checks.map((c) => (
          <li key={c.roomId}>{checkLines(lang, c).join(' ')}</li>
        ))}
      </ul>
      <p className="text-sm text-neutral-700">{t(lang, 'purifierCheck.note')}</p>
    </div>
  );
}

/** Each bedroom's estimate, and with its purifier on where there is one. */
function NightList({ lang, nights }: { lang: Lang; nights: BedroomNight[] }) {
  return (
    <ul className="flex flex-col gap-2 text-base text-ink">
      {nights.map((n) => (
        <li key={n.roomId} className="flex flex-col gap-1">
          <span className="font-medium">
            {format(lang, 'homeAir.night', {
              room: n.roomName,
              pm25: formatNumber(n.pm25, lang),
              times: formatNumber(n.timesGuideline, lang),
            })}
          </span>
          {n.withPurifier !== null && (
            <span>
              {format(lang, 'homeAir.withPurifier', { pm25: formatNumber(n.withPurifier, lang) })}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

interface Props {
  lang: Lang;
  profile: Profile;
  forecast: Forecast;
  nowIso: string;
}

/** FR-15: tonight's estimated bedroom levels against the WHO guideline, with cited facts only. */
export default function HomeAir({ lang, profile, forecast, nowIso }: Props) {
  const nights = useMemo(
    () => nightlyBedroomLevels(profile, buildTimeline(forecast, nowIso), appConfig, WHO_24H),
    [profile, forecast, nowIso],
  );
  const vulnerable = profile.members.some((m) => m.sensitive || m.ageGroup !== 'adult');
  const facts = ['guideline-24h', ...(vulnerable ? ['vulnerable-groups'] : [])];
  return (
    <section
      aria-labelledby="home-air-heading"
      className="flex flex-col gap-3 rounded-xl border border-neutral-300 bg-white p-4"
    >
      <h3 id="home-air-heading" className="text-lg font-semibold text-ink">
        {t(lang, 'homeAir.heading')}
      </h3>
      {nights.length === 0 && (
        <p className="text-base text-neutral-800">{t(lang, 'homeAir.none')}</p>
      )}
      <NightList lang={lang} nights={nights} />
      {facts.map((id) => (
        <p key={id} className="text-base text-neutral-800">
          {statement(lang, id)}
        </p>
      ))}
      <p className="text-sm text-neutral-700">{t(lang, 'homeAir.note')}</p>
      <PurifierChecks lang={lang} profile={profile} />
    </section>
  );
}
