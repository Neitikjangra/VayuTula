import { t, type Lang } from '@/i18n';

interface Props {
  lang: Lang;
  size?: 'sm' | 'md';
  /** True inside a heading that already says "VayuTula" as text, so it is read only once. */
  decorative?: boolean;
}

/** The VayuTula logo (from assets/brand via scripts/make-icons.mjs). */
export function BrandLogo({ lang, size = 'md', decorative = false }: Props) {
  return (
    // A fixed 432 × 150 WebP needs no image optimiser; next/image would add JS to every page.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-wordmark.webp"
      alt={decorative ? '' : t(lang, 'app.name')}
      width={432}
      height={150}
      className={`${size === 'sm' ? 'h-9' : 'h-12'} w-auto rounded-xl`}
    />
  );
}
