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

const code = 'HBL_DRAFT_REPORT_FORMAT_61';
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
console.log('addressLines', JSON.stringify(slots?.addressLines));
console.log('issuer', JSON.stringify(slots?.issuerCompany));
console.log('signatureBy', JSON.stringify(slots?.signatureBy));
console.log('footer', JSON.stringify(slots?.footer));
console.log('line count', face?.pages?.[0]?.lines?.length);

const data = new Uint8Array(
  fs.readFileSync('reports/references/files/fg_hbl_format61_rpm_ref_887.pdf'),
);
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const c = await page.getTextContent();
const items = c.items
  .filter((i) => i.str)
  .map((i) => ({ str: i.str, x: +i.transform[4].toFixed(1), y: +i.transform[5].toFixed(1) }));
console.log('--- y>740 ---');
for (const t of items.filter((t) => t.y > 740).sort((a, b) => b.y - a.y || a.x - b.x)) {
  console.log(t.y, t.x, JSON.stringify(t.str));
}
console.log('--- agent 540-620 ---');
for (const t of items
  .filter((t) => t.y >= 540 && t.y <= 620 && t.x > 280)
  .sort((a, b) => b.y - a.y || a.x - b.x)) {
  console.log(t.y, t.x, JSON.stringify(t.str));
}
console.log('--- footer y<140 ---');
for (const t of items.filter((t) => t.y < 140).sort((a, b) => b.y - a.y || a.x - b.x)) {
  console.log(t.y, t.x, JSON.stringify(t.str));
}
const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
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
  'reports/qa/fresa-multi-format/hbl-format61-887/_face61.json',
  JSON.stringify(
    {
      pageCount: face?.pageCount,
      widthPt: face?.widthPt,
      heightPt: face?.heightPt,
      fieldSlots: face?.fieldSlots,
      lines: face?.pages?.[0]?.lines,
      keyTexts: face?.pages?.[0]?.texts?.filter((t) =>
        /DRAFT|Bill of Lading|Delivery|Consignor|Consignee|Notify|LAW|Place and Date|For |By |FRESA|PLMAA/i.test(
          String(t[0] || ''),
        ),
      ),
    },
    null,
    2,
  ),
);
fs.writeFileSync(
  'reports/qa/fresa-multi-format/hbl-format61-887/_slots61.json',
  JSON.stringify(slots, null, 2),
);
await doc.destroy();
