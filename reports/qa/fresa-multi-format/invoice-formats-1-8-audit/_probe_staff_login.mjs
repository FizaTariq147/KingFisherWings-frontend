import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://localhost:5174/staff/login', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(2000);
console.log(page.url());
console.log((await page.locator('body').innerText()).slice(0, 800));
await page.screenshot({ path: 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/staff-login.png' });
await browser.close();
