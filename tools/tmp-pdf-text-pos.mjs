import { readFileSync, writeFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const files = [
  ['f2', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf'],
  ['f3', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf'],
  ['f4', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE.pdf'],
  ['f5', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf'],
  ['f7', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf'],
  ['f8', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf'],
  ['f1', 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf'],
];

const want =
  /ACCOUNT|SWIFT|WIRE TRANSFER|ACH\/|Beneficiary|JOB\/FE|FEC128932|LIBRA|XYZ98630|Invoice No|Qty|Amount \/ Qty|NSA\.JEA|PLMAAJEA|SHIPMENT FROM|DATE 14|128 \/ 12|Master Number|Number of Packs|Weight in|House No|Currency|AED|QuickParcel|Zoyan|olivia|\+971541|Consignee|Notify|Remarks|Narration|ELECTRONIC|Dubai, AE|Recipient/i;

const out = [];
for (const [tag, file] of files) {
  const data = new Uint8Array(readFileSync(file));
  const doc = await getDocument({ data, disableFontFace: true }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  out.push(`\n== ${tag} rotate ${page.rotate} view ${page.view.join(',')}`);
  for (const item of content.items) {
    if (!item.str || !want.test(item.str)) continue;
    const t = item.transform;
    out.push(
      `${JSON.stringify(item.str)} x=${t[4].toFixed(1)} y=${t[5].toFixed(1)} w=${(item.width || 0).toFixed(1)} h=${(item.height || 0).toFixed(1)}`,
    );
  }
}
writeFileSync(
  'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/live10-pos.txt',
  out.join('\n'),
);
console.log('wrote', out.length);
