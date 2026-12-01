import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pin = path.resolve('reports/references/files/fg_hbl_format52_rpm_ref_804.pdf');
const outDir = path.resolve('reports/qa/fresa-multi-format/hbl-format52-804');
fs.mkdirSync(outDir, { recursive: true });
const data = new Uint8Array(fs.readFileSync(pin));
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const vp = page.getViewport({ scale: 1 });
const content = await page.getTextContent();
const items = content.items
  .filter((i) => i.str)
  .map((i) => {
    const tr = i.transform;
    return {
      str: i.str,
      x: +tr[4].toFixed(1),
      y: +tr[5].toFixed(1),
      s: +(Math.abs(tr[0]) || i.height || 0).toFixed(1),
    };
  })
  .sort((a, b) => b.y - a.y || a.x - b.x);

const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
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
    if (Math.abs(y1 - y2) < 0.6 && Math.abs(x1 - x2) > 5) {
      Hs.push({
        y: +((y1 + y2) / 2).toFixed(1),
        x1: +Math.min(x1, x2).toFixed(1),
        x2: +Math.max(x1, x2).toFixed(1),
      });
    }
    if (Math.abs(x1 - x2) < 0.6 && Math.abs(y1 - y2) > 5) {
      Vs.push({
        x: +((x1 + x2) / 2).toFixed(1),
        y1: +Math.min(y1, y2).toFixed(1),
        y2: +Math.max(y1, y2).toFixed(1),
      });
    }
  }
}
const uniq = (arr, key) => {
  const m = new Map();
  for (const a of arr) m.set(key(a), a);
  return [...m.values()];
};
const Hsu = uniq(Hs, (h) => `${h.y}|${h.x1}|${h.x2}`).sort((a, b) => b.y - a.y);
const Vsu = uniq(Vs, (v) => `${v.x}|${v.y1}|${v.y2}`).sort((a, b) => a.x - b.x);
let img = 0;
for (const fn of ops.fnArray) if (fn === OPS.paintImageXObject) img++;

// logo census via image xobjects is hard; use branding slots + known pattern
const lines = [];
lines.push(`page ${vp.width.toFixed(0)} ${vp.height.toFixed(0)} pages ${doc.numPages}`);
lines.push('--- all texts ---');
for (const t of items) {
  lines.push(
    `  ${String(t.y).padStart(6)} ${String(t.x).padStart(6)} s=${String(t.s).padStart(4)}  "${t.str.replace(/"/g, '\\"')}"`,
  );
}
lines.push('--- H ---');
for (const h of Hsu) {
  if (h.x2 - h.x1 > 40) lines.push(`H y=${h.y} x=${h.x1}-${h.x2}`);
}
lines.push('--- V ---');
for (const v of Vsu) {
  if (v.y2 - v.y1 > 15) lines.push(`V x=${v.x} y=${v.y1}-${v.y2}`);
}
lines.push(`--- images ops --- ${img}`);
lines.push(`census logo hint: 395,695 84.9x41`);
const dump = lines.join('\n');
fs.writeFileSync(path.join(outDir, '_hbl52-pin-dump.txt'), dump);
console.log(dump);
await doc.destroy();
