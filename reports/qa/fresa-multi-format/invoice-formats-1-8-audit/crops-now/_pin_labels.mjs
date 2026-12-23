import fs from 'node:fs';

const text = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const start = text.indexOf('= [') + 2;
const faces = JSON.parse(text.slice(start, text.lastIndexOf(']') + 1));
const want = new Set([
  'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
  'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE',
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE',
  'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
]);
const re = /Phone|GSTIN|Credit Term|TRN|Line \/ Subline|PO No|^Customer$|Bill To|Client/i;
for (const face of faces) {
  if (!want.has(face.code)) continue;
  console.log('====', face.code);
  for (const run of face.pages[0].texts) {
    const label = String(run[0] || '');
    if (re.test(label)) {
      console.log(JSON.stringify(label), run[1], run[2], run[3]);
    }
  }
}
