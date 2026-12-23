import fs from 'node:fs';

const src = fs.readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const json = src.slice(src.indexOf('=') + 1).replace(/;\s*$/, '');
const faces = JSON.parse(json);
for (const code of [
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
]) {
  const face = faces.find((item) => item.code === code);
  console.log('==', code, 'rot', face.rotateDeg);
  for (const run of face.pages[0].texts) {
    const text = String(run[0] || '');
    if (/INR|Total Amount|Charges|FREIGHT|Charge Description|Ocean|Volume/i.test(text)) {
      console.log(run[1], run[2], text);
    }
  }
}
