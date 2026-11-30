/**
 * Phase-1 inspection: overlays, pixelmatch diffs, and region crops.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const dir = path.dirname(fileURLToPath(import.meta.url));

function read(p) {
  return PNG.sync.read(fs.readFileSync(p));
}
function write(p, png) {
  fs.writeFileSync(p, PNG.sync.write(png));
}
function align(a, b) {
  const w = Math.min(a.width, b.width);
  const h = Math.min(a.height, b.height);
  const crop = (src) => {
    if (src.width === w && src.height === h) return src;
    const out = new PNG({ width: w, height: h });
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const si = (y * src.width + x) * 4;
        const di = (y * w + x) * 4;
        out.data[di] = src.data[si];
        out.data[di + 1] = src.data[si + 1];
        out.data[di + 2] = src.data[si + 2];
        out.data[di + 3] = src.data[si + 3];
      }
    }
    return out;
  };
  return { a: crop(a), b: crop(b), w, h };
}
function overlay(ref, gen) {
  const { a, b, w, h } = align(ref, gen);
  const out = new PNG({ width: w, height: h });
  for (let i = 0; i < w * h; i += 1) {
    const o = i * 4;
    out.data[o] = Math.round(a.data[o] * 0.5 + b.data[o] * 0.5);
    out.data[o + 1] = Math.round(a.data[o + 1] * 0.45 + b.data[o + 1] * 0.55);
    out.data[o + 2] = Math.round(a.data[o + 2] * 0.55 + b.data[o + 2] * 0.45);
    out.data[o + 3] = 255;
  }
  return out;
}
function diff(ref, gen) {
  const { a, b, w, h } = align(ref, gen);
  const out = new PNG({ width: w, height: h });
  const mismatched = pixelmatch(a.data, b.data, out.data, w, h, { threshold: 0.1 });
  return { png: out, mismatched, total: w * h };
}
function cropRegion(src, x0, y0, w, h) {
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const sx = Math.min(src.width - 1, Math.max(0, x0 + x));
      const sy = Math.min(src.height - 1, Math.max(0, y0 + y));
      const si = (sy * src.width + sx) * 4;
      const di = (y * w + x) * 4;
      out.data[di] = src.data[si];
      out.data[di + 1] = src.data[si + 1];
      out.data[di + 2] = src.data[si + 2];
      out.data[di + 3] = src.data[si + 3];
    }
  }
  return out;
}

/** Scan a horizontal strip for dark ink density per row (find border y). */
function inkRows(src, y0, y1, x0, x1, threshold = 80) {
  const rows = [];
  for (let y = y0; y < y1; y += 1) {
    let dark = 0;
    for (let x = x0; x < x1; x += 1) {
      const i = (y * src.width + x) * 4;
      const lum = (src.data[i] + src.data[i + 1] + src.data[i + 2]) / 3;
      if (lum < threshold) dark += 1;
    }
    const dens = dark / (x1 - x0);
    if (dens > 0.35) rows.push({ y, dens: Number(dens.toFixed(3)) });
  }
  return rows;
}

const pairs = [
  ['ref', 'job'],
  ['ref', 'gen'],
  ['job', 'gen'],
];
const summary = [];

for (const [left, right] of pairs) {
  for (const page of [1, 2]) {
    const a = read(path.join(dir, `${left}-${page}.png`));
    const b = read(path.join(dir, `${right}-${page}.png`));
    write(path.join(dir, `${left}-vs-${right}-p${page}-overlay.png`), overlay(a, b));
    const d = diff(a, b);
    write(path.join(dir, `${left}-vs-${right}-p${page}-diff.png`), d.png);
    const pct = ((d.mismatched / d.total) * 100).toFixed(2);
    const line = `${left} vs ${right} page ${page}: ${d.mismatched}/${d.total} (${pct}%)`;
    console.log(line);
    summary.push(line);
  }
}

const regions = {
  bottomFrame: { x: 0, y: 1550, w: 1240, h: 210 },
  bottomLeftCorner: { x: 0, y: 1650, w: 220, h: 110 },
  bottomRightCorner: { x: 1000, y: 1650, w: 240, h: 110 },
  freightBand: { x: 0, y: 1380, w: 1240, h: 200 },
  cargoBand: { x: 0, y: 700, w: 1240, h: 280 },
  parties: { x: 0, y: 80, w: 620, h: 420 },
  agentBand: { x: 580, y: 200, w: 660, h: 380 },
};

for (const srcName of ['ref', 'job', 'gen']) {
  const src = read(path.join(dir, `${srcName}-1.png`));
  console.log(`${srcName}-1 size: ${src.width}x${src.height}`);
  for (const [name, r] of Object.entries(regions)) {
    write(path.join(dir, `crop-${srcName}-${name}.png`), cropRegion(src, r.x, r.y, r.w, r.h));
  }
  // Detect near-bottom horizontal ink rows (outer frame candidates).
  const bottomInk = inkRows(src, src.height - 80, src.height - 5, 40, src.width - 40);
  console.log(`${srcName} bottom ink rows:`, JSON.stringify(bottomInk.slice(0, 12)));
  summary.push(`${srcName} bottom ink: ${JSON.stringify(bottomInk.slice(0, 12))}`);
}

fs.writeFileSync(path.join(dir, 'PIXEL_SUMMARY.txt'), summary.join('\n') + '\n');
console.log('Wrote PIXEL_SUMMARY.txt');
