import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';

const env = {};
for (const line of readFileSync('.env.e2e', 'utf8').split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eq = trimmed.indexOf('=');
  if (eq > 0) env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
}

function sliceInvoice(text) {
  const start = text.search(/INVOICE FORMATS\s*\(/i);
  if (start < 0) return '';
  const rest = text.slice(start);
  const next = rest.slice(20).search(/\n[A-Z][A-Z0-9 /–-]{8,}\s*\(\d+\)/);
  return next >= 0 ? rest.slice(0, 20 + next) : rest.slice(0, 8000);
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

const pages = [
  ['dashboard', 'http://localhost:5173/reports/dashboard'],
  ['dashboard-invoice', 'http://localhost:5173/reports/dashboard?context=invoice'],
  ['catalog-invoice', 'http://localhost:5173/reports/catalog?context=invoice'],
  ['catalog-all', 'http://localhost:5173/reports/catalog?layouts=all'],
];
const out = [];
for (const [name, url] of pages) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(12000);
  const text = await page.locator('body').innerText();
  const slice = sliceInvoice(text);
  writeFileSync(`reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_slice-${name}.txt`, slice);
  const header = slice.match(/INVOICE FORMATS\s*\((\d+)\)/i);
  out.push(`${name} count=${header?.[1] || 'missing'} lines=${slice.split('\n').length}`);
}
writeFileSync('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_diff-invoice-counts.txt', out.join('\n'));
console.log(out.join('\n'));
await browser.close();
