import { readFileSync, writeFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const files = [
  ['f2', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf'],
  ['f3', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf'],
  ['f4', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE.pdf'],
  ['f5', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf'],
  ['f7', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf'],
  ['f8', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf'],
];
const keep = /Tax|Amount|12,000|Remarks|Narration|Reference|Payment|All bank|Telex|Please use|CUD89304|FCIU828705|Container|Terms|Address|Ocean|AED|Currency|Charge|Total|Dirham|Office/i;
let out = '';
for (const [tag, file] of files) {
  const data = new Uint8Array(readFileSync(file));
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  out += `\n==== ${tag} rot=${page.rotate}\n`;
  const items = content.items
    .filter((i) => i && 'str' in i && keep.test(String(i.str)))
    .map((i) => ({
      str: String(i.str).slice(0, 70),
      x: Number(i.transform[4] || 0),
      y: Number(i.transform[5] || 0),
    }))
    .sort((a, b) => b.y - a.y || a.x - b.x);
  for (const item of items) {
    out += `${item.str.padEnd(70)} x=${item.x.toFixed(1)} y=${item.y.toFixed(1)}\n`;
  }
  await doc.destroy();
}
writeFileSync('_dump_live_xy.txt', out);
console.log('wrote', out.length);
