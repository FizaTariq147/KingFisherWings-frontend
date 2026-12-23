import { readFileSync } from 'node:fs';
import { MEASURED_OFFICIAL_FACES } from '../../../../src/features/reports/templates/official/measuredFaces.generated.ts';

const codes = [
  'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
  'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE',
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE',
  'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
];
for (const code of codes) {
  const face = MEASURED_OFFICIAL_FACES.find((item) => item.code === code);
  const texts = face.pages[0].texts
    .filter((run) => (run[2] || 0) > 620)
    .map((run) => `${String(run[0]).trim()} @${run[1]},${run[2]} s${run[3]}`);
  console.log('\n==', code);
  console.log(texts.join('\n'));
}
void readFileSync;
