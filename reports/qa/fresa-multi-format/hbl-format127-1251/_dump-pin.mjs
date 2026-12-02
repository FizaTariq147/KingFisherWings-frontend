import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../../..');
const OUT = path.join(ROOT, 'reports/qa/fresa-multi-format/hbl-format127-1251');
const PIN = path.join(ROOT, 'reports/references/files/fg_hbl_format127_rpm_ref_1251.pdf');
fs.mkdirSync(OUT, { recursive: true });

function extractObject(src, code) {
  const marker = `"code":"${code}"`;
  const i = src.indexOf(marker);
  if (i < 0) return null;
  let start = i;
  while (start > 0 && src[start] !== '{') start -= 1;
  let depth = 0;
  for (let j = start; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(src.slice(start, j + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

const CODE = 'HBL_DRAFT_REPORT_FORMAT_127';
const face = extractObject(
  fs.readFileSync(path.join(ROOT, 'src/features/reports/templates/official/measuredFaces.generated.ts'), 'utf8'),
  CODE,
);
const slots = extractObject(
  fs.readFileSync(path.join(ROOT, 'src/features/reports/templates/official/brandingSlots.generated.ts'), 'utf8'),
  CODE,
);
fs.writeFileSync(path.join(OUT, '_face127.json'), JSON.stringify(face, null, 2));
fs.writeFileSync(path.join(OUT, '_slots127.json'), JSON.stringify(slots, null, 2));
console.log('measured face', face ? `${face.pageCount}p ${face.widthPt}x${face.heightPt}` : 'MISSING');
console.log('branding slots', slots ? 'found' : 'MISSING');

const data = new Uint8Array(fs.readFileSync(PIN));
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const viewport = page.getViewport({ scale: 1 });
const pageSize = { widthPt: viewport.width, heightPt: viewport.height, pageCount: doc.numPages };

const content = await page.getTextContent();
const texts = content.items
  .filter((i) => 'str' in i && i.str)
  .map((i) => {
    const tr = i.transform;
    return {
      str: String(i.str),
      x: +Number(tr[4]).toFixed(1),
      y: +Number(tr[5]).toFixed(1),
      w: +Number(i.width || 0).toFixed(1),
      size: +Math.abs(Number(tr[3] || tr[0] || 0)).toFixed(1),
      font: i.fontName || '',
    };
  });
fs.writeFileSync(path.join(OUT, '_pin-texts-p1.json'), JSON.stringify(texts, null, 2));

const ops = await page.getOperatorList();
const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');

let strokeRGB = null;
let fillRGB = null;
const strokeColorCounts = new Map();
const fillColorCounts = new Map();
const recordColor = (map, rgb) => {
  if (!rgb) return;
  const key = `${rgb.r},${rgb.g},${rgb.b}`;
  map.set(key, (map.get(key) || 0) + 1);
};

const segs = [];
const rects = [];
let ctm = [1, 0, 0, 1, 0, 0];
const stack = [];
const imgs = [];

for (let i = 0; i < ops.fnArray.length; i++) {
  const fn = ops.fnArray[i];
  const args = ops.argsArray[i];

  if (fn === OPS.setStrokeRGBColor && args?.length >= 3) {
    strokeRGB = { r: args[0], g: args[1], b: args[2] };
    recordColor(strokeColorCounts, strokeRGB);
  } else if (fn === OPS.setFillRGBColor && args?.length >= 3) {
    fillRGB = { r: args[0], g: args[1], b: args[2] };
    recordColor(fillColorCounts, fillRGB);
  } else if (fn === OPS.setStrokeColorN || fn === OPS.setFillColorN) {
    // cmyk/gray — skip key for now
  } else if (fn === OPS.save) {
    stack.push(ctm.slice());
  } else if (fn === OPS.restore) {
    ctm = stack.pop() || ctm;
  } else if (fn === OPS.transform) {
    const [a, b, c, d, e, f] = args;
    const [a0, b0, c0, d0, e0, f0] = ctm;
    ctm = [
      a0 * a + c0 * b,
      b0 * a + d0 * b,
      a0 * c + c0 * d,
      b0 * c + d0 * d,
      a0 * e + c0 * f + e0,
      b0 * e + d0 * f + f0,
    ];
  } else if (fn === OPS.constructPath) {
    const type = args?.[0];
    const coords = args?.[1];
    if (!Array.isArray(coords) || coords.length < 4) continue;
    if (type === OPS.rectangle && coords.length >= 4) {
      const [x, y, w, h] = coords;
      rects.push({
        x: +x.toFixed(1),
        y: +y.toFixed(1),
        w: +w.toFixed(1),
        h: +h.toFixed(1),
        fill: fillRGB,
        stroke: strokeRGB,
      });
    } else {
      for (let j = 0; j + 3 < coords.length; j += 2) {
        const x1 = +coords[j];
        const y1 = +coords[j + 1];
        const x2 = +coords[j + 2];
        const y2 = +coords[j + 3];
        if ([x1, y1, x2, y2].some((n) => Number.isNaN(n))) continue;
        segs.push({ x1, y1, x2, y2, color: strokeRGB });
      }
    }
  } else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
    const [a, b, c, d, e, f] = ctm;
    const w = Math.hypot(a, b);
    const h = Math.hypot(c, d);
    imgs.push({
      name: args?.[0],
      cm: ctm.map((n) => +n.toFixed(2)),
      x: +e.toFixed(2),
      y: +f.toFixed(2),
      w: +w.toFixed(2),
      h: +h.toFixed(2),
    });
  }
}

const hs = [
  ...new Map(
    segs
      .filter((s) => Math.abs(s.y1 - s.y2) < 0.5)
      .map((s) => {
        const y = +s.y1.toFixed(1);
        const x1 = +Math.min(s.x1, s.x2).toFixed(1);
        const x2 = +Math.max(s.x1, s.x2).toFixed(1);
        return [`${y}|${x1}|${x2}`, { y, x1, x2, color: s.color }];
      })
      .filter(([, h]) => h.x2 - h.x1 > 30),
  ).values(),
].sort((a, b) => b.y - a.y);

const vs = [
  ...new Map(
    segs
      .filter((s) => Math.abs(s.x1 - s.x2) < 0.5)
      .map((s) => {
        const x = +s.x1.toFixed(1);
        const y1 = +Math.min(s.y1, s.y2).toFixed(1);
        const y2 = +Math.max(s.y1, s.y2).toFixed(1);
        return [`${x}|${y1}|${y2}`, { x, y1, y2, color: s.color }];
      })
      .filter(([, v]) => v.y2 - v.y1 > 15),
  ).values(),
].sort((a, b) => a.x - b.x || a.y1 - b.y1);

const geom = {
  ...pageSize,
  w: pageSize.widthPt,
  h: pageSize.heightPt,
  hs,
  vs,
  imgs,
  rects,
  strokeColors: [...strokeColorCounts.entries()].sort((a, b) => b[1] - a[1]),
  fillColors: [...fillColorCounts.entries()].sort((a, b) => b[1] - a[1]),
};
fs.writeFileSync(path.join(OUT, '_pin-geom-p1.json'), JSON.stringify(geom, null, 2));

console.log('page', pageSize);
console.log('text spans', texts.length, 'hs', hs.length, 'vs', vs.length, 'imgs', imgs.length, 'rects', rects.length);
console.log('imgs', JSON.stringify(imgs));
await doc.destroy();