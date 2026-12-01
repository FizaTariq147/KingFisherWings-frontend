import fs from 'fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const data = new Uint8Array(
  fs.readFileSync('reports/references/files/fg_hbl_format61_rpm_ref_887.pdf'),
);
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
for (let i = 0; i < ops.fnArray.length; i++) {
  if (ops.fnArray[i] !== OPS.paintImageXObject) continue;
  for (let j = i - 1; j >= Math.max(0, i - 30); j--) {
    if (ops.fnArray[j] === OPS.transform) {
      const m = ops.argsArray[j];
      console.log('image transform a,b,c,d,e,f', m.map((n) => +Number(n).toFixed(2)));
      // For drawn images: width≈|a|, height≈|d|, x=e, y=f when upright
      console.log('logo box guess', {
        x: +Number(m[4]).toFixed(1),
        y: +Number(m[5]).toFixed(1),
        width: +Math.abs(m[0]).toFixed(1),
        height: +Math.abs(m[3]).toFixed(1),
      });
      break;
    }
  }
}
const c = await page.getTextContent();
const items = c.items
  .filter((i) => i.str)
  .map((i) => ({ str: i.str, x: +i.transform[4].toFixed(1), y: +i.transform[5].toFixed(1) }));
console.log(
  'ref band',
  items.filter((t) => t.y >= 740 && t.y <= 770 && t.x > 280),
);
console.log(
  'sig-ish',
  items.filter((t) => /For |By |Signed|Authorised|AS AGENT|Carrier|FRESA DEMO INDIA/i.test(t.str)),
);
console.log(
  'all x>300 y 40-160',
  items.filter((t) => t.x > 300 && t.y >= 40 && t.y <= 160),
);
console.log(
  'title stack',
  items.filter((t) => t.x > 290 && t.y > 745 && t.y < 790),
);
await doc.destroy();
