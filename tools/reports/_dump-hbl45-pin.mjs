import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const PIN = 'reports/references/files/fg_hbl_format45_rpm_ref_776.pdf';
const OUT = 'reports/qa/fresa-multi-format/hbl-format45-776';
fs.mkdirSync(OUT, { recursive: true });

const data = new Uint8Array(fs.readFileSync(PIN));
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const viewport = page.getViewport({ scale: 1 });
const lines = [];
lines.push(`page ${viewport.width} ${viewport.height} pages ${doc.numPages}`);

const content = await page.getTextContent();
const items = content.items
  .filter((i) => 'str' in i && i.str)
  .map((i) => {
    const tr = i.transform;
    return {
      str: i.str,
      x: +tr[4].toFixed(1),
      y: +tr[5].toFixed(1),
      size: +Math.hypot(tr[0], tr[1]).toFixed(1),
      w: +(i.width || 0).toFixed(1),
    };
  })
  .sort((a, b) => b.y - a.y || a.x - b.x);

lines.push('--- all texts ---');
for (const t of items) {
  lines.push(
    `${t.y.toFixed(1).padStart(6)} ${t.x.toFixed(1).padStart(6)} s=${String(t.size).padStart(4)}  ${JSON.stringify(t.str)}`,
  );
}

const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
const paths = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  if (ops.fnArray[i] !== OPS.constructPath) continue;
  const args = ops.argsArray[i];
  if (Array.isArray(args?.[1]) && args[1].length >= 4) {
    paths.push(args[1].map((n) => +Number(n).toFixed(1)));
  }
}
lines.push(`--- path count ${paths.length} ---`);
const hs = [];
const vs = [];
for (const coords of paths) {
  for (let i = 0; i + 3 < coords.length; i += 2) {
    const x1 = coords[i];
    const y1 = coords[i + 1];
    const x2 = coords[i + 2];
    const y2 = coords[i + 3];
    if (x1 == null || y1 == null || x2 == null || y2 == null) continue;
    if (Math.abs(y1 - y2) < 0.6 && Math.abs(x1 - x2) > 2) {
      hs.push({ y: y1, x1: Math.min(x1, x2), x2: Math.max(x1, x2) });
    } else if (Math.abs(x1 - x2) < 0.6 && Math.abs(y1 - y2) > 2) {
      vs.push({ x: x1, y1: Math.min(y1, y2), y2: Math.max(y1, y2) });
    }
  }
}
hs.sort((a, b) => b.y - a.y);
vs.sort((a, b) => a.x - b.x || b.y2 - a.y2);
lines.push('--- H from paths ---');
for (const l of hs) {
  lines.push(`H y=${l.y.toFixed(1)} x=${l.x1.toFixed(1)}-${l.x2.toFixed(1)}`);
}
lines.push('--- V from paths ---');
for (const l of vs) {
  lines.push(`V x=${l.x.toFixed(1)} y=${l.y1.toFixed(1)}-${l.y2.toFixed(1)}`);
}

const imgs = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  if (
    ops.fnArray[i] === OPS.paintImageXObject ||
    ops.fnArray[i] === OPS.paintInlineImageXObject
  ) {
    imgs.push({ fn: ops.fnArray[i], args: ops.argsArray[i] });
  }
}
lines.push(`--- images ops ${imgs.length} ---`);

const text = lines.join('\n');
fs.writeFileSync(`${OUT}/_hbl45-pin-dump.txt`, text);
console.log(text);
await doc.destroy();
