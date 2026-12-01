/**
 * Compare pin face lines vs generated PDF vector paths (via pdfjs).
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

async function loadPdfJs() {
  try {
    return await import('pdfjs-dist/legacy/build/pdf.mjs');
  } catch {
    return await import('pdfjs-dist/build/pdf.mjs');
  }
}

function near(a, b, tol = 1.2) {
  return Math.abs(a - b) <= tol;
}

function pathHas(paths, a, b, c, tol = 1.2) {
  return paths.some((coords) => {
    const hit = (n) => coords.some((v) => near(v, n, tol));
    return hit(a) && hit(b) && hit(c);
  });
}

async function extractPaths(pdfBytes) {
  const pdfjs = await loadPdfJs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(pdfBytes) }).promise;
  const page = await doc.getPage(1);
  const ops = await page.getOperatorList();
  const paths = [];
  for (let i = 0; i < ops.fnArray.length; i++) {
    if (ops.fnArray[i] !== pdfjs.OPS.constructPath) continue;
    const args = ops.argsArray[i];
    if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
  }
  await doc.destroy();
  return paths;
}

const face = JSON.parse(
  fs.readFileSync('tools/tmp-hbl-queue/FG_HBL_FORMAT_20.face.json', 'utf8'),
);
const pinLines = face.pages[0].lines.map((L) => ({
  x1: L[0],
  y1: L[1],
  x2: L[2],
  y2: L[3],
  th: L[7],
}));

const genBytes = fs.readFileSync('tools/tmp-hbl-queue/FG_HBL_FORMAT_20.pdf');
const paths = await extractPaths(genBytes);

console.log('generated constructPath count', paths.length);

const critical = [
  { name: 'top H 770.5', a: 770.5, b: 20, c: 575 },
  { name: 'booking floor H 736.5', a: 736.5, b: 299, c: 575 },
  { name: 'consignee top H 697.5', a: 697.5, b: 20, c: 298 },
  { name: 'notify top H 622.5', a: 622.5, b: 20, c: 575 },
  { name: 'notify/routing H 544.5', a: 544.5, b: 20, c: 575 },
  { name: 'routing H 515.5', a: 515.5, b: 20, c: 575 },
  { name: 'routing H 487.5', a: 487.5, b: 21, c: 576 },
  { name: 'routing H 458.5', a: 458.5, b: 20, c: 575 },
  { name: 'charges top H 197.5', a: 197.5, b: 20, c: 575 },
  { name: 'date top H 169.5', a: 169.5, b: 20, c: 299 },
  { name: 'freight top H 141.5', a: 141.5, b: 20, c: 300 },
  { name: 'sig By H 120.5', a: 120.5, b: 329, c: 575 },
  { name: 'charges bottom H 112.5', a: 112.5, b: 20, c: 575 },
  { name: 'party|agent V 298.5', a: 298.5, b: 770, c: 458 },
  { name: 'place|signed V 299.5', a: 299.5, b: 225, c: 113 },
  { name: 'type|place V 159.5 lower', a: 159.5, b: 197, c: 113 },
  { name: 'booking|bl V 434.5', a: 434.5, b: 771, c: 737 },
  { name: 'routing V 159.5 upper', a: 159.5, b: 544, c: 460 },
];

for (const c of critical) {
  const ok = pathHas(paths, c.a, c.b, c.c);
  console.log(ok ? 'OK  ' : 'MISS', c.name);
}

// Also check if outer verticals exist at all
const hasOuterL = paths.some((coords) =>
  coords.some((v) => near(v, 20, 1)) &&
  coords.filter((v) => near(v, 20, 1)).length >= 1 &&
  Math.max(...coords) - Math.min(...coords) > 400,
);
console.log('rough outer presence check done');

// List pin lines missing from gen
console.log('\nPin lines missing from gen (±1.5):');
for (const L of pinLines) {
  const isH = Math.abs(L.y1 - L.y2) < 0.2;
  const a = isH ? L.y1 : L.x1;
  const b = isH ? L.x1 : Math.max(L.y1, L.y2);
  const c = isH ? L.x2 : Math.min(L.y1, L.y2);
  const ok = pathHas(paths, a, b, c, 1.5);
  if (!ok) {
    console.log(
      `  ${isH ? 'H' : 'V'} ${isH ? 'y' : 'x'}=${a} ${isH ? 'x' : 'y'}=${b}->${c}`,
    );
  }
}
