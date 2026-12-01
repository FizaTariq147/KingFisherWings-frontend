import fs from 'fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const data = new Uint8Array(
  fs.readFileSync('reports/references/files/fg_hbl_format63_rpm_ref_895.pdf'),
);
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const c = await page.getTextContent();
const items = c.items
  .filter((i) => i.str)
  .map((i) => ({ str: i.str, x: +i.transform[4].toFixed(1), y: +i.transform[5].toFixed(1) }));

console.log('--- y>760 ---');
for (const t of items.filter((t) => t.y > 760).sort((a, b) => b.y - a.y || a.x - b.x)) {
  console.log(t.y, t.x, JSON.stringify(t.str));
}
console.log('--- agent 550-620 ---');
for (const t of items
  .filter((t) => t.y >= 550 && t.y <= 620 && t.x > 300)
  .sort((a, b) => b.y - a.y || a.x - b.x)) {
  console.log(t.y, t.x, JSON.stringify(t.str));
}
console.log('--- legal/sig y<200 x>190 ---');
for (const t of items
  .filter((t) => t.y < 200 && t.x > 190)
  .sort((a, b) => b.y - a.y || a.x - b.x)) {
  console.log(t.y, t.x, JSON.stringify(t.str));
}
console.log('--- legal left y 100-160 ---');
for (const t of items
  .filter((t) => t.y >= 100 && t.y <= 160 && t.x < 320)
  .sort((a, b) => b.y - a.y || a.x - b.x)) {
  console.log(t.y, t.x, JSON.stringify(t.str));
}
const face = JSON.parse(
  fs.readFileSync('reports/qa/fresa-multi-format/hbl-format63-895/_face63.json', 'utf8'),
);
console.log('lines', JSON.stringify(face.lines));
await doc.destroy();
