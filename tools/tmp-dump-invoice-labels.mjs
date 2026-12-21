import { readFileSync } from 'node:fs';

const src = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const json = src.slice(src.indexOf('=') + 1).replace(/;\s*$/, '');
const faces = JSON.parse(json);
const codes = [
  'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
  'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE',
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
];
for (const code of codes) {
  const face = faces.find((item) => item.code === code);
  console.log('\n==', code);
  const texts = face.pages[0].texts || [];
  for (const run of texts) {
    const raw = String(run[0] || '').trim();
    if (
      !/^(Terms|Remarks|Container|Type|No\.|Pack|G\.|Gross|Volume|Unit|V\.|C\.|Only|Dirham|Rupee|XP1|Vessel|Voyage|Charge|Amount|Qty|Curr|Ex|FCY|Total|SAC|Tax)/i.test(
        raw,
      ) &&
      !/Only$/i.test(raw) &&
      !/^XP/i.test(raw)
    ) {
      continue;
    }
    console.log(
      `${raw.slice(0, 56).padEnd(56)} x=${Number(run[1]).toFixed(1).padStart(6)} y=${Number(run[2]).toFixed(1).padStart(6)} s=${run[3]}`,
    );
  }
}
