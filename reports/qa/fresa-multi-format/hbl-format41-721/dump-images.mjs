import fs from 'fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const pinPath = 'reports/references/files/fg_hbl_format41_rpm_ref_721.pdf';
const bytes = new Uint8Array(fs.readFileSync(pinPath));
const doc = await getDocument({ data: bytes }).promise;
const page = await doc.getPage(1);
const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');

// Walk ops for image paints + current transform roughly via pdfjs common pattern
let images = 0;
for (let i = 0; i < ops.fnArray.length; i++) {
  const fn = ops.fnArray[i];
  if (fn === OPS.paintImageXObject || fn === OPS.paintJpegXObject) {
    images++;
    console.log('image op', i, ops.argsArray[i]);
  }
}
console.log('image ops', images);

// Also dump legal line widths
const content = await page.getTextContent();
for (const item of content.items) {
  if (!('str' in item) || !item.str) continue;
  if (/Received for|Lading continued|agents has signed|which being accomplished/i.test(item.str)) {
    const x = item.transform[4];
    const y = item.transform[5];
    const w = item.width;
    console.log({
      t: item.str,
      x: +x.toFixed(1),
      y: +y.toFixed(1),
      w: +w.toFixed(1),
      end: +(x + w).toFixed(1),
      s: +item.transform[0].toFixed(1),
    });
  }
}
await doc.destroy();
