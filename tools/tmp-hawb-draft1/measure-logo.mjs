import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync, writeFileSync } from 'fs';

const buf = readFileSync('reports/references/files/hawb-draft-report-format-1.pdf');
const doc = await getDocument({ data: new Uint8Array(buf) }).promise;
const page = await doc.getPage(1);
const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');

// Find image draws via paintImageXObject / paintInlineImageXObject + CTM
const stack = [[[1, 0, 0, 1, 0, 0]]];
const mul = (a, b) => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
  a[4] * b[0] + a[5] * b[2] + b[4],
  a[4] * b[1] + a[5] * b[3] + b[5],
];
let ctm = stack[0][0];
const images = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  const fn = ops.fnArray[i];
  const a = ops.argsArray[i] || [];
  if (fn === OPS.save) stack.push([ctm.slice()]);
  else if (fn === OPS.restore) {
    stack.pop();
    ctm = stack[stack.length - 1][0];
  } else if (fn === OPS.transform) {
    ctm = mul(a, ctm);
    stack[stack.length - 1][0] = ctm;
  } else if (
    fn === OPS.paintImageXObject ||
    fn === OPS.paintInlineImageXObject ||
    fn === OPS.paintImageMaskXObject
  ) {
    // Image unit square transformed by CTM → width=|a|, height=|d|, origin e,f
    const w = Math.hypot(ctm[0], ctm[1]);
    const h = Math.hypot(ctm[2], ctm[3]);
    images.push({
      x: +ctm[4].toFixed(2),
      y: +ctm[5].toFixed(2),
      w: +w.toFixed(2),
      h: +h.toFixed(2),
      name: a[0],
      fn,
    });
  }
}
writeFileSync('tools/tmp-hawb-draft1/pin-images.json', JSON.stringify(images, null, 2));
console.log('images', images.length);
for (const im of images) console.log(JSON.stringify(im));
await doc.destroy();
