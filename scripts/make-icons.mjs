// Builds every brand asset from the VayuTula logo (assets/brand/vayutula-logo.png, 1024 × 1024):
// the header wordmark, the favicon, the iPhone icon and the 192/512 px app icons.
// The source is cream on teal; this recolours it for the dark dashboard: off-white lines and
// wordmark, a lime leaf, and a transparent (wordmark) or near-black (icons) background.
// Needs ffmpeg on PATH. Run: node scripts/make-icons.mjs
import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';

const SOURCE = 'assets/brand/vayutula-logo.png';
/** The dashboard background (--color-bg). */
const BG = '0x090B0A';
/** Where the mark (leaf and wind lines) and the full wordmark sit in the 1024 px source. */
const MARK = 'crop=230:230:158:395';
const WORDMARK = 'crop=720:250:150:385';

// Leaf pixels are green (g well above b); line and text pixels are bright; the teal is neither.
const LEAF = 'clip((g(X,Y)-b(X,Y)-22)/25,0,1)';
const LINE = 'clip((r(X,Y)-40)/170,0,1)';
/** Off-white #F3F5F1 for lines, lime #D8FD53 for the leaf; alpha from how line- or leaf-like. */
const channel = (white, lime) => `'${white}*(1-${LEAF})+${lime}*${LEAF}'`;
const RECOLOUR =
  `format=rgba,geq=r=${channel(243, 216)}:g=${channel(245, 253)}:b=${channel(241, 83)}` +
  `:a='255*max(${LINE},${LEAF})'`;

function ffmpeg(args, out) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args, out]);
  console.log(`${out}: ${statSync(out).size} bytes`);
}

/** The mark scaled to `inner` px, centred on a near-black square of `size` px. */
function icon(size, inner, out) {
  const graph =
    `color=c=${BG}:s=${size}x${size}:d=1[bg];` +
    `[0]${MARK},${RECOLOUR},scale=${inner}:${inner}:flags=lanczos[m];` +
    `[bg][m]overlay=(W-w)/2:(H-h)/2,format=rgb24`;
  ffmpeg(['-i', SOURCE, '-filter_complex', graph, '-frames:v', '1'], out);
}

// WebP (with alpha) for the header: a fraction of the PNG's size, shown with a plain <img>.
ffmpeg(
  ['-i', SOURCE, '-vf', `${WORDMARK},${RECOLOUR},scale=432:-1:flags=lanczos`, '-frames:v', '1'],
  'public/logo-wordmark.webp',
);
// Maskable icons keep the mark inside the central 80 % safe zone.
icon(512, 340, 'public/icon-512.png');
icon(192, 128, 'public/icon-192.png');
icon(180, 124, 'src/app/apple-icon.png');
icon(48, 42, 'src/app/icon.png');
