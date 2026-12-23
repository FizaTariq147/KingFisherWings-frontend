import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

async function dump(code, minY, maxY) {
  const data = new Uint8Array(
    fs.readFileSync(`reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-${code}.pdf`),
  );
  const doc = await getDocument({ data }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  console.log('\n====', code, minY, maxY, '====');
  const rows = [];
  for (const item of content.items) {
    const s = String(item.str || '').trim();
    if (!s) continue;
    const x = item.transform[4];
    const y = item.transform[5];
    if (y < minY || y > maxY) continue;
    rows.push({ s, x, y });
  }
  rows.sort((a, b) => b.y - a.y || a.x - b.x);
  for (const row of rows) {
    console.log(row.y.toFixed(1).padStart(7), row.x.toFixed(1).padStart(7), JSON.stringify(row.s));
  }
}

await dump('INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA', 520, 580);
await dump('INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA', 470, 520);
await dump('INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA', 210, 250);
await dump('INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE', 500, 530);
await dump('INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC', 360, 400);
await dump('INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA', 530, 575);
await dump('INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE', 280, 360);
