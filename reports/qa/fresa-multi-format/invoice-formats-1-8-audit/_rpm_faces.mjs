import { readFileSync } from 'node:fs';
const src = readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const codes = [
  'LAND_FREIGHT_TRANSPORTATION_INVOICE_RPM_REF_525',
  'SIMPLE_INVOICE_RPM_REF_325',
  'STANDARD_INVOICE_RPM_REF_79',
  'STANDARD_INVOICE_FCY_RPM_REF_486',
  'STANDARD_INVOICE_KAMPALA_RPM_REF_879',
  'STANDARD_INVOICEUSA_RPM_REF_412',
  'SUMMARY_INVOICE_RPM_REF_202',
  'WAREHOUSE_INVOICE_RPM_REF_201',
  'PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES',
];
for (const code of codes) {
  const i = src.indexOf(`"code":"${code}"`);
  if (i < 0) {
    console.log(code, 'NO_FACE');
    continue;
  }
  const slice = src.slice(i, i + 220);
  const name = slice.match(/"name":"([^"]+)"/);
  const family = slice.match(/"family":"([^"]+)"/);
  console.log(code, name?.[1], family?.[1]);
}
