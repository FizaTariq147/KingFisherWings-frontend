/**
 * Extract vector lines from the pinned Fresa PDF via pdfjs operator list.
 */
import fs from 'node:fs';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';

const PIN = 'reports/references/files/fg_hbl_format25_rpm_ref_643.pdf';
const bytes = new Uint8Array(fs.readFileSync(PIN));
const doc = await getDocument({ data: bytes }).promise;
const page = await doc.getPage(1);
const ops = await page.getOperatorList();
const viewport = page.getViewport({ scale: 1 });
console.log('viewport', viewport.width, viewport.height);

const paths = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  if (ops.fnArray[i] !== OPS.constructPath) continue;
  const args = ops.argsArray[i];
  // args: [ops, coords] or similar
  paths.push(args);
}
console.log('constructPath count', paths.length);

// Also text positions for booking/bl
const content = await page.getTextContent();
const items = content.items
  .filter((it) => 'str' in it && it.str)
  .map((it) => {
    const t = it.transform;
    return { str: it.str, x: t[4], y: t[5], size: Math.abs(t[3] || t[0] || 0) };
  });
const key = items.filter((t) =>
  /BOOKING|BILL OF|B\/EXP|PLMAA|DELIVERY|FRESA DEMO|Printed|PLACE AND DATE|DRAFT|WEIGHT|MEASUREMENT|TEL:/i.test(
    t.str,
  ),
);
console.log('\n=== KEY TEXT (pdfjs) ===');
for (const t of key.sort((a, b) => b.y - a.y || a.x - b.x)) {
  console.log(`${t.x.toFixed(1)},${t.y.toFixed(1)} s=${t.size.toFixed(1)} "${t.str}"`);
}

// Image count
const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
console.log('\nimage paint ops', imageOps);

await doc.destroy();
