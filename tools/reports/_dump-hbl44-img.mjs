import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const PIN =
  'reports/references/files/fg_hbl_format44_rpm_ref_771.pdf';

const data = new Uint8Array(fs.readFileSync(PIN));
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');

// Track CTM via transform stack roughly: look for paintImageXObject with prior transform
let cur = [1, 0, 0, 1, 0, 0];
const stack = [];
const images = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  const fn = ops.fnArray[i];
  const args = ops.argsArray[i];
  if (fn === OPS.save) stack.push(cur.slice());
  else if (fn === OPS.restore) cur = stack.pop() || cur;
  else if (fn === OPS.transform) {
    const [a, b, c, d, e, f] = args;
    const [a0, b0, c0, d0, e0, f0] = cur;
    cur = [
      a0 * a + c0 * b,
      b0 * a + d0 * b,
      a0 * c + c0 * d,
      b0 * c + d0 * d,
      a0 * e + c0 * f + e0,
      b0 * e + d0 * f + f0,
    ];
  } else if (
    fn === OPS.paintImageXObject ||
    fn === OPS.paintInlineImageXObject ||
    fn === OPS.paintImageMaskXObject
  ) {
    // Image drawn in unit square transformed by CTM → width=|a|, height=|d|, x=e, y=f
    images.push({
      name: args?.[0],
      a: +cur[0].toFixed(2),
      b: +cur[1].toFixed(2),
      c: +cur[2].toFixed(2),
      d: +cur[3].toFixed(2),
      e: +cur[4].toFixed(2),
      f: +cur[5].toFixed(2),
      w: +Math.abs(cur[0]).toFixed(2),
      h: +Math.abs(cur[3]).toFixed(2),
      x: +cur[4].toFixed(2),
      y: +cur[5].toFixed(2),
    });
  }
}
console.log(JSON.stringify(images, null, 2));
await doc.destroy();
