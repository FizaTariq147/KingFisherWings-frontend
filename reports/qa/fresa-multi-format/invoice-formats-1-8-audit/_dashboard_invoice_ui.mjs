import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const outDir = 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit';
mkdirSync(outDir, { recursive: true });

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
await page.waitForTimeout(8000);
await page.goto('http://localhost:5173/reports/dashboard', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(4000);

const header = page.getByText(/^Invoice Formats/i).first();
await header.waitFor({ timeout: 20000 });
await header.scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/dashboard-invoice-section.png`, fullPage: false });

const sectionText = await page.evaluate(() => {
  const headers = [...document.querySelectorAll('div')].filter((el) =>
    /^Invoice Formats/i.test((el.textContent || '').trim()) && (el.textContent || '').trim().length < 40,
  );
  const header = headers[0];
  if (!header) return '';
  const block = header.parentElement;
  return block ? block.innerText : header.innerText;
});
writeFileSync(`${outDir}/dashboard-invoice-slice.txt`, sectionText);
const lines = sectionText.split(/\n/).map((l) => l.trim()).filter(Boolean);
console.log('url', page.url());
console.log(lines.slice(0, 8).join('\n'));
console.log('...');
console.log(lines.slice(-8).join('\n'));
console.log('lineCount', lines.length);
await browser.close();
