import fs from 'fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

function extractObject(src, code) {
  const marker = `"code":"${code}"`;
  const i = src.indexOf(marker);
  if (i < 0) return null;
  let start = i;
  while (start > 0 && src[start] !== '{') start -= 1;
  let depth = 0;
  for (let j = start; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(src.slice(start, j + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

const pinPath = 'reports/references/files/fg_hbl_format63_rpm_ref_895.pdf';
const buf = fs.readFileSync(pinPath);
console.log('pin bytes', buf.length, 'head', buf.slice(0, 8).toString('utf8'));

const code = 'HBL_DRAFT_REPORT_FORMAT_63';
const face = extractObject(
  fs.readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8'),
  code,
);
const slots = extractObject(
  fs.readFileSync('src/features/reports/templates/official/brandingSlots.generated.ts', 'utf8'),
  code,
);
console.log('pageCount', face?.pageCount, 'w', face?.widthPt, 'h', face?.heightPt);
console.log('fieldSlots', JSON.stringify(face?.fieldSlots));
console.log('logo', JSON.stringify(slots?.logo));
console.log('company', JSON.stringify(slots?.company));
console.log('addressLines', JSON.stringify(slots?.addressLines?.slice?.(0, 8)));
console.log('issuer', JSON.stringify(slots?.issuerCompany));
console.log('signatureBy', JSON.stringify(slots?.signatureBy));
console.log('footer printedBy', slots?.footer?.printedByLabel);

if (buf.slice(0, 4).toString() !== '%PDF') {
  console.log('NOT A PDF — body snippet:', buf.slice(0, 400).toString('utf8'));
  process.exit(1);
}

const doc = await getDocument({ data: new Uint8Array(buf) }).promise;
const page = await doc.getPage(1);
const vp = page.getViewport({ scale: 1 });
console.log('pdf pages', doc.numPages, 'size', vp.width, vp.height);
const c = await page.getTextContent();
const items = c.items
  .filter((i) => i.str)
  .map((i) => ({ str: i.str, x: +i.transform[4].toFixed(1), y: +i.transform[5].toFixed(1) }));
fs.writeFileSync(
  'reports/qa/fresa-multi-format/hbl-format63-895/_pin-texts.json',
  JSON.stringify(items, null, 2),
);
for (const t of items.filter((t) =>
  /DRAFT|NON-NEGOTIABLE|Bill of Lading|Delivery|Shipper|Consignee|Notify|FRESA|PLMAA|As Agents|Received|By |For |Place and Date|PREPAID|COLLECT/i.test(
    t.str,
  ),
)) {
  console.log(String(t.y).padStart(6), String(t.x).padStart(6), JSON.stringify(t.str));
}
const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
let imgs = 0;
for (const fn of ops.fnArray) if (fn === OPS.paintImageXObject) imgs++;
console.log('images', imgs);
for (let i = 0; i < ops.fnArray.length; i++) {
  if (ops.fnArray[i] !== OPS.paintImageXObject) continue;
  for (let j = i - 1; j >= Math.max(0, i - 30); j--) {
    if (ops.fnArray[j] === OPS.transform) {
      const m = ops.argsArray[j];
      console.log('logo box', {
        x: +Number(m[4]).toFixed(1),
        y: +Number(m[5]).toFixed(1),
        width: +Math.abs(m[0]).toFixed(1),
        height: +Math.abs(m[3]).toFixed(1),
      });
      break;
    }
  }
}
const paths = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  if (ops.fnArray[i] !== OPS.constructPath) continue;
  const a = ops.argsArray[i];
  if (Array.isArray(a?.[1]) && a[1].length >= 4) paths.push(a[1]);
}
const uniq = new Set();
for (const p of paths) {
  for (const n of p) {
    const v = +Number(n).toFixed(1);
    if (v > 15 && v < 830) uniq.add(v);
  }
}
console.log('coords', [...uniq].sort((a, b) => a - b).join(','));
fs.writeFileSync(
  'reports/qa/fresa-multi-format/hbl-format63-895/_slots63.json',
  JSON.stringify(slots, null, 2),
);
fs.writeFileSync(
  'reports/qa/fresa-multi-format/hbl-format63-895/_face63.json',
  JSON.stringify(
    {
      pageCount: face?.pageCount,
      widthPt: face?.widthPt,
      heightPt: face?.heightPt,
      fieldSlots: face?.fieldSlots,
      lines: face?.pages?.[0]?.lines,
      texts: face?.pages?.[0]?.texts?.slice?.(0, 80),
    },
    null,
    2,
  ),
);
await doc.destroy();
