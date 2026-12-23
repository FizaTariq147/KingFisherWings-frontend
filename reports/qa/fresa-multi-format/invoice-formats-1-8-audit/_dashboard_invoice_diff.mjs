import { chromium } from 'playwright';
import fs from 'node:fs';

function loadEnv(file) {
  const out = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

const section = fs.readFileSync('src/features/reports/constants/fresaInvoiceSection.ts', 'utf8');
const official = [...section.matchAll(/"name":\s*"([^"]+)"/g)].map((m) => m[1]);

const env = loadEnv('.env.e2e');
const base = process.env.DASHBOARD_BASE || 'http://localhost:5174';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
await page.goto(`${base}/staff/login`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.locator('#kf-tenant-slug').fill(env.E2E_TENANT_SLUG);
await page.locator('#kf-email').fill(env.E2E_STAFF_EMAIL);
await page.locator('#kf-pw').fill(env.E2E_STAFF_PASSWORD);
const terms = page.locator('input[type="checkbox"]').last();
if (await terms.count()) await terms.check();
await page.getByRole('button', { name: 'Sign In' }).click();
await page.waitForURL(/\/(dashboard|change-password|admin\/users|reports)/, { timeout: 60000 });
await page.goto(`${base}/reports/dashboard`, { waitUntil: 'networkidle', timeout: 90000 });
await page.getByText(/INVOICE FORMATS/i).first().waitFor({ timeout: 30000 });

const names = await page.evaluate(() => {
  const headers = [...document.querySelectorAll('div')].filter((el) =>
    /^INVOICE FORMATS/i.test((el.textContent || '').trim()),
  );
  const header = headers.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length)[0];
  const band = header?.parentElement;
  const items = [...(band?.querySelectorAll('li') || [])].map((li) => (li.textContent || '').replace(/\s+/g, ' ').trim());
  return { header: header?.textContent || null, count: items.length, items };
});

const listed = names.items.map((text) => text.replace(/^\d+\.\s*/, ''));
const missing = official.filter((name) => !listed.some((row) => row.includes(name)));
const extra = listed.filter((row) => !official.some((name) => row.includes(name)));
console.log(JSON.stringify({
  header: names.header,
  listed: names.count,
  official: official.length,
  missing,
  extra: extra.slice(0, 20),
  first: listed[0] || null,
  last: listed[listed.length - 1] || null,
}, null, 2));
await browser.close();
