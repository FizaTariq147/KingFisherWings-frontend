import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const PIN = 'reports/references/files/fg_hbl_format42_rpm_ref_745.pdf';
const data = new Uint8Array(fs.readFileSync(PIN));
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const content = await page.getTextContent();
const items = content.items
  .filter((i) => 'str' in i && i.str.trim())
  .map((i) => {
    const tr = i.transform;
    return {
      str: i.str,
      x: +tr[4].toFixed(1),
      y: +tr[5].toFixed(1),
      size: +Math.hypot(tr[0], tr[1]).toFixed(1),
      w: +(i.width || 0).toFixed(1),
    };
  })
  .sort((a, b) => b.y - a.y || a.x - b.x);

console.log('=== PIN letterhead + BL title (y>=740) ===');
for (const t of items.filter((t) => t.y >= 740)) {
  console.log(
    `y=${t.y.toFixed(1)} x=${t.x.toFixed(1)} s=${t.size} w=${t.w} end=${(t.x + t.w).toFixed(1)}  ${JSON.stringify(t.str)}`,
  );
}

// logo from CTM
const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
const names = Object.fromEntries(Object.entries(OPS).map(([k, v]) => [v, k]));
let ctm = [1, 0, 0, 1, 0, 0];
const stack = [];
function mul(a, b) {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}
for (let i = 0; i < ops.fnArray.length; i++) {
  const name = names[ops.fnArray[i]] || '';
  const args = ops.argsArray[i];
  if (name === 'save') stack.push(ctm.slice());
  if (name === 'restore') ctm = stack.pop() || ctm;
  if (name === 'transform') ctm = mul(ctm, args);
  if (name === 'paintImageXObject') {
    console.log('logo', {
      x: +ctm[4].toFixed(1),
      y: +ctm[5].toFixed(1),
      w: +ctm[0].toFixed(1),
      h: +ctm[3].toFixed(1),
    });
  }
}
await doc.destroy();
