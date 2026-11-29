// README screenshots at phone width from a running build (no mocks: real forecast and AI).
// Usage: npm run build && npx next start -p 3107, then: node scripts/screenshots.mjs
// Each PNG is kept under 200 KB (re-encoded with a palette by ffmpeg when larger).
import { execFileSync } from 'node:child_process';
import { mkdirSync, renameSync, statSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BASE = process.env.BASE_URL ?? 'http://localhost:3107';
const OUT = 'docs/screenshots';
const MAX_BYTES = 200 * 1024;

function shrink(file) {
  if (statSync(file).size <= MAX_BYTES) return;
  const tmp = `${file}.tmp.png`;
  const palette = 'split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none';
  execFileSync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    file,
    '-vf',
    palette,
    tmp,
  ]);
  renameSync(tmp, file);
}

async function shot(target, name) {
  const file = `${OUT}/${name}.png`;
  await target.screenshot({ path: file, animations: 'disabled' });
  shrink(file);
  console.log(`${file}: ${Math.round(statSync(file).size / 1024)} KB`);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });

// 1. A sample home: today's balance and the first steps.
await page.goto(BASE);
await page.getByRole('button', { name: /^Budget 1BHK, Noida/ }).click();
await page.waitForLoadState('load');
const plan = page.getByRole('list', { name: "Today's plan" });
await plan.getByRole('heading', { level: 3 }).first().waitFor({ timeout: 30_000 });
await page.waitForTimeout(9000); // let the AI wording arrive or the 8 s note settle
await plan.getByRole('button', { name: 'Mark as done' }).nth(1).click();
const meter = page.getByRole('region', { name: "Today's balance" });
const first = plan.locator(':scope > li').first();
// At scroll 0, element boxes (viewport coordinates) equal the page coordinates the clip needs.
await page.evaluate(() => window.scrollTo(0, 0));
const top = await meter.boundingBox();
const end = await first.boundingBox();
await page.screenshot({
  path: `${OUT}/plan-with-meter.png`,
  clip: { x: 0, y: top.y - 8, width: 390, height: Math.min(1400, end.y + end.height - top.y + 16) },
  fullPage: true,
});
shrink(`${OUT}/plan-with-meter.png`);
console.log(
  `${OUT}/plan-with-meter.png: ${Math.round(statSync(`${OUT}/plan-with-meter.png`).size / 1024)} KB`,
);

// 2. The why panel of the first step.
await first.getByRole('button', { name: 'Why this step?' }).click();
await shot(first, 'why-panel');

// 3. A what-if answer (a suggestion, answered by the engine).
const whatIf = page.getByRole('region', { name: 'Ask "what if"' });
await whatIf
  .getByRole('button', { name: /^What if: / })
  .first()
  .click();
await shot(whatIf, 'what-if');

// 4. Today's plan in Hindi.
await page.getByRole('button', { name: 'हिन्दी' }).click();
await page.waitForTimeout(9000);
await shot(
  page.getByRole('list', { name: 'आज की योजना' }).locator(':scope > li').first(),
  'hindi-plan',
);
await page.getByRole('button', { name: 'English' }).click();

// 5. The society pack with this flat and two neighbours.
const code = (o) => `VT1.${Buffer.from(JSON.stringify(o)).toString('base64url')}`;
await page.goto(`${BASE}/society`);
await page.getByRole('button', { name: "Add my flat's code" }).click();
const box = page.getByLabel('Plan codes, one per line');
const mine = await box.inputValue();
const n1 = code({
  v: 1,
  h: [2, 0, 0, 0],
  o: 180,
  s: ['skip-incense', 'metro-instead-of-car'],
  b: [],
});
const n2 = code({
  v: 1,
  h: [5, 2, 1, 2],
  o: 190,
  s: ['skip-incense', 'cook-with-lid', 'close-kitchen-door'],
  b: ['diy-box-fan-filter', 'seal-window-gaps'],
});
await box.fill([mine, n1, n2].join('\n'));
await page.getByRole('button', { name: 'Combine' }).click();
await shot(page.locator('main'), 'society-pack');

await browser.close();
