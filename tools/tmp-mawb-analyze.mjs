import fs from 'node:fs';
import { PNG } from 'pngjs';

const p = PNG.sync.read(fs.readFileSync('tools/tmp-mawb/form.png'));
const W = p.width;
const H = p.height;
const dark = new Uint8Array(W * H);
const teal = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) {
  const r = p.data[i * 4];
  const g = p.data[i * 4 + 1];
  const b = p.data[i * 4 + 2];
  const lum = (r + g + b) / 3;
  if (lum < 150 && Math.abs(r - g) < 40) dark[i] = 1;
  else if (g - r > 40 && b - r > 40 && g > 190) teal[i] = 1;
}

function cc(mask, minArea, conn8 = true) {
  const seen = new Uint8Array(W * H);
  const out = [];
  const stack = [];
  for (let s = 0; s < W * H; s++) {
    if (!mask[s] || seen[s]) continue;
    let x0 = W, y0 = H, x1 = 0, y1 = 0, area = 0;
    stack.push(s);
    seen[s] = 1;
    while (stack.length) {
      const c = stack.pop();
      const x = c % W;
      const y = (c / W) | 0;
      area++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          if (!conn8 && dx && dy) continue;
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
    if (area >= minArea) out.push({ x0, y0, x1, y1, area });
  }
  return out;
}

const tealBoxes = cc(teal, 300);
console.log('TEAL', tealBoxes.length);
for (const t of tealBoxes) {
  const fill = t.area / ((t.x1 - t.x0 + 1) * (t.y1 - t.y0 + 1));
  console.log(JSON.stringify({ ...t, fill: +fill.toFixed(2) }));
}

// Horizontal / vertical line runs
function runs(horizontal, minLen) {
  const res = [];
  const outer = horizontal ? H : W;
  const inner = horizontal ? W : H;
  const open = new Map();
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
    const next = new Map();
    for (const [s, e] of cur) {
      let matched = null;
      for (const [key, v] of open) {
        if (Math.abs(v.s - s) <= 3 && Math.abs(v.e - e) <= 3 && v.last === a - 1) {
          matched = key;
          break;
        }
      }
      if (matched) {
        const v = open.get(matched);
        v.last = a;
        v.n++;
        next.set(matched, v);
        open.delete(matched);
      } else {
        next.set(`${a}:${s}:${e}`, { s, e, first: a, last: a, n: 1 });
      }
    }
    for (const v of open.values()) res.push(v);
    open.clear();
    for (const [k, v] of next) open.set(k, v);
  }
  for (const v of open.values()) res.push(v);
  return res;
}
const hl = runs(true, 40).filter((v) => v.n <= 14);
const vl = runs(false, 40).filter((v) => v.n <= 14);
console.log('HLINES', hl.length, 'VLINES', vl.length);
fs.writeFileSync(
  'tools/tmp-mawb/lines.json',
  JSON.stringify({
    h: hl.map((v) => ({ x0: v.s, x1: v.e, y0: v.first, y1: v.last })),
    v: vl.map((v) => ({ y0: v.s, y1: v.e, x0: v.first, x1: v.last })),
    teal: tealBoxes,
  }),
);
