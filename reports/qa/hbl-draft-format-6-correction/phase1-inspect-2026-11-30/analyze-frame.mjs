import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const ref = PNG.sync.read(fs.readFileSync(path.join(dir, 'ref-1.png')));
const w = ref.width;
const h = ref.height;

function colInk(x0, x1) {
  const rows = [];
  for (let y = 0; y < h; y += 1) {
    let dark = 0;
    for (let x = x0; x < x1; x += 1) {
      const i = (y * w + x) * 4;
      const lum = (ref.data[i] + ref.data[i + 1] + ref.data[i + 2]) / 3;
      if (lum < 60) dark += 1;
    }
    if (dark / (x1 - x0) > 0.4) rows.push(y);
  }
  // compress to runs
  const runs = [];
  let start = null;
  let prev = null;
  for (const y of rows) {
    if (start == null) {
      start = y;
      prev = y;
      continue;
    }
    if (y === prev + 1) {
      prev = y;
      continue;
    }
    runs.push([start, prev]);
    start = y;
    prev = y;
  }
  if (start != null) runs.push([start, prev]);
  return runs;
}

function rowInk(y0, y1, x0, x1) {
  const out = [];
  for (let y = y0; y < y1; y += 1) {
    let dark = 0;
    let first = null;
    let last = null;
    for (let x = x0; x < x1; x += 1) {
      const i = (y * w + x) * 4;
      const lum = (ref.data[i] + ref.data[i + 1] + ref.data[i + 2]) / 3;
      if (lum < 60) {
        dark += 1;
        if (first == null) first = x;
        last = x;
      }
    }
    const dens = dark / (x1 - x0);
    if (dens > 0.08) out.push({ y, dens: +dens.toFixed(3), first, last, span: last - first + 1 });
  }
  return out;
}

const left = colInk(35, 48); // ~20pt * 150/72 ≈ 41.7
const right = colInk(w - 55, w - 35); // ~575pt → 575*150/72≈1198
const bottom = rowInk(h - 120, h - 5, 30, w - 30);
const top = rowInk(0, 80, 30, w - 30);

const report = { leftRuns: left, rightRuns: right, bottomRows: bottom, topRows: top };
fs.writeFileSync(path.join(dir, 'FRAME_RASTER.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
