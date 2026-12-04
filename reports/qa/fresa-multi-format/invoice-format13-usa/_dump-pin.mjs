import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PIN = fileURLToPath(new URL('./REFERENCE.pdf', import.meta.url));
const bytes = new Uint8Array(readFileSync(PIN));
const doc = await getDocument({ data: bytes }).promise;
const page = await doc.getPage(1);
const viewport = page.getViewport({ scale: 1 });
const content = await page.getTextContent();
const items = content.items
  .filter((i) => i && 'str' in i && String(i.str).trim())
  .map((i) => ({
    str: String(i.str),
    x: +Number(i.transform[4] || 0).toFixed(1),
    y: +Number(i.transform[5] || 0).toFixed(1),
    s: +Math.abs(Number(i.transform[3] || i.transform[0] || 8)).toFixed(1),
    w: +Number(i.width || 0).toFixed(1),
  }))
  .sort((a, b) => b.y - a.y || a.x - b.x);

writeFileSync(
  new URL('./_pin-texts.json', import.meta.url),
  JSON.stringify(items, null, 2),
);

const ops = await page.getOperatorList();
const hs = [];
const vs = [];
const rects = [];
let cx = 0;
let cy = 0;
const stack = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  const fn = ops.fnArray[i];
  const args = ops.argsArray[i];
  if (fn === OPS.save) stack.push([cx, cy]);
  else if (fn === OPS.restore) {
    const p = stack.pop();
    if (p) {
      cx = p[0];
      cy = p[1];
    }
  } else if (fn === OPS.transform) {
    // approximate translation only for move ops that follow
    cx = args[4];
    cy = args[5];
  } else if (fn === OPS.moveTo) {
    cx = args[0];
    cy = args[1];
  } else if (fn === OPS.lineTo) {
    const x2 = args[0];
    const y2 = args[1];
    const dx = Math.abs(x2 - cx);
    const dy = Math.abs(y2 - cy);
    if (dy < 0.75 && dx > 200) hs.push({ x1: +cx.toFixed(1), y: +cy.toFixed(1), x2: +x2.toFixed(1) });
    if (dx < 0.75 && dy > 200) vs.push({ x: +cx.toFixed(1), y1: +cy.toFixed(1), y2: +y2.toFixed(1) });
    cx = x2;
    cy = y2;
  } else if (fn === OPS.rectangle) {
    rects.push({
      x: +args[0].toFixed(1),
      y: +args[1].toFixed(1),
      w: +args[2].toFixed(1),
      h: +args[3].toFixed(1),
    });
  }
}

const uniq = (arr, key) => {
  const seen = new Set();
  return arr.filter((a) => {
    const k = key(a);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

const letterhead = items.filter((i) => i.y > 740);
const parties = items.filter((i) =>
  /Bill\s*To|Shipper|Consignee|Notify|Customer|Client|Preparer|Invoice\s*To/i.test(i.str),
);
const bank = items.filter((i) =>
  /BANK|SWIFT|ACCOUNT|IFSC|IBAN|WIRE|A\/C|Beneficiary|Payment|Terms|Telex|Branch/i.test(i.str),
);
const fresa = items.filter((i) => /FRESA|Powered|fresa|DEMO/i.test(i.str));
const titles = items.filter((i) => /INVOICE|TAX/i.test(i.str) && i.s >= 10);

const summary = {
  page: {
    view: page.view,
    viewport: { w: +viewport.width.toFixed(1), h: +viewport.height.toFixed(1) },
    rotate: page.rotate,
    numPages: doc.numPages,
  },
  textCount: items.length,
  topBandYs: uniq(
    hs.filter((h) => h.y > 700),
    (h) => `${h.y}`,
  ).sort((a, b) => b.y - a.y),
  longHTop12: uniq(hs, (h) => `${h.y}:${h.x1}:${h.x2}`)
    .sort((a, b) => b.y - a.y)
    .slice(0, 12),
  longV: uniq(vs, (v) => `${v.x}`).sort((a, b) => a.x - b.x),
  largeRects: rects
    .filter((r) => Math.abs(r.w) > 100 || Math.abs(r.h) > 30)
    .sort((a, b) => b.y - a.y)
    .slice(0, 20),
  titles,
  letterhead,
  parties,
  bank,
  fresa: fresa.slice(0, 40),
  yBuckets: (() => {
    const buckets = {};
    for (const i of items) {
      const y = Math.round(i.y);
      buckets[y] = (buckets[y] || 0) + 1;
    }
    return Object.entries(buckets)
      .map(([y, n]) => ({ y: +y, n }))
      .sort((a, b) => b.y - a.y)
      .slice(0, 25);
  })(),
};

writeFileSync(
  new URL('./_dump-out.json', import.meta.url),
  JSON.stringify(summary, null, 2),
);
console.log(JSON.stringify(summary, null, 2));
await doc.destroy();
