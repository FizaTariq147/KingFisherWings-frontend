import fs from 'node:fs';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';

const PIN = 'reports/references/files/fg_hbl_format42_rpm_ref_745.pdf';
const data = new Uint8Array(fs.readFileSync(PIN));
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const ops = await page.getOperatorList();
const names = Object.fromEntries(Object.entries(OPS).map(([k, v]) => [v, k]));

let ctm = [1, 0, 0, 1, 0, 0];
const stack = [];
function mul(a, b) {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

for (let i = 0; i < ops.fnArray.length; i++) {
  const name = names[ops.fnArray[i]] || '';
  const args = ops.argsArray[i];
  if (name === 'save') stack.push(ctm.slice());
  if (name === 'restore') ctm = stack.pop() || ctm;
  if (name === 'transform') ctm = mul(ctm, args);
  if (name === 'paintImageXObject') {
    // image unit square transformed by CTM → x,y,w,h
    const x = ctm[4];
    const y = ctm[5];
    const w = ctm[0];
    const h = ctm[3];
    console.log('image', args[0], { x: +x.toFixed(1), y: +y.toFixed(1), w: +w.toFixed(1), h: +h.toFixed(1) });
  }
}

// Also dump face images if any
function extractObject(file, code) {
  const t = fs.readFileSync(file, 'utf8');
  const key = `"code":"${code}"`;
  const i = t.indexOf(key);
  let start = i;
  while (start > 0 && t[start] !== '{') start -= 1;
  let depth = 0;
  let end = start;
  for (let j = start; j < t.length; j++) {
    if (t[j] === '{') depth++;
    else if (t[j] === '}') {
      depth--;
      if (depth === 0) {
        end = j + 1;
        break;
      }
    }
  }
  return JSON.parse(t.slice(start, end));
}
const face = extractObject(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'HBL_DRAFT_REPORT_FORMAT_42',
);
console.log('face images', JSON.stringify(face.pages[0].images || [], null, 2));
console.log('face keys', Object.keys(face.pages[0]));
await doc.destroy();
