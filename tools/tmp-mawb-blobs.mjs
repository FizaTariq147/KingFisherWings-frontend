import fs from 'node:fs';
import { PNG } from 'pngjs';

const p = PNG.sync.read(fs.readFileSync('tools/tmp-mawb/form.png'));
const W = p.width;
const H = p.height;
const L = JSON.parse(fs.readFileSync('tools/tmp-mawb/lines.json', 'utf8'));
const dark = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) {
  const r = p.data[i * 4], g = p.data[i * 4 + 1], b = p.data[i * 4 + 2];
  if ((r + g + b) / 3 < 150 && Math.abs(r - g) < 40) dark[i] = 1;
}
// strip lines
for (const l of L.h) for (let y = l.y0 - 1; y <= l.y1 + 1; y++) for (let x = l.x0; x <= l.x1; x++) dark[y * W + x] = 0;
for (const l of L.v) for (let x = l.x0 - 1; x <= l.x1 + 1; x++) for (let y = l.y0; y <= l.y1; y++) dark[y * W + x] = 0;

function cc(mask, minArea) {
  const seen = new Uint8Array(W * H);
  const out = [];
  const stack = [];
  for (let s = 0; s < W * H; s++) {
    if (!mask[s] || seen[s]) continue;
    let x0 = W, y0 = H, x1 = 0, y1 = 0, area = 0;
    const pix = [];
    stack.push(s);
    seen[s] = 1;
    while (stack.length) {
      const c = stack.pop();
      const x = c % W, y = (c / W) | 0;
      area++;
      pix.push(c);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx;
        if (mask[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
      }
    }
    if (area >= minArea) out.push({ x0, y0, x1, y1, area, pix });
  }
  return out;
}

// raw components -> diagonal candidates
const raw = cc(dark, 30);
const diags = [];
for (const c of raw) {
  const w = c.x1 - c.x0 + 1, h = c.y1 - c.y0 + 1;
  if (h >= 35 && h <= 140 && w >= 14 && c.area < Math.max(w, h) * 14) {
    // slope sign: compare average x of top vs bottom halves
    const mid = (c.y0 + c.y1) / 2;
    let tx = 0, tn = 0, bx = 0, bn = 0;
    for (const q of c.pix) {
      const x = q % W, y = (q / W) | 0;
      if (y < mid) { tx += x; tn++; } else { bx += x; bn++; }
    }
    diags.push({ x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, area: c.area, slope: bx / bn > tx / tn ? 'down-right' : 'down-left' });
  }
}
console.log('DIAG', JSON.stringify(diags));

// word blobs: dilate
const dil = new Uint8Array(W * H);
const DX = 22, DY = 3;
for (const c of raw) {
  const w = c.x1 - c.x0 + 1, h = c.y1 - c.y0 + 1;
  if (diags.find((d) => d.x0 === c.x0 && d.y0 === c.y0)) continue;
  for (const q of c.pix) {
    const x = q % W, y = (q / W) | 0;
    for (let dy = -DY; dy <= DY; dy++) {
      const yy = y + dy;
      if (yy < 0 || yy >= H) continue;
      for (let dx = -DX; dx <= DX; dx += 1) {
        const xx = x + dx;
        if (xx < 0 || xx >= W) continue;
        dil[yy * W + xx] = 1;
      }
    }
  }
}
const groups = cc(dil, 200);
const blobs = groups.map((g) => {
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const c of raw) {
    if (diags.find((d) => d.x0 === c.x0 && d.y0 === c.y0)) continue;
    const cx = c.x0, cy = c.y0;
    if (g.pix.length && dil[((c.y0 + c.y1) >> 1) * W + ((c.x0 + c.x1) >> 1)] && cx >= g.x0 && c.x1 <= g.x1 && cy >= g.y0 && c.y1 <= g.y1) {
      x0 = Math.min(x0, c.x0); y0 = Math.min(y0, c.y0); x1 = Math.max(x1, c.x1); y1 = Math.max(y1, c.y1);
    }
  }
  return { x0, y0, x1, y1 };
}).filter((b) => b.x1 > b.x0);
blobs.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
blobs.forEach((b, i) => (b.id = i));
fs.writeFileSync('tools/tmp-mawb/blobs.json', JSON.stringify({ blobs, diags }));
console.log('BLOBS', blobs.length);
