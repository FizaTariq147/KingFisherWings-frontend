import { readFileSync } from 'node:fs';

const src = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const json = src.slice(src.indexOf('=') + 1).replace(/;\s*$/, '');
const faces = JSON.parse(json);
for (const code of [
  'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
]) {
  const face = faces.find((item) => item.code === code);
  console.log('\n==', code);
  for (const rect of face.pages[0].rects || []) {
    const y = Number(rect[1]);
    if (y < 430 || y > 760) continue;
    console.log(
      `x=${Number(rect[0]).toFixed(1)} y=${y.toFixed(1)} w=${Number(rect[2]).toFixed(1)} h=${Number(rect[3]).toFixed(1)} rgb=${rect[4]},${rect[5]},${rect[6]} fill=${rect[7]}`,
    );
  }
}
