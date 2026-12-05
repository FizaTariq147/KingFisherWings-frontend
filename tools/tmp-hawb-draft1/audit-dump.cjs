const { readFileSync, writeFileSync, mkdirSync, existsSync } = require('fs');
const { createCanvas } = require('@napi-rs/canvas');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');
const { PDFDocument } = require('pdf-lib');

const OUT = 'D:/KingFisherWings-frontend/tools/tmp-hawb-draft1';
const PIN = 'D:/KingFisherWings-frontend/reports/references/files/hawb-draft-report-format-1.pdf';
const LIVE = `${OUT}/live-zoyan-bound-terms.pdf`;
const UNBOUND = `${OUT}/catalogue-unbound-terms.pdf`;

async function pageInfo(path, label) {
  const buf = readFileSync(path);
  const pdf = await PDFDocument.load(buf);
  console.log(`\n=== ${label} ===`);
  console.log('pages', pdf.getPageCount(), 'size0', pdf.getPage(0).getSize());

  const doc = await getDocument({ data: new Uint8Array(buf) }).promise;
  for (let n = 1; n <= Math.min(doc.numPages, 3); n++) {
    const page = await doc.getPage(n);
    const c = await page.getTextContent();
    const items = c.items
      .filter((i) => i.str && i.str.trim())
      .map((i) => ({
        str: i.str,
        x: +i.transform[4].toFixed(1),
        y: +i.transform[5].toFixed(1),
        w: +(i.width || 0).toFixed(1),
        h: +(i.height || i.transform[0] || 0).toFixed(1),
      }));
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    console.log(`--- ${label} page ${n} text items: ${items.length} ---`);
    // dump interesting bands
    const interesting = items.filter(
      (i) =>
        i.y > 720 ||
        i.y < 80 ||
        /Zoyan|HAWB|MAWB|HOUSE|FRESA|Catalogue|EMIRATES|AS ARRANGED|PP|EK|N\.V\.D|Terms|CONDITION|LIMITATION|JBJOB|176-|Hassan|Hafsa|AUCKLAND|ABU DHABI|properly|Restricted|AGENT|PHONE|JOB NO|Dimensions|Notify|CTN|STC|K\b|0\.00|FREIGHT/i.test(
          i.str,
        ),
    );
    for (const it of interesting.slice(0, 120)) {
      console.log(
        String(it.y).padStart(6),
        String(it.x).padStart(6),
        String(it.w).padStart(6),
        JSON.stringify(it.str),
      );
    }
  }
  await doc.destroy();
}

async function raster(path, pageNum, outPng, scale = 2) {
  const buf = readFileSync(path);
  const doc = await getDocument({ data: new Uint8Array(buf) }).promise;
  const page = await doc.getPage(pageNum);
  const viewport = page.getViewport({ scale });
  const canvas = createCanvas(viewport.width, viewport.height);
  const ctx = canvas.getContext('2d');
  await page.render({ canvasContext: ctx, viewport }).promise;
  writeFileSync(outPng, canvas.toBuffer('image/png'));
  console.log('wrote', outPng, Math.round(viewport.width), 'x', Math.round(viewport.height));
  await doc.destroy();
}

async function extractFaceMeta() {
  const t = readFileSync(
    'D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts',
    'utf8',
  );
  const marker = '"code":"HAWB_DRAFT_REPORT_FORMAT_1"';
  const i = t.indexOf(marker);
  if (i < 0) {
    console.log('face not found');
    return;
  }
  // find object bounds roughly
  let depth = 0;
  let start = i;
  while (start > 0 && t[start] !== '{') start--;
  let end = start;
  for (; end < t.length; end++) {
    if (t[end] === '{') depth++;
    if (t[end] === '}') {
      depth--;
      if (depth === 0) break;
    }
  }
  const obj = t.slice(start, end + 1);
  writeFileSync(`${OUT}/face-meta-raw.json.txt`, obj.slice(0, 20000));
  const pageCount = obj.match(/"pageCount":(\d+)/);
  const branding = obj.match(/"branding":\{[^}]+\}/);
  const logo = obj.match(/"logo":\{[^}]+\}/);
  console.log('\n=== FACE META ===');
  console.log('pageCount', pageCount && pageCount[1]);
  console.log(branding && branding[0]);
  console.log(logo && logo[0]);
  // fieldSlots sample
  const slots = [...obj.matchAll(/\{"key":"([^"]+)","x":([^,]+),"y":([^,]+),"size":([^}]+)\}/g)].slice(
    0,
    40,
  );
  console.log('fieldSlots sample:');
  for (const s of slots) console.log(s[1], s[2], s[3], s[4]);
}

(async () => {
  mkdirSync(OUT, { recursive: true });
  await extractFaceMeta();
  await pageInfo(PIN, 'PIN');
  await pageInfo(LIVE, 'LIVE_BOUND');
  await pageInfo(UNBOUND, 'UNBOUND');
  await raster(PIN, 1, `${OUT}/pin-page1.png`, 2);
  await raster(LIVE, 1, `${OUT}/live-bound-page1.png`, 2);
  if (existsSync(LIVE)) {
    const pdf = await PDFDocument.load(readFileSync(LIVE));
    if (pdf.getPageCount() >= 2) await raster(LIVE, 2, `${OUT}/live-bound-page2.png`, 1.5);
  }
  await raster(UNBOUND, 1, `${OUT}/unbound-page1.png`, 2);
  console.log('\nDONE');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
