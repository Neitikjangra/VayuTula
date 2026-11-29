// Builds every brand asset from the VayuTula logo (assets/brand/vayutula-logo.png, 1024 × 1024):
// the header wordmark, the favicon, the iPhone icon and the 192/512 px app icons.
// Needs ffmpeg on PATH. Run: node scripts/make-icons.mjs
import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';

const SOURCE = 'assets/brand/vayutula-logo.png';
/** The logo's own teal (sampled), so padding around the mark matches the artwork. */
const TEAL = '0x0E5C5C';
/** Where the mark (leaf and wind lines) and the full wordmark sit in the 1024 px source. */
const MARK = 'crop=230:230:158:395';
const WORDMARK = 'crop=720:250:150:385';

function ffmpeg(filter, out) {
  execFileSync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    SOURCE,
    '-vf',
    filter,
    out,
  ]);
  console.log(`${out}: ${statSync(out).size} bytes`);
}

/** The mark scaled to `inner` px, centred on a teal square of `size` px. */
const icon = (size, inner) =>
  `${MARK},scale=${inner}:${inner}:flags=lanczos,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:${TEAL}`;

// WebP for the header: a fraction of the PNG's size, shown with a plain <img> (no extra JS).
ffmpeg(`${WORDMARK},scale=432:-1:flags=lanczos`, 'public/logo-wordmark.webp');
// Maskable icons keep the mark inside the central 80 % safe zone.
ffmpeg(icon(512, 340), 'public/icon-512.png');
ffmpeg(icon(192, 128), 'public/icon-192.png');
ffmpeg(icon(180, 124), 'src/app/apple-icon.png');
ffmpeg(icon(48, 42), 'src/app/icon.png');
