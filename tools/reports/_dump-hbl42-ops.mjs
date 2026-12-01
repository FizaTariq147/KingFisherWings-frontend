import fs from 'node:fs';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';

const PIN = 'reports/references/files/fg_hbl_format42_rpm_ref_745.pdf';
const data = new Uint8Array(fs.readFileSync(PIN));
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const ops = await page.getOperatorList();

const names = Object.fromEntries(
  Object.entries(OPS).map(([k, v]) => [v, k]),
);

const interesting = new Set([
  'constructPath',
  'stroke',
  'closeStroke',
  'fill',
  'eoFill',
  'fillStroke',
  'rectangle',
  'setLineWidth',
  'save',
  'restore',
  'transform',
  'concat',
]);

let lineWidth = null;
const strokes = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  const name = names[ops.fnArray[i]] || String(ops.fnArray[i]);
  const args = ops.argsArray[i];
  if (name === 'setLineWidth') lineWidth = args?.[0];
  if (name === 'constructPath') {
    const nums = args?.[1] || [];
    strokes.push({
      i,
      lineWidth,
      ops: args?.[0],
      coords: Array.isArray(nums) ? nums.map((n) => +Number(n).toFixed(2)) : nums,
    });
  }
  if (name === 'rectangle') {
    console.log('RECT', args, 'lw', lineWidth);
  }
}
console.log('constructPath count', strokes.length);
for (const s of strokes.slice(0, 40)) {
  console.log(JSON.stringify(s));
}

// Also check for Form XObjects / images
const common = await page.getOperatorList();
let xobj = 0;
for (let i = 0; i < common.fnArray.length; i++) {
  const name = names[common.fnArray[i]] || '';
  if (/XObject|paintImage|Dependency/i.test(name)) {
    xobj += 1;
    if (xobj < 8) console.log('xop', name, common.argsArray[i]);
  }
}
console.log('xobj-like ops', xobj);
await doc.destroy();
