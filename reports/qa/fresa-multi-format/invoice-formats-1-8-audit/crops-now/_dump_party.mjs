import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const codes = [
  'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
  'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE',
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE',
  'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
];

const keep = /Bill To|Client|Customer|Phone|GSTIN|Credit Term|TRN|Due Date|Consignee|Shipper|Narration|hafsaan|Hassan|Faisalabad|Line \/ Subline|PO No|12,000|Volume Weight|Total Amount|Credit/i;

for (const code of codes) {
  const data = new Uint8Array(
    fs.readFileSync(`reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-${code}.pdf`),
  );
  const doc = await getDocument({ data }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  console.log('\n====', code, '====');
  const rows = [];
  for (const item of content.items) {
    const s = String(item.str || '').trim();
    if (!s || !keep.test(s)) continue;
    rows.push({
      s,
      x: item.transform[4],
      y: item.transform[5],
    });
  }
  rows.sort((a, b) => b.y - a.y || a.x - b.x);
  for (const row of rows) {
    console.log(row.y.toFixed(1).padStart(7), row.x.toFixed(1).padStart(7), JSON.stringify(row.s));
  }
}
