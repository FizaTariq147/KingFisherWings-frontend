import { readFileSync } from 'node:fs';

const src = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const faces = JSON.parse(src.slice(src.indexOf('=') + 1).replace(/;\s*$/, ''));
for (const code of [
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
  'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
]) {
  const face = faces.find((item) => item.code === code);
  console.log('\n', code);
  for (const run of face.pages[0].texts) {
    const t = String(run[0] || '').trim();
    if (/^(Terms|Remarks|Charges|Charge Description|Container)/i.test(t)) {
      console.log(t, run[1], run[2]);
    }
  }
}
