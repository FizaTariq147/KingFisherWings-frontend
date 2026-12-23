import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';

const env = {};
for (const line of readFileSync('.env.e2e', 'utf8').split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eq = trimmed.indexOf('=');
  if (eq > 0) env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1500, height: 1400 } });
await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle', timeout: 60000 });
await page.getByRole('button', { name: /Admin Login/i }).click();
await page.getByRole('button', { name: 'Staff / User' }).click();
await page.locator('#kf-tenant-slug').fill(env.E2E_TENANT_SLUG || '');
await page.locator('#kf-email').fill(env.E2E_STAFF_EMAIL || '');
await page.locator('#kf-pw').fill(env.E2E_STAFF_PASSWORD || '');
const box = page.locator('input[type="checkbox"]').last();
if (await box.count()) await box.check({ force: true });
await page.getByRole('button', { name: /Sign In/i }).click();
await page.waitForTimeout(8000);

const urls = [
  'http://localhost:5173/reports/dashboard?context=invoice&family=commercial',
  'http://localhost:5173/reports/dashboard?context=invoice&family=commercial&invoice_id=aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
  'http://localhost:5173/reports/catalog?context=invoice&family=commercial',
];
const lines = [];
for (const url of urls) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(12000);
  const text = await page.locator('body').innerText();
  const header = text.match(/INVOICE FORMATS\s*\((\d+)\)/i);
  lines.push(`${url} count=${header?.[1] || 'missing'}`);
  const start = text.search(/INVOICE FORMATS\s*\(/i);
  writeFileSync(
    `reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_family-${lines.length}.txt`,
    start >= 0 ? text.slice(start, start + 6000) : text.slice(0, 1500),
  );
}
writeFileSync('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_dashboard-family-count.txt', lines.join('\n'));
console.log(lines.join('\n'));
await browser.close();
