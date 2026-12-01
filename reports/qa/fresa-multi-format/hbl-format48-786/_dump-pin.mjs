import fs from 'fs';
import path from 'path';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';

const pin = path.resolve('reports/references/files/fg_hbl_format48_rpm_ref_786.pdf');
const outDir = path.resolve('reports/qa/fresa-multi-format/hbl-format48-786');
fs.mkdirSync(outDir, { recursive: true });
const data = new Uint8Array(fs.readFileSync(pin));
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const viewport = page.getViewport({ scale: 1 });
const content = await page.getTextContent();
const ops = await page.getOperatorList();

const lines = [];
lines.push(`page ${viewport.width} ${viewport.height} pages ${doc.numPages}`);
lines.push('--- all texts ---');
const items = content.items
  .filter((i) => i.str)
  .map((i) => {
    const tr = i.transform;
    return { str: i.str, x: tr[4], y: tr[5], s: i.height || Math.abs(tr[0]) || 0 };
  });
items.sort((a, b) => b.y - a.y || a.x - b.x);
for (const t of items) {
  lines.push(
    ` ${t.y.toFixed(1).padStart(6)} ${t.x.toFixed(1).padStart(6)} s=${String(t.s.toFixed(1)).padStart(4)}  "${t.str}"`,
  );
}

const Hs = [];
const Vs = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  if (ops.fnArray[i] !== OPS.constructPath) continue;
  const args = ops.argsArray[i];
  const coords = args?.[1];
  if (!Array.isArray(coords) || coords.length < 4) continue;
  for (let j = 0; j + 3 < coords.length; j += 2) {
    const x1 = coords[j];
    const y1 = coords[j + 1];
    const x2 = coords[j + 2];
    const y2 = coords[j + 3];
    if (x1 == null || y1 == null || x2 == null || y2 == null) continue;
    if (Math.abs(y1 - y2) < 0.6 && Math.abs(x1 - x2) > 5) {
      Hs.push({ y: (y1 + y2) / 2, x1: Math.min(x1, x2), x2: Math.max(x1, x2) });
    }
    if (Math.abs(x1 - x2) < 0.6 && Math.abs(y1 - y2) > 5) {
      Vs.push({ x: (x1 + x2) / 2, y1: Math.min(y1, y2), y2: Math.max(y1, y2) });
    }
  }
}
const uniq = (arr, key) => {
  const m = new Map();
  for (const a of arr) {
    const k = key(a);
    if (!m.has(k)) m.set(k, a);
  }
  return [...m.values()];
};
const Hu = uniq(Hs, (a) => `${a.y.toFixed(1)}|${a.x1.toFixed(1)}|${a.x2.toFixed(1)}`).sort(
  (a, b) => b.y - a.y,
);
const Vu = uniq(Vs, (a) => `${a.x.toFixed(1)}|${a.y1.toFixed(1)}|${a.y2.toFixed(1)}`).sort(
  (a, b) => a.x - b.x,
);
lines.push('--- H ---');
for (const h of Hu) lines.push(`H y=${h.y.toFixed(1)} x=${h.x1.toFixed(1)}-${h.x2.toFixed(1)}`);
lines.push('--- V ---');
for (const v of Vu) lines.push(`V x=${v.x.toFixed(1)} y=${v.y1.toFixed(1)}-${v.y2.toFixed(1)}`);

let imageOps = 0;
for (const fn of ops.fnArray) {
  if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) imageOps += 1;
}
lines.push(`--- images ops --- ${imageOps}`);
lines.push('census logo hint: 302,661.8 265x125.2');

fs.writeFileSync(path.join(outDir, '_hbl48-pin-dump.txt'), lines.join('\n'));
console.log('wrote', path.join(outDir, '_hbl48-pin-dump.txt'));
console.log('page', viewport.width, viewport.height, 'texts', items.length, 'H', Hu.length, 'V', Vu.length);
await doc.destroy();
