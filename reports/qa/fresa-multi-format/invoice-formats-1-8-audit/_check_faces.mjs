import fs from 'node:fs';
const s = fs.readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
for (const c of [
  'INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  'FG_INVOICE_FORMAT6_RPM_REF_691',
  'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
]) {
  console.log(c, s.includes(`"code":"${c}"`));
}
