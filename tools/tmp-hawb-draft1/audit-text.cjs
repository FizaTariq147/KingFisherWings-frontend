const { readFileSync, writeFileSync, mkdirSync } = require('fs');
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
  console.log('pages', pdf.getPageCount(), 'size0', JSON.stringify(pdf.getPage(0).getSize()));

  const doc = await getDocument({ data: new Uint8Array(buf) }).promise;
  for (let n = 1; n <= Math.min(doc.numPages, 2); n++) {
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
    const dump = items
      .map((i) => `${String(i.y).padStart(6)} ${String(i.x).padStart(6)} ${String(i.w).padStart(6)} ${JSON.stringify(i.str)}`)
      .join('\n');
    writeFileSync(`${OUT}/${label}-page${n}-text.txt`, dump);

    // flag overlaps: same-ish y, overlapping x ranges
    const overlaps = [];
    for (let a = 0; a < items.length; a++) {
      for (let b = a + 1; b < items.length; b++) {
        const A = items[a];
        const B = items[b];
        if (Math.abs(A.y - B.y) > 2) continue;
        const a1 = A.x;
        const a2 = A.x + Math.max(A.w, 4);
        const b1 = B.x;
        const b2 = B.x + Math.max(B.w, 4);
        const overlap = Math.min(a2, b2) - Math.max(a1, b1);
        if (overlap > 2 && A.str !== B.str) {
          overlaps.push({ y: A.y, a: A, b: B, overlap: +overlap.toFixed(1) });
        }
      }
    }
    if (overlaps.length) {
      console.log(`OVERLAP candidates page ${n}: ${overlaps.length}`);
      for (const o of overlaps.slice(0, 40)) {
        console.log(
          `  y=${o.y} ov=${o.overlap} "${o.a.str}"@${o.a.x} vs "${o.b.str}"@${o.b.x}`,
        );
      }
    }

    // truncation: ellipsis or suspiciously short badge
    const trunc = items.filter((i) => /…|\.\.\.$/.test(i.str) || /HAWB NO\.\s*.{1,6}$/.test(i.str));
    if (trunc.length) {
      console.log('TRUNCATION candidates:');
      for (const t of trunc) console.log(`  ${t.y} ${t.x} ${JSON.stringify(t.str)}`);
    }

    // Fresa leftovers
    const fresa = items.filter((i) => /FRESA|DEMO INDIA|Powered by/i.test(i.str));
    if (fresa.length) {
      console.log('FRESA leftovers:');
      for (const t of fresa) console.log(`  ${t.y} ${t.x} ${JSON.stringify(t.str)}`);
    }

    // key chrome presence
    const keys = [
      'HOUSE AIR WAYBILL',
      'HAWB NO',
      'MAWB NO',
      'Zoyan',
      'Catalogue',
      'Notify',
      'Dimensions',
      'AS ARRANGED',
      'Restricted',
      'PP',
      'Terms',
      'CONDITION',
      'EMIRATES',
      'JBJOB',
      '176-',
    ];
    console.log('key hits:');
    for (const k of keys) {
      const hits = items.filter((i) => i.str.includes(k) || new RegExp(k, 'i').test(i.str));
      if (hits.length)
        console.log(
          `  ${k}:`,
          hits.slice(0, 5).map((h) => `${h.str}@${h.x},${h.y}`).join(' | '),
        );
    }
  }
  await doc.destroy();
}

async function extractFaceMeta() {
  const t = readFileSync(
    'D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts',
    'utf8',
  );
  const marker = '"code":"HAWB_DRAFT_REPORT_FORMAT_1"';
  const i = t.indexOf(marker);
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
  writeFileSync(`${OUT}/face-meta-raw.json.txt`, obj.slice(0, 50000));
  console.log('\n=== FACE META ===');
  console.log('pageCount', obj.match(/"pageCount":(\d+)/)?.[1]);
  console.log(obj.match(/"branding":\{[^}]+\}/)?.[0]);
  console.log(obj.match(/"logo":\{[^}]+\}/)?.[0]);
  const slots = [...obj.matchAll(/\{"key":"([^"]+)","x":([^,]+),"y":([^,]+),"size":([^}]+)\}/g)];
  console.log('fieldSlots count', slots.length);
  for (const s of slots) console.log(' ', s[1], 'x=' + s[2], 'y=' + s[3], 'sz=' + s[4]);
}

(async () => {
  mkdirSync(OUT, { recursive: true });
  await extractFaceMeta();
  await pageInfo(PIN, 'PIN');
  await pageInfo(LIVE, 'LIVE_BOUND');
  await pageInfo(UNBOUND, 'UNBOUND');
  console.log('\nDONE');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
