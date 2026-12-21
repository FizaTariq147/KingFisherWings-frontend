import { readFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const files = [
  ['f3', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf'],
  ['f4', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE.pdf'],
  ['f5', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf'],
  ['f8', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf'],
];
const want =
  /Payment shall|All bank|Zoyan|ACCOUNT|SWIFT|ROUTING|Remarks|Charges|Charge Description|Terms|Dirhams|Total No|Ocean Freight|QuickParcel|ETA|XP1|CEXP/i;

for (const [tag, file] of files) {
  const data = new Uint8Array(readFileSync(file));
  const doc = await getDocument({ data, disableFontFace: true }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  console.log('\n==', tag);
  for (const item of content.items) {
    if (!item.str || !want.test(item.str)) continue;
    const t = item.transform;
    console.log(
      `${JSON.stringify(item.str).slice(0, 70)} x=${t[4].toFixed(1)} y=${t[5].toFixed(1)}`,
    );
  }
  await doc.destroy();
}
