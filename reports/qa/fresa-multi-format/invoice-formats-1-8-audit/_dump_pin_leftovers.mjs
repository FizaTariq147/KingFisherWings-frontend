import fs from 'node:fs';

const src = fs.readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const json = src.slice(src.indexOf('=') + 1).replace(/;\s*$/, '');
const faces = JSON.parse(json);
for (const code of [
  'INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA',
  'INVOICE_REPORT_FORMAT_14_INVOICE',
  'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE',
  'INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
]) {
  const face = faces.find((item) => item.code === code);
  console.log('==', code);
  if (!face) {
    console.log('missing face');
    continue;
  }
  for (const run of face.pages[0].texts) {
    const text = String(run[0] || '');
    if (/CASH|FCL|PREPAID|ORIGINAL|LCL|776|15,800|Office|CHROMPET|DUBAI|Eight Hundred|Rupee Fifteen|FREIGHT|computer/i.test(text)) {
      console.log(run[1], run[2], text);
    }
  }
}
