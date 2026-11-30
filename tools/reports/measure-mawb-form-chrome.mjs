/**
 * Measure the MAWB_DRAFT_REPORT_FORMAT form chrome.
 *
 * The pinned reference draws the IATA form as one 2480x3508 raster behind the
 * text layer, so the generic extractor finds no lines or rects. This tool
 * reads that raster only to measure geometry (rules, shaded boxes, chamfers,
 * dashes, ink boxes of label text). Nothing from the raster is embedded in
 * the product; promote-mawb-to-measured.mjs redraws everything as vectors.
 *
 * Run: node tools/reports/measure-mawb-form-chrome.mjs
 * Out: reports/specs/MAWB_DRAFT_REPORT_FORMAT.chrome.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import * as mupdf from 'mupdf';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PDF = path.join(root, 'reports/references/files/mawb-draft-report-format.pdf');
const OUT = path.join(root, 'reports/specs/MAWB_DRAFT_REPORT_FORMAT.chrome.json');
const PAGE_H = 842;

function loadFormRaster() {
  const doc = mupdf.Document.openDocument(fs.readFileSync(PDF), 'application/pdf');
  const page = doc.loadPage(0);
  let found = null;
  page.run(
    new mupdf.Device({
      fillImage(image, ctm) {
        if (found) return;
        found = {
          png: PNG.sync.read(Buffer.from(image.toPixmap().asPNG())),
          // [a b c d e f] in top-down page space.
          box: { x: ctm[4], yTop: ctm[5], w: ctm[0], h: ctm[3] },
        };
      },
    }),
    mupdf.Matrix.identity,
  );
  if (!found) throw new Error('No form raster in reference');
  return found;
}

const { png, box } = loadFormRaster();
const W = png.width;
const H = png.height;
const sx = box.w / W;
const sy = box.h / H;
const X = (px) => Math.round((box.x + px * sx) * 10) / 10;
const Y = (py) => Math.round((PAGE_H - (box.yTop + py * sy)) * 10) / 10;

const dark = new Uint8Array(W * H);
const teal = new Uint8Array(W * H);
let tr = 0;
let tg = 0;
let tb = 0;
let tn = 0;
for (let i = 0; i < W * H; i++) {
  const r = png.data[i * 4];
  const g = png.data[i * 4 + 1];
  const b = png.data[i * 4 + 2];
  if ((r + g + b) / 3 < 150 && Math.abs(r - g) < 40) dark[i] = 1;
  else if (g - r > 40 && b - r > 40 && g > 190) {
    teal[i] = 1;
    tr += r;
    tg += g;
    tb += b;
    tn += 1;
  }
}
const tealRgb = [Math.round(tr / tn), Math.round(tg / tn), Math.round(tb / tn)];

function components(mask, minArea) {
  const seen = new Uint8Array(W * H);
  const out = [];
  const stack = [];
  for (let s = 0; s < W * H; s++) {
    if (!mask[s] || seen[s]) continue;
    let x0 = W;
    let y0 = H;
    let x1 = 0;
    let y1 = 0;
    const pix = [];
    stack.push(s);
    seen[s] = 1;
    while (stack.length) {
      const c = stack.pop();
      const x = c % W;
      const y = (c / W) | 0;
      pix.push(c);
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const n = ny * W + nx;
          if (mask[n] && !seen[n]) {
            seen[n] = 1;
            stack.push(n);
          }
        }
      }
    }
    if (pix.length >= minArea) out.push({ x0, y0, x1, y1, pix });
  }
  return out;
}

/** Axis-aligned dark runs ≥ minLen, merged across rows into thick rules. */
function axisRuns(horizontal, minLen) {
  const res = [];
  const outer = horizontal ? H : W;
  const inner = horizontal ? W : H;
  let open = [];
  for (let a = 0; a <= outer; a++) {
    const cur = [];
    if (a < outer) {
      let start = -1;
      for (let b = 0; b <= inner; b++) {
        const on = b < inner && (horizontal ? dark[a * W + b] : dark[b * W + a]);
        if (on && start < 0) start = b;
        if (!on && start >= 0) {
          if (b - start >= minLen) cur.push([start, b - 1]);
          start = -1;
        }
      }
    }
    const next = [];
    const used = new Set();
    for (const [s, e] of cur) {
      const hit = open.findIndex(
        (v, i) => !used.has(i) && Math.abs(v.s - s) <= 3 && Math.abs(v.e - e) <= 3,
      );
      if (hit >= 0) {
        used.add(hit);
        open[hit].last = a;
        next.push(open[hit]);
      } else {
        next.push({ s, e, first: a, last: a });
      }
    }
    open.forEach((v, i) => {
      if (!used.has(i)) res.push(v);
    });
    open = next;
  }
  return res.filter((v) => v.last - v.first + 1 <= 14);
}

const hRuns = axisRuns(true, 40);
const vRuns = axisRuns(false, 40);
const lines = [];
const line = (x1, y1, x2, y2, w) => lines.push([x1, y1, x2, y2, Math.round(w * 100) / 100]);
for (const r of hRuns) {
  const yc = (r.first + r.last + 1) / 2;
  line(X(r.s), Y(yc), X(r.e + 1), Y(yc), Math.max(0.4, (r.last - r.first + 1) * sy));
}
for (const r of vRuns) {
  const xc = (r.first + r.last + 1) / 2;
  line(X(xc), Y(r.s), X(xc), Y(r.e + 1), Math.max(0.4, (r.last - r.first + 1) * sx));
}

// Strip rules from the ink mask so only text / chamfers remain.
const ink = Uint8Array.from(dark);
for (const r of hRuns) {
  for (let y = r.first - 1; y <= r.last + 1; y++) for (let x = r.s; x <= r.e; x++) ink[y * W + x] = 0;
}
for (const r of vRuns) {
  for (let x = r.first - 1; x <= r.last + 1; x++) for (let y = r.s; y <= r.e; y++) ink[y * W + x] = 0;
}

const raw = components(ink, 30);
const diagIds = new Set();
raw.forEach((c, i) => {
  const w = c.x1 - c.x0 + 1;
  const h = c.y1 - c.y0 + 1;
  if (h < 28 || h > 140 || w < 14) return;
  if (c.pix.length >= Math.max(w, h) * 14) return;
  diagIds.add(i);
  const mid = (c.y0 + c.y1) / 2;
  let topX = 0;
  let topN = 0;
  let botX = 0;
  let botN = 0;
  for (const q of c.pix) {
    const x = q % W;
    const y = (q / W) | 0;
    if (y < mid) {
      topX += x;
      topN += 1;
    } else {
      botX += x;
      botN += 1;
    }
  }
  const thick = 0.62;
  if (w >= 55 && h <= 40) {
    // Two chamfers meeting at an apex: "/\".
    const xm = (c.x0 + c.x1) / 2;
    line(X(xm), Y(c.y0), X(c.x0), Y(c.y1 + 1), thick);
    line(X(xm), Y(c.y0), X(c.x1 + 1), Y(c.y1 + 1), thick);
  } else if (botX / botN > topX / topN) {
    line(X(c.x0), Y(c.y0), X(c.x1 + 1), Y(c.y1 + 1), thick);
  } else {
    line(X(c.x1 + 1), Y(c.y0), X(c.x0), Y(c.y1 + 1), thick);
  }
});

// Dashed rules (signature lines): rows of short flat ink bands.
const dashRows = new Map();
for (const c of raw) {
  const w = c.x1 - c.x0 + 1;
  const h = c.y1 - c.y0 + 1;
  if (h > 6 || w < 12 || w > 200) continue;
  const key = Math.round((c.y0 + c.y1) / 2 / 4);
  if (!dashRows.has(key)) dashRows.set(key, []);
  dashRows.get(key).push(c);
}
const dashes = [];
for (const group of dashRows.values()) {
  if (group.length < 8) continue;
  for (const c of group) {
    dashes.push([X(c.x0), Y((c.y0 + c.y1 + 1) / 2), X(c.x1 + 1), Y((c.y0 + c.y1 + 1) / 2), 0.62]);
  }
}
const dashIds = new Set(
  raw.map((c, i) => (c.y1 - c.y0 + 1 <= 6 && c.x1 - c.x0 + 1 >= 12 && c.x1 - c.x0 + 1 <= 200 ? i : -1)).filter((i) => i >= 0),
);

// Shaded boxes: teal plus any non-white ink (text, rules) enclosed by a teal box,
// merged row by row. White chamfer corners stay white.
const tealBoxes = components(teal, 300);
const fill = Uint8Array.from(teal);
for (const b of tealBoxes) {
  for (let y = b.y0; y <= b.y1; y++) {
    for (let x = b.x0; x <= b.x1; x++) {
      const i = y * W + x;
      if (fill[i]) continue;
      const lum = (png.data[i * 4] + png.data[i * 4 + 1] + png.data[i * 4 + 2]) / 3;
      if (lum < 225) fill[i] = 1;
    }
  }
}
const rects = [];
{
  const flush = (v) => {
    if (v.last - v.first + 1 < 2) return;
    rects.push([X(v.s), Y(v.last + 1), Math.round((v.e + 1 - v.s) * sx * 10) / 10, Math.round((v.last + 1 - v.first) * sy * 10) / 10]);
  };
  let cur = [];
  for (let y = 0; y <= H; y++) {
    const runs = [];
    if (y < H) {
      let start = -1;
      for (let x = 0; x <= W; x++) {
        const on = x < W && fill[y * W + x];
        if (on && start < 0) start = x;
        if (!on && start >= 0) {
          if (x - start >= 6) runs.push([start, x - 1]);
          start = -1;
        }
      }
    }
    const next = [];
    const used = new Set();
    for (const [s, e] of runs) {
      const hit = cur.findIndex((v, i) => !used.has(i) && Math.abs(v.s - s) <= 5 && Math.abs(v.e - e) <= 5);
      if (hit >= 0) {
        used.add(hit);
        cur[hit].last = y;
        next.push(cur[hit]);
      } else {
        next.push({ s, e, first: y, last: y });
      }
    }
    cur.forEach((v, i) => {
      if (!used.has(i)) flush(v);
    });
    cur = next;
  }
}

// Phrase-level (22 px) and word-level (7 px) ink boxes for label placement.
function inkBoxes(dx, dy) {
  const dil = new Uint8Array(W * H);
  raw.forEach((c, i) => {
    if (diagIds.has(i) || dashIds.has(i)) return;
    for (const q of c.pix) {
      const x = q % W;
      const y = (q / W) | 0;
      for (let oy = -dy; oy <= dy; oy++) {
        const yy = y + oy;
        if (yy < 0 || yy >= H) continue;
        for (let ox = -dx; ox <= dx; ox++) {
          const xx = x + ox;
          if (xx >= 0 && xx < W) dil[yy * W + xx] = 1;
        }
      }
    }
  });
  const groups = components(dil, 200);
  const boxes = groups
    .map((g) => {
      let x0 = W;
      let y0 = H;
      let x1 = 0;
      let y1 = 0;
      raw.forEach((c, i) => {
        if (diagIds.has(i) || dashIds.has(i)) return;
        const cx = (c.x0 + c.x1) >> 1;
        const cy = (c.y0 + c.y1) >> 1;
        if (cx < g.x0 || cx > g.x1 || cy < g.y0 || cy > g.y1) return;
        if (!dil[cy * W + cx]) return;
        x0 = Math.min(x0, c.x0);
        y0 = Math.min(y0, c.y0);
        x1 = Math.max(x1, c.x1);
        y1 = Math.max(y1, c.y1);
      });
      return { x0, y0, x1, y1 };
    })
    .filter((b) => b.x1 > b.x0);
  boxes.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  return boxes.map((b) => ({
    px: [b.x0, b.y0, b.x1, b.y1],
    x: X(b.x0),
    xEnd: X(b.x1 + 1),
    top: Y(b.y0),
    bottom: Y(b.y1 + 1),
  }));
}

const out = {
  code: 'MAWB_DRAFT_REPORT_FORMAT',
  method:
    'Geometry measured from the pinned form raster (reports/references/files/mawb-draft-report-format.pdf); nothing embedded.',
  rasterPx: [W, H],
  rasterBoxPt: { x: box.x, yTop: box.yTop, w: box.w, h: box.h },
  teal: tealRgb,
  lines,
  dashes,
  rects,
  phrases: inkBoxes(22, 3),
  words: inkBoxes(7, 2),
};
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(
  JSON.stringify({
    out: path.relative(root, OUT),
    lines: lines.length,
    dashes: dashes.length,
    rects: rects.length,
    phrases: out.phrases.length,
    words: out.words.length,
    teal: tealRgb,
  }),
);
