import { expect, test } from '@playwright/test';
import { mockApi } from './helpers';

test('setup with the form, then today’s plan and its why panel (R4)', async ({ page }) => {
  await mockApi(page);
  await page.goto('/setup');
  await page.getByLabel('City or area').fill('Noida');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('button', { name: 'Noida, Uttar Pradesh, India' }).click();
  await expect(page.getByText('Using Noida.')).toBeVisible();
  await page.getByRole('button', { name: 'Use the form instead' }).click();

  await page.getByRole('button', { name: 'Add person' }).click();
  await page.getByLabel('Name or nickname').nth(1).fill('Kid');
  await page.getByLabel('Age group').nth(1).selectOption('child');
  await page.getByLabel('Air purifier').first().selectOption('philips-ac1215');
  await page.getByLabel('Incense sticks a day').fill('2');
  await page.getByLabel('Budget for air improvements').selectOption('2000');
  await page.getByRole('button', { name: 'Save and see actions' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: "Today's plan" })).toBeVisible();
  const plan = page.getByRole('list', { name: "Today's plan" });
  const items = plan.getByRole('heading', { level: 3 });
  await expect(items.first()).toBeVisible();
  expect(await items.count()).toBeGreaterThanOrEqual(3);
  expect(await items.count()).toBeLessThanOrEqual(5);
  await expect(plan.getByText(/^When: /).first()).toBeVisible();
  await expect(plan.getByText('Breathe in').first()).toBeVisible();
  await expect(plan.getByText('Provisional').first()).toBeVisible();

  await plan.getByRole('button', { name: 'Why this step?' }).first().click();
  await expect(plan.getByText('What we used')).toBeVisible();
  await expect(plan.getByText('Values used')).toBeVisible();
  await expect(plan.getByTitle('factors.deposition').first()).toContainText(
    'Particles settling indoors (per hour)',
  );

  const meter = page.getByRole('region', { name: "Today's balance" });
  await expect(meter.getByText(/^0 of \d steps done today$/)).toBeVisible();
  await plan.getByRole('button', { name: 'Mark as done' }).first().click();
  await expect(meter.getByText(/^1 of \d steps done today$/)).toBeVisible();
  await page.reload();
  await expect(meter.getByText(/^1 of \d steps done today$/)).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^Add a daily reminder to my calendar/ }),
  ).toBeVisible();

  // R5: your home's air (FR-15), purifier check (FR-18) and the WhatsApp share (FR-10).
  const homeAir = page.getByRole('region', { name: "Your home's air tonight" });
  await expect(homeAir.getByText(/^.+: about \d+ µg\/m³ while people sleep/).first()).toBeVisible();
  await expect(homeAir.getByText('Is your purifier enough?')).toBeVisible();
  const share = page.getByRole('region', { name: "Share tomorrow's outlook" });
  await expect(share.getByRole('textbox')).toHaveValue(/^Air outlook for Noida/);
  const href = await share.getByRole('link', { name: 'Share on WhatsApp' }).getAttribute('href');
  expect(href).toMatch(/^https:\/\/wa\.me\/\?text=Air%20outlook%20for%20Noida/);
  expect(decodeURIComponent(href!.split('text=')[1]!).length).toBeLessThan(1000);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
