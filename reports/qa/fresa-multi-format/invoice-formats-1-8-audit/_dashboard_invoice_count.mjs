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

const env = loadEnv('.env.e2e');
const base = process.env.DASHBOARD_BASE || 'http://127.0.0.1:5173';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
await page.goto(`${base}/staff/login`, { waitUntil: 'domcontentloaded', timeout: 60000 });
const staff = page.getByRole('button', { name: 'Staff / User' });
if (await staff.count()) await staff.click();
await page.locator('#kf-tenant-slug').fill(env.E2E_TENANT_SLUG);
await page.locator('#kf-email').fill(env.E2E_STAFF_EMAIL);
await page.locator('#kf-pw').fill(env.E2E_STAFF_PASSWORD);
const terms = page.locator('input[type="checkbox"]').last();
if (await terms.count()) await terms.check();
await page.getByRole('button', { name: 'Sign In' }).click();
await page.waitForURL(/\/(dashboard|change-password|admin\/users|reports)/, { timeout: 60000 });
await page.goto(`${base}/reports/dashboard`, { waitUntil: 'networkidle', timeout: 90000 });
await page.waitForTimeout(2500);
const heading = page.getByText(/Invoice Formats/i).first();
await heading.waitFor({ timeout: 30000 });
const text = await page.locator('body').innerText();
const match = text.match(/INVOICE FORMATS\s*\((\d+)\)/i);
const names = [];
const rows = page.locator('text=Invoice Report Format-1 Tax Invoice India');
console.log(JSON.stringify({
  url: page.url(),
  heading: match ? match[0] : null,
  count: match ? Number(match[1]) : null,
  hasFirst: text.includes('Invoice Report Format-1 Tax Invoice India'),
  hasLast: text.includes('Proforma Invoice All Charges Report Format'),
  hasVietnam: text.includes('Vietnam Invoice'),
  hasOutstanding: text.includes('Outstanding Letter Format-5') || text.includes('Outstanding Letter'),
}, null, 2));
await page.screenshot({
  path: 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/dashboard-invoice-section-now.png',
  fullPage: false,
});
await browser.close();
void rows;
void names;
