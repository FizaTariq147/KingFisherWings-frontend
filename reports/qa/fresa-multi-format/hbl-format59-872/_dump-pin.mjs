import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const PIN = 'reports/references/files/fg_hbl_format59_rpm_ref_872.pdf';
const bytes = new Uint8Array(fs.readFileSync(PIN));
const doc = await getDocument({ data: bytes }).promise;
console.log('pages', doc.numPages);
for (let p = 1; p <= Math.min(doc.numPages, 2); p++) {
  const page = await doc.getPage(p);
  const viewport = page.getViewport({ scale: 1 });
  console.log(`\n=== page ${p} ${viewport.width}x${viewport.height} ===`);
  const content = await page.getTextContent();
  const items = content.items
    .filter((i) => 'str' in i && i.str)
    .map((i) => {
      const tr = i.transform;
      return { str: i.str, x: tr[4], y: tr[5], s: i.height || tr[0] || 0 };
    })
    .sort((a, b) => b.y - a.y || a.x - b.x);
  console.log('--- texts ---');
  for (const t of items) {
    console.log(
      String(t.y.toFixed(1)).padStart(8),
      String(t.x.toFixed(1)).padStart(7),
      `s=${String(t.s.toFixed(0)).padStart(4)}`,
      JSON.stringify(t.str),
    );
  }
  if (p === 1) {
    const ops = await page.getOperatorList();
    const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const hs = [];
    const vs = [];
    for (let i = 0; i < ops.fnArray.length; i++) {
      if (ops.fnArray[i] !== OPS.constructPath) continue;
      const args = ops.argsArray[i];
      const coords = args?.[1];
      if (!Array.isArray(coords) || coords.length < 4) continue;
      const [x1, y1, x2, y2] = coords;
      if (Math.abs(y1 - y2) < 0.6 && Math.abs(x1 - x2) > 5) {
        hs.push({
          y: +y1.toFixed(1),
          x1: +Math.min(x1, x2).toFixed(1),
          x2: +Math.max(x1, x2).toFixed(1),
        });
      } else if (Math.abs(x1 - x2) < 0.6 && Math.abs(y1 - y2) > 5) {
        vs.push({
          x: +x1.toFixed(1),
          y1: +Math.min(y1, y2).toFixed(1),
          y2: +Math.max(y1, y2).toFixed(1),
        });
      }
    }
    const uniq = (arr, key) => {
      const seen = new Set();
      return arr.filter((r) => {
        const k = key(r);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    };
    console.log('--- H ---');
    for (const h of uniq(hs, (r) => `${r.y}|${r.x1}|${r.x2}`).sort((a, b) => b.y - a.y)) {
      console.log(`H y=${h.y} x=${h.x1}-${h.x2}`);
    }
    console.log('--- V ---');
    for (const v of uniq(vs, (r) => `${r.x}|${r.y1}|${r.y2}`).sort((a, b) => a.x - b.x)) {
      console.log(`V x=${v.x} y=${v.y1}-${v.y2}`);
    }
    const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
    console.log('--- images ops ---', imageOps);
    console.log('census logo hint: 386,705 101.5x49');
  }
}
await doc.destroy();
