import fs from 'node:fs';

const s = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const marker = '"code":"INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA"';
const i = s.indexOf(marker);
if (i < 0) {
  console.error('NOT FOUND');
  process.exit(1);
}
let start = s.lastIndexOf('{', i);
let depth = 0;
let end = start;
for (let p = start; p < s.length; p++) {
  const ch = s[p];
  if (ch === '{') depth++;
  else if (ch === '}') {
    depth--;
    if (depth === 0) {
      end = p + 1;
      break;
    }
  }
}
const obj = JSON.parse(s.slice(start, end));
const summary = {
  code: obj.code,
  name: obj.name,
  family: obj.family,
  referenceFile: obj.referenceFile,
  samplePdfUrl: obj.samplePdfUrl,
  pageCount: obj.pageCount,
  widthPt: obj.widthPt,
  heightPt: obj.heightPt,
  rotateDeg: obj.rotateDeg ?? 0,
  branding: obj.branding,
  fieldSlots: obj.fieldSlots,
  fieldSlotCount: obj.fieldSlots.length,
  textCount: obj.pages[0]?.texts?.length,
};
fs.writeFileSync('tools/tmp-fmt1-face-summary.json', JSON.stringify(summary, null, 2));
const labels =
  /^(Bill|Invoice|Date|Due|Shipper|Consignee|Job|Narration|ETD|ETA|Client|HBL|Shipment)/i;
const hits = (obj.pages[0].texts || []).filter((t) => labels.test(String(t[0] || '')));
fs.writeFileSync('tools/tmp-fmt1-pin-labels.json', JSON.stringify(hits, null, 2));
console.log('slots', obj.fieldSlots.length, 'labels', hits.length);
console.log(JSON.stringify(obj.fieldSlots, null, 2));
