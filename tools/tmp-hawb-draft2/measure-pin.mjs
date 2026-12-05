import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync, writeFileSync } from 'fs';

const buf = readFileSync('reports/references/files/hawb-draft-report-format-2.pdf');
const doc = await getDocument({ data: new Uint8Array(buf) }).promise;
const page = await doc.getPage(1);
const ops = await page.getOperatorList();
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
    images.push({
      x: +ctm[4].toFixed(2),
      y: +ctm[5].toFixed(2),
      w: +Math.hypot(ctm[0], ctm[1]).toFixed(2),
      h: +Math.hypot(ctm[2], ctm[3]).toFixed(2),
    });
  }
}
writeFileSync('tools/tmp-hawb-draft2/pin-images.json', JSON.stringify(images, null, 2));
console.log(images);

// Carrier's label exact
const tc = await page.getTextContent();
for (const i of tc.items) {
  if ('str' in i && /Issuing Carrier|properly|Insurance - If/i.test(i.str)) {
    const t = i.transform;
    console.log(+t[5].toFixed(1), +t[4].toFixed(1), JSON.stringify(i.str));
  }
}
await doc.destroy();
