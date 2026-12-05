import { chromium } from 'playwright';
import { readFileSync, mkdirSync, writeFileSync } from 'fs';
import { pathToFileURL } from 'url';

const OUT = 'D:/KingFisherWings-frontend/tools/tmp-hawb-draft1';
mkdirSync(OUT, { recursive: true });

const targets = [
  {
    pdf: 'D:/KingFisherWings-frontend/reports/references/files/hawb-draft-report-format-1.pdf',
    stem: 'pin',
    page: 1,
  },
  { pdf: `${OUT}/live-zoyan-bound-terms.pdf`, stem: 'live-bound', page: 1 },
  { pdf: `${OUT}/live-zoyan-bound-terms.pdf`, stem: 'live-bound', page: 10 },
  { pdf: `${OUT}/catalogue-unbound-terms.pdf`, stem: 'unbound', page: 1 },
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });

for (const t of targets) {
  const dataUrl =
    'data:application/pdf;base64,' + readFileSync(t.pdf).toString('base64');
  // Use PDF.js via Chromium's built-in viewer is flaky for file://; embed with pdf.js from CDN
  const html = `<!doctype html><html><body style="margin:0;background:#777">
<canvas id="c"></canvas>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
<script>
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const data = Uint8Array.from(atob('${Buffer.from(readFileSync(t.pdf)).toString('base64')}'), c => c.charCodeAt(0));
pdfjsLib.getDocument({data}).promise.then(async doc => {
  const p = await doc.getPage(${t.page});
  const scale = 2;
  const viewport = p.getViewport({ scale });
  const canvas = document.getElementById('c');
  canvas.width = viewport.width; canvas.height = viewport.height;
  await p.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  document.title = 'ready';
});
</script></body></html>`;
  await page.setContent(html, { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => document.title === 'ready', { timeout: 120000 });
  const shot = `${OUT}/${t.stem}-p${t.page}.png`;
  const canvas = page.locator('#c');
  await canvas.screenshot({ path: shot });
  console.log('wrote', shot);
}

await browser.close();
console.log('DONE');
