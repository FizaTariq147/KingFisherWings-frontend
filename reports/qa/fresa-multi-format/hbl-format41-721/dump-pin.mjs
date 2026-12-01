import fs from 'fs';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';

const outDir = 'reports/qa/fresa-multi-format/hbl-format41-721';
fs.mkdirSync(outDir, { recursive: true });

const pinPath = 'reports/references/files/fg_hbl_format41_rpm_ref_721.pdf';
const bytes = new Uint8Array(fs.readFileSync(pinPath));
const doc = await getDocument({ data: bytes }).promise;
console.log('pages', doc.numPages);
const page = await doc.getPage(1);
const vp = page.getViewport({ scale: 1 });
console.log('viewport', vp.width, vp.height);

const content = await page.getTextContent();
const items = content.items
  .filter((i) => i.str && String(i.str).trim())
  .map((i) => ({
    t: i.str,
    x: +Number(i.transform[4]).toFixed(1),
    y: +Number(i.transform[5]).toFixed(1),
    s: +Number(i.transform[0] || i.height || 0).toFixed(1),
    w: +Number(i.width || 0).toFixed(1),
  }));
items.sort((a, b) => b.y - a.y || a.x - b.x);
fs.writeFileSync(`${outDir}/PIN_SPANS.json`, JSON.stringify(items, null, 2));
console.log('spans', items.length);
console.log(
  items
    .slice(0, 100)
    .map((i) => `${String(i.y).padStart(6)} ${String(i.x).padStart(6)} s${i.s} | ${i.t}`)
    .join('\n'),
);

const ops = await page.getOperatorList();
const paths = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  if (ops.fnArray[i] !== OPS.constructPath) continue;
  const args = ops.argsArray[i];
  if (Array.isArray(args?.[1]) && args[1].length >= 4) {
    paths.push(args[1].map((n) => +Number(n).toFixed(1)));
  }
}
fs.writeFileSync(`${outDir}/PIN_PATHS.json`, JSON.stringify(paths, null, 2));
console.log('paths', paths.length);

const hs = new Set();
const vs = new Set();
for (const p of paths) {
  if (p.length >= 4) {
    const [x1, y1, x2, y2] = p;
    if (Math.abs(y1 - y2) < 0.6) hs.add(((y1 + y2) / 2).toFixed(1));
    if (Math.abs(x1 - x2) < 0.6) vs.add(((x1 + x2) / 2).toFixed(1));
  }
}
console.log(
  'H ys',
  [...hs]
    .map(Number)
    .sort((a, b) => b - a)
    .join(', '),
);
console.log(
  'V xs',
  [...vs]
    .map(Number)
    .sort((a, b) => a - b)
    .join(', '),
);

await doc.destroy();
