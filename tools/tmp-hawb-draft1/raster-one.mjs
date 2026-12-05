import { chromium } from 'playwright';
import { readFileSync } from 'fs';

const OUT = 'D:/KingFisherWings-frontend/tools/tmp-hawb-draft1';
const targets = [
  { pdf: `${OUT}/live-bound-p1-only.pdf`, stem: 'live-bound-p1' },
  { pdf: `${OUT}/unbound-p1-only.pdf`, stem: 'unbound-p1' },
  { pdf: `${OUT}/live-bound-tc-only.pdf`, stem: 'live-bound-tc' },
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 900, height: 1300 } });

for (const t of targets) {
  const b64 = readFileSync(t.pdf).toString('base64');
  const html = `<!doctype html><html><body style="margin:0;background:#555">
<canvas id="c"></canvas>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
<script>
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const raw = atob('${b64}');
const data = new Uint8Array(raw.length);
for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
pdfjsLib.getDocument({data}).promise.then(async doc => {
  const p = await doc.getPage(1);
  const viewport = p.getViewport({ scale: 2 });
  const canvas = document.getElementById('c');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await p.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  document.title = 'ready';
}).catch(e => { document.title = 'err:' + e.message; });
</script></body></html>`;
  await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(
    () => document.title === 'ready' || document.title.startsWith('err:'),
    { timeout: 90000 },
  );
  const title = await page.title();
  if (title.startsWith('err:')) throw new Error(title);
  await page.locator('#c').screenshot({ path: `${OUT}/${t.stem}.png` });
  console.log('wrote', `${OUT}/${t.stem}.png`);
}

await browser.close();
console.log('DONE');
