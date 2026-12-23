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
await page.waitForTimeout(4000);
const text = await page.locator('body').innerText();
const idx = text.search(/Invoice Formats/i);
console.log('IDX', idx);
console.log(JSON.stringify(text.slice(Math.max(0, idx - 40), idx + 180)));
const matches = [...text.matchAll(/Invoice Formats.{0,12}/gi)].map((m) => m[0]);
console.log('MATCHES', JSON.stringify(matches));
await browser.close();
