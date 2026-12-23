import { chromium } from 'playwright';

const bases = ['http://localhost:5174', 'http://localhost:5173'];
const browser = await chromium.launch({ headless: true });
for (const base of bases) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    const res = await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1500);
    const text = (await page.locator('body').innerText()).slice(0, 400);
    console.log(JSON.stringify({ base, status: res?.status(), url: page.url(), text }, null, 2));
    await page.screenshot({
      path: `reports/qa/fresa-multi-format/invoice-formats-1-8-audit/login-${base.slice(-4)}.png`,
    });
  } catch (error) {
    console.log(JSON.stringify({ base, error: String(error) }));
  }
  await page.close();
}
await browser.close();
