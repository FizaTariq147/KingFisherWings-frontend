import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync } from 'fs';

async function grid(path) {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(path)) }).promise;
  const page = await doc.getPage(1);
  const ops = await page.getOperatorList();
  const stack = [[[1, 0, 0, 1, 0, 0]]];
  const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const mul = (a, b) => [
    a[0] * b[0] + a[1] * b[2],
    a[0] * b[1] + a[1] * b[3],
    a[2] * b[0] + a[3] * b[2],
    a[2] * b[1] + a[3] * b[3],
    a[4] * b[0] + a[5] * b[2] + b[4],
    a[4] * b[1] + a[5] * b[3] + b[5],
  ];
  const verts = [];
  const hors = [];
  let ctm = stack[0][0];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    const a = ops.argsArray[i] || [];
    if (fn === OPS.save) stack.push([ctm.slice()]);
    else if (fn === OPS.restore) {
      stack.pop();
      ctm = stack[stack.length - 1][0];
    } else if (fn === OPS.transform) {
      ctm = mul(a, ctm);
      stack[stack.length - 1][0] = ctm;
    } else if (fn === OPS.constructPath) {
      const opsCodes = a[0];
      const coords = a[1];
      let pi = 0;
      let cx = 0;
      let cy = 0;
      for (const code of opsCodes) {
        if (code === 13) {
          const [x, y] = apply(ctm, coords[pi], coords[pi + 1]);
          pi += 2;
          cx = x;
          cy = y;
        } else if (code === 14) {
          const [x, y] = apply(ctm, coords[pi], coords[pi + 1]);
          pi += 2;
          const dx = Math.abs(x - cx);
          const dy = Math.abs(y - cy);
          if (dx < 1.2 && dy > 8)
            verts.push({
              x: +((cx + x) / 2).toFixed(1),
              span: +dy.toFixed(1),
              y1: +Math.min(cy, y).toFixed(1),
              y2: +Math.max(cy, y).toFixed(1),
            });
          if (dy < 1.2 && dx > 8)
            hors.push({
              y: +((cy + y) / 2).toFixed(1),
              span: +dx.toFixed(1),
              x1: +Math.min(cx, x).toFixed(1),
              x2: +Math.max(cx, x).toFixed(1),
            });
          cx = x;
          cy = y;
        } else if (code === 18) {
          /* close */
        } else {
          /* ignore */
        }
      }
    }
  }
  await doc.destroy();
  return { verts, hors };
}

function uniqKey(lines, keyFn) {
  const m = new Map();
  for (const l of lines) {
    const k = keyFn(l);
    m.set(k, (m.get(k) || 0) + 1);
  }
  return m;
}

const pin = await grid('reports/references/files/hawb-draft-report-format-1.pdf');
const gen = await grid('tools/tmp-hawb-draft1/system-face-terms.pdf');

const pinH = uniqKey(
  pin.hors.filter((h) => h.span > 40),
  (h) => `${h.y}|${h.x1}|${h.x2}`,
);
const genH = uniqKey(
  gen.hors.filter((h) => h.span > 40),
  (h) => `${h.y}|${h.x1}|${h.x2}`,
);

console.log('Pin unique horiz count', pinH.size, 'Gen unique', genH.size);
console.log('Gen-only long horiz (possible invent):');
for (const [k, c] of [...genH.entries()].sort()) {
  if (!pinH.has(k) && k.includes('|20') || (!pinH.has(k) && parseFloat(k) > 20)) {
    const [y, x1, x2] = k.split('|').map(Number);
    if (!pinH.has(k) && Math.abs(x2 - x1) > 200) console.log('GEN-ONLY', y, x1, x2, 'x' + c);
  }
}
console.log('Pin-only long horiz (missing after wipe):');
for (const [k] of [...pinH.entries()].sort()) {
  if (!genH.has(k)) {
    const [y, x1, x2] = k.split('|').map(Number);
    if (Math.abs(x2 - x1) > 200) console.log('PIN-ONLY', y, x1, x2);
  }
}

// Outer box check
const bareLeft = gen.verts.filter((v) => Math.abs(v.x - 10.5) < 1.5 && v.span > 600);
const pinOuter = gen.verts.filter(
  (v) => (Math.abs(v.x - 20.5) < 1.5 || Math.abs(v.x - 574.5) < 1.5) && v.span > 600,
);
console.log('bareDraft outer long verts', bareLeft.length);
console.log('draft1 outer long verts', pinOuter.length, 'multiplicity sample', pinOuter.slice(0, 6));

// Check for invented bare draft top at 825.5
const inventTop = gen.hors.filter((h) => Math.abs(h.y - 825.5) < 1 && h.span > 400);
const inventBot = gen.hors.filter((h) => Math.abs(h.y - 49.5) < 1 && h.span > 400);
console.log('invented bare top 825.5', inventTop.length, inventTop);
console.log('invented bare bot 49.5', inventBot.length, inventBot);
const pinTop = pin.hors.filter((h) => Math.abs(h.y - 812.5) < 1 || Math.abs(h.y - 812) < 1);
const genTop = gen.hors.filter((h) => Math.abs(h.y - 812.5) < 1 || Math.abs(h.y - 812) < 1);
console.log('pin top ~812', pinTop.length, pinTop[0]);
console.log('gen top ~812', genTop.length, genTop[0]);
