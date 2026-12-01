import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const PIN = 'reports/references/files/fg_hbl_format47_rpm_ref_785.pdf';
const OUT = 'reports/qa/fresa-multi-format/hbl-format47-785';
const CODE = 'HBL_DRAFT_REPORT_FORMAT_47';
fs.mkdirSync(OUT, { recursive: true });

function extractObject(file, code) {
  const t = fs.readFileSync(file, 'utf8');
  const key = `"code":"${code}"`;
  const i = t.indexOf(key);
  if (i < 0) throw new Error(`not found: ${code}`);
  let start = i;
  while (start > 0 && t[start] !== '{') start -= 1;
  let depth = 0;
  let end = start;
  for (let j = start; j < t.length; j += 1) {
    if (t[j] === '{') depth += 1;
    else if (t[j] === '}') {
      depth -= 1;
      if (depth === 0) {
        end = j + 1;
        break;
      }
    }
  }
  return JSON.parse(t.slice(start, end));
}

const data = new Uint8Array(fs.readFileSync(PIN));
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const viewport = page.getViewport({ scale: 1 });
const lines = [`page ${viewport.width} ${viewport.height} pages ${doc.numPages}`];

const content = await page.getTextContent();
const items = content.items
  .filter((i) => 'str' in i && i.str)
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
lines.push('--- all texts ---');
for (const t of items) {
  lines.push(
    `${t.y.toFixed(1).padStart(6)} ${t.x.toFixed(1).padStart(6)} s=${String(t.size).padStart(4)}  ${JSON.stringify(t.str)}`,
  );
}

const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
const hs = [];
const vs = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  if (ops.fnArray[i] !== OPS.constructPath) continue;
  const args = ops.argsArray[i];
  if (!Array.isArray(args?.[1]) || args[1].length < 4) continue;
  const coords = args[1].map((n) => +Number(n).toFixed(1));
  for (let j = 0; j + 3 < coords.length; j += 2) {
    const x1 = coords[j];
    const y1 = coords[j + 1];
    const x2 = coords[j + 2];
    const y2 = coords[j + 3];
    if (x1 == null || y1 == null || x2 == null || y2 == null) continue;
    if (Math.abs(y1 - y2) < 0.6 && Math.abs(x1 - x2) > 2) {
      hs.push({ y: y1, x1: Math.min(x1, x2), x2: Math.max(x1, x2) });
    } else if (Math.abs(x1 - x2) < 0.6 && Math.abs(y1 - y2) > 2) {
      vs.push({ x: x1, y1: Math.min(y1, y2), y2: Math.max(y1, y2) });
    }
  }
}
hs.sort((a, b) => b.y - a.y);
vs.sort((a, b) => a.x - b.x || b.y2 - a.y2);
lines.push('--- H ---');
for (const l of hs) lines.push(`H y=${l.y.toFixed(1)} x=${l.x1.toFixed(1)}-${l.x2.toFixed(1)}`);
lines.push('--- V ---');
for (const l of vs) lines.push(`V x=${l.x.toFixed(1)} y=${l.y1.toFixed(1)}-${l.y2.toFixed(1)}`);

let cur = [1, 0, 0, 1, 0, 0];
const stack = [];
const images = [];
for (let i = 0; i < ops.fnArray.length; i++) {
  const fn = ops.fnArray[i];
  const args = ops.argsArray[i];
  if (fn === OPS.save) stack.push(cur.slice());
  else if (fn === OPS.restore) cur = stack.pop() || cur;
  else if (fn === OPS.transform) {
    const [a, b, c, d, e, f] = args;
    const [a0, b0, c0, d0, e0, f0] = cur;
    cur = [
      a0 * a + c0 * b,
      b0 * a + d0 * b,
      a0 * c + c0 * d,
      b0 * c + d0 * d,
      a0 * e + c0 * f + e0,
      b0 * e + d0 * f + f0,
    ];
  } else if (
    fn === OPS.paintImageXObject ||
    fn === OPS.paintInlineImageXObject ||
    fn === OPS.paintImageMaskXObject
  ) {
    images.push({
      w: +Math.abs(cur[0]).toFixed(2),
      h: +Math.abs(cur[3]).toFixed(2),
      x: +cur[4].toFixed(2),
      y: +cur[5].toFixed(2),
    });
  }
}
lines.push('--- images ---');
lines.push(JSON.stringify(images, null, 2));
fs.writeFileSync(`${OUT}/_hbl47-pin-dump.txt`, lines.join('\n'));

const face = extractObject(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  CODE,
);
const slots = extractObject(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  CODE,
);
const faceOut = {
  code: face.code,
  pageCount: face.pageCount,
  widthPt: face.widthPt,
  heightPt: face.heightPt,
  branding: face.branding,
  fieldSlots: face.fieldSlots,
  slots,
};
fs.writeFileSync(`${OUT}/_hbl47-face-dump.txt`, JSON.stringify(faceOut, null, 2));
console.log('page', viewport.width, viewport.height, 'imgs', images.length);
console.log(JSON.stringify(faceOut, null, 2));
console.log('top texts:');
for (const t of items.filter((t) => t.y >= 700 || t.y <= 120 || /Delivery|DRAFT|B\/L|Received|By |Agent/i.test(t.str))) {
  console.log(`${t.y} ${t.x} s=${t.size} ${JSON.stringify(t.str)}`);
}
await doc.destroy();
