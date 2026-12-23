import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const env = {};
for (const line of readFileSync('.env.e2e', 'utf8').split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eq = trimmed.indexOf('=');
  if (eq > 0) env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1500, height: 1100 } });
await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle', timeout: 60000 });
await page.getByRole('button', { name: /Admin Login/i }).click();
await page.getByRole('button', { name: 'Staff / User' }).click();
await page.locator('#kf-tenant-slug').fill(env.E2E_TENANT_SLUG || '');
await page.locator('#kf-email').fill(env.E2E_STAFF_EMAIL || '');
await page.locator('#kf-pw').fill(env.E2E_STAFF_PASSWORD || '');
const box = page.locator('input[type="checkbox"]').last();
if (await box.count()) await box.check({ force: true });
await page.getByRole('button', { name: /Sign In/i }).click();
await page.waitForTimeout(7000);

await page.goto('http://localhost:5173/reports/dashboard', { waitUntil: 'networkidle', timeout: 60000 });
await page.getByText('Invoice Report Format-1 Tax Invoice India', { exact: true }).first().click();
await page.waitForTimeout(4000);
console.log('format1', page.url());
const title1 = await page.locator('body').innerText();
console.log('hasFormat1', /Invoice Report Format-1 Tax Invoice India/i.test(title1));

await page.goto('http://localhost:5173/reports/catalog', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(3000);
const catalog = await page.locator('body').innerText();
const header = catalog.match(/INVOICE FORMATS\s*\((\d+)\)/i);
console.log('catalogUrl', page.url());
console.log('catalogInvoiceCount', header?.[1] || 'missing');
console.log('catalogHas116Name', catalog.includes('Proforma Invoice All Charges Report Format'));
await page.screenshot({
  path: 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/catalog-invoice-section.png',
  fullPage: false,
});
await browser.close();
