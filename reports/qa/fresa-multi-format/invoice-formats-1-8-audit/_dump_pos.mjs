import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync } from 'fs';

const doc = await getDocument({
  data: new Uint8Array(
    readFileSync(
      'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf',
    ),
  ),
}).promise;
const page = await doc.getPage(1);
const vp = page.getViewport({ scale: 1 });
console.log('page', vp.width, vp.height, 'rot', page.rotate);
const c = await page.getTextContent();
for (const i of c.items) {
  const s = String(i.str || '').trim();
  if (!s) continue;
  if (/Taxable|Non|FCY|Total Amount|Qty/.test(s)) {
    console.log(i.transform[4].toFixed(1), i.transform[5].toFixed(1), JSON.stringify(s));
  }
}
await doc.destroy();
