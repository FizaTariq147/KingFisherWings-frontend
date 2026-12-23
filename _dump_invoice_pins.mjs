import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const marker = 'MEASURED_OFFICIAL_FACES: OfficialMeasuredFace[] = ';
const start = src.indexOf(marker) + marker.length;
const faces = JSON.parse(src.slice(start).trim().replace(/;?\s*$/, ''));
const codes = [
  'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
  'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE',
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE',
  'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
];
let out = '';
for (const code of codes) {
  const face = faces.find((f) => f.code === code);
  if (!face) {
    out += `\nMISSING ${code}\n`;
    continue;
  }
  const page = face.pages[0];
  out += `\n==== ${code} rot=${face.rotateDeg || 0} ${face.widthPt}x${face.heightPt} keys=${Object.keys(page).join(',')}\n`;
  const texts = (page.texts || [])
    .filter((run) =>
      /Charges|Charge|Currency|Amount|Tax|VAT|Total|Payment|All bank|Telex|Please use|Reference|Remarks|Narration|Address|Container|Taxable|SGST|CGST|Qty|Cur\.|Ex\.Rate|Office/i.test(
        String(run[0] || ''),
      ),
    )
    .sort((a, b) => (b[2] || 0) - (a[2] || 0) || (a[1] || 0) - (b[1] || 0));
  for (const run of texts) {
    out += `${String(run[0]).slice(0, 78).padEnd(78)} x=${Number(run[1]).toFixed(1)} y=${Number(run[2]).toFixed(1)} s=${run[3]}\n`;
  }
}
writeFileSync('_dump_invoice_pins.txt', out);
console.log('wrote', out.length);
