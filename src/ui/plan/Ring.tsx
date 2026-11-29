import type { AirBand } from '@/engine/dashboard';
import type { MessageKey } from '@/i18n';

/** The words for each air band. */
export const BAND_KEY: Record<AirBand, MessageKey> = {
  good: 'band.good',
  moderate: 'band.moderate',
  high: 'band.high',
  veryHigh: 'band.veryHigh',
};

/** Neon colour for each air band (decorative; every value is also written out). */
export const BAND_COLOUR: Record<AirBand, string> = {
  good: 'var(--color-lime)',
  moderate: 'var(--color-blue-soft)',
  high: 'var(--color-orange)',
  veryHigh: 'var(--color-pink)',
};

interface Props {
  /** 0–1 share of the ring to fill. */
  fraction: number;
  colour: string;
  size?: number;
  children?: React.ReactNode;
}

/** A glowing ring gauge with its value in the middle. The ring itself is decorative. */
export function Ring({ fraction, colour, size = 96, children }: Props) {
  const r = 40;
  const circumference = 2 * Math.PI * r;
  const filled = Math.max(0, Math.min(1, fraction)) * circumference;
  return (
    <div
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
    >
      <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-panel-3)" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={colour}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          style={{ filter: `drop-shadow(0 0 6px ${colour})` }}
        />
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
}
