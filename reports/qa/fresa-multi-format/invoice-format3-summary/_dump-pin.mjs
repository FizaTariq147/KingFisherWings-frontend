import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const OUT = 'reports/qa/fresa-multi-format/invoice-format3-summary';
const buf = fs.readFileSync(`${OUT}/invoice-report-format-3-summary-invoice.pdf`);
const doc = await getDocument({ data: new Uint8Array(buf) }).promise;
const page = await doc.getPage(1);
const vp = page.getViewport({ scale: 1 });
console.log({ rotate: page.rotate, width: vp.width, height: vp.height, view: page.view });
const content = await page.getTextContent();
const items = content.items
  .filter((i) => i.str && String(i.str).trim())
  .map((i) => ({
    str: String(i.str),
    x: +Number(i.transform[4]).toFixed(1),
    y: +Number(i.transform[5]).toFixed(1),
    s: +Math.abs(
      Number(i.transform[0] || i.transform[3] || i.transform[1] || i.transform[2] || 0),
    ).toFixed(1),
    w: +Number(i.width || 0).toFixed(1),
  }));
fs.writeFileSync(`${OUT}/_pin-texts.json`, JSON.stringify(items, null, 2));
console.log('texts', items.length);
for (const t of items.filter((i) =>
  /TAX INVOICE|Bill To|Narration|Bank|SWIFT|Collection|Zoyan|FRESA|YOUR COMPANY|473A|overlap|ELECTRONIC|Terms|Dirham/i.test(
    i.str,
  ),
)) {
  console.log(JSON.stringify(t));
}
await doc.destroy();
