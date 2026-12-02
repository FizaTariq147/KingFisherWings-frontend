import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import fs from 'node:fs';
import path from 'node:path';

const PIN = 'reports/references/files/fg_hbl_format70_rpm_ref_933.pdf';
const OUT = 'reports/qa/fresa-multi-format/hbl-format70-933';
fs.mkdirSync(OUT, { recursive: true });

const data = new Uint8Array(fs.readFileSync(PIN));
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const viewport = page.getViewport({ scale: 1 });
console.log('size', viewport.width, viewport.height, 'pages', doc.numPages);

const content = await page.getTextContent();
const texts = content.items
  .filter((i) => 'str' in i && i.str)
  .map((i) => {
    const tr = i.transform;
    return {
      str: String(i.str),
      x: +Number(tr[4]).toFixed(1),
      y: +Number(tr[5]).toFixed(1),
      w: +Number(i.width || 0).toFixed(1),
      size: +Math.abs(Number(tr[3] || tr[0] || 0)).toFixed(1),
    };
  });
fs.writeFileSync(path.join(OUT, '_pin-texts.json'), JSON.stringify(texts, null, 2));
console.log('texts', texts.length);
for (const t of texts.filter((x) =>
  /DRAFT|Delivery|FRESA|Shipper|Consignee|Notify|Taken|BL Status|Bill of|MTD|For |By |Authoris|Place of|Port of|Vessel|Mode|JEBEL|CHENNAI|PLMA|MULTIMODAL/i.test(
    x.str,
  ),
)) {
  console.log(`${t.str.slice(0, 70)} | x=${t.x} y=${t.y} s=${t.size}`);
}

const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
const segs = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  if (ops.fnArray[i] !== OPS.constructPath) continue;
  const c = ops.argsArray[i]?.[1];
  if (!Array.isArray(c) || c.length < 4) continue;
  for (let j = 0; j + 3 < c.length; j += 2) {
    const x1 = +c[j],
      y1 = +c[j + 1],
      x2 = +c[j + 2],
      y2 = +c[j + 3];
    if ([x1, y1, x2, y2].some((n) => Number.isNaN(n))) continue;
    segs.push({ x1, y1, x2, y2 });
  }
}
const hs = [
  ...new Map(
    segs
      .filter((s) => Math.abs(s.y1 - s.y2) < 0.5)
      .map((s) => {
        const y = +s.y1.toFixed(1);
        const x1 = +Math.min(s.x1, s.x2).toFixed(1);
        const x2 = +Math.max(s.x1, s.x2).toFixed(1);
        return [`${y}|${x1}|${x2}`, { y, x1, x2 }];
      })
      .filter(([, h]) => h.x2 - h.x1 > 30),
  ).values(),
].sort((a, b) => b.y - a.y);
const vs = [
  ...new Map(
    segs
      .filter((s) => Math.abs(s.x1 - s.x2) < 0.5)
      .map((s) => {
        const x = +s.x1.toFixed(1);
        const y1 = +Math.min(s.y1, s.y2).toFixed(1);
        const y2 = +Math.max(s.y1, s.y2).toFixed(1);
        return [`${x}|${y1}|${y2}`, { x, y1, y2 }];
      })
      .filter(([, v]) => v.y2 - v.y1 > 15),
  ).values(),
].sort((a, b) => a.x - b.x || a.y1 - b.y1);
console.log('--- H ---');
hs.forEach((h) => console.log('H', h.y, `${h.x1}->${h.x2}`));
console.log('--- V ---');
vs.forEach((v) => console.log('V', v.x, `${v.y1}->${v.y2}`));

let ctm = [1, 0, 0, 1, 0, 0];
const stack = [];
const imgs = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  const fn = ops.fnArray[i];
  const args = ops.argsArray[i];
  if (fn === OPS.save) stack.push(ctm.slice());
  else if (fn === OPS.restore) ctm = stack.pop() || ctm;
  else if (fn === OPS.transform) {
    const [a, b, c, d, e, f] = args;
    const [a0, b0, c0, d0, e0, f0] = ctm;
    ctm = [
      a0 * a + c0 * b,
      b0 * a + d0 * b,
      a0 * c + c0 * d,
      b0 * c + d0 * d,
      a0 * e + c0 * f + e0,
      b0 * e + d0 * f + f0,
    ];
  } else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
    imgs.push({ name: args?.[0], cm: ctm.map((n) => +n.toFixed(2)) });
  }
}
console.log('images', JSON.stringify(imgs));
fs.writeFileSync(
  path.join(OUT, '_pin-geom.json'),
  JSON.stringify({ w: viewport.width, h: viewport.height, pages: doc.numPages, hs, vs, imgs }, null, 2),
);
await doc.destroy();
