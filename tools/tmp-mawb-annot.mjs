import fs from 'node:fs';
import { PNG } from 'pngjs';

const p = PNG.sync.read(fs.readFileSync('tools/tmp-mawb/form.png'));
const W = p.width;
const { blobs, diags } = JSON.parse(fs.readFileSync('tools/tmp-mawb/blobs.json', 'utf8'));
const FONT = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111',
  4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001',
  8: '111101111101111', 9: '111101111001111',
};
const S = 0.5;
const OW = Math.round(W * S);
const OH = Math.round(p.height * S);
const out = new PNG({ width: OW, height: OH });
for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
  // box-average 2x2
  let r = 0, g = 0, b = 0;
  for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
    const i = ((y * 2 + dy) * W + (x * 2 + dx)) * 4;
    r += p.data[i]; g += p.data[i + 1]; b += p.data[i + 2];
  }
  const o = (y * OW + x) * 4;
  out.data[o] = r / 4; out.data[o + 1] = g / 4; out.data[o + 2] = b / 4; out.data[o + 3] = 255;
}
function px(x, y, c) {
  if (x < 0 || y < 0 || x >= OW || y >= OH) return;
  const o = (y * OW + x) * 4;
  out.data[o] = c[0]; out.data[o + 1] = c[1]; out.data[o + 2] = c[2];
}
function num(n, x, y, c) {
  String(n).split('').forEach((d, k) => {
    const f = FONT[d];
    for (let i = 0; i < 15; i++) if (f[i] === '1') {
      const gx = i % 3, gy = (i / 3) | 0;
      px(x + k * 4 + gx, y + gy, c);
    }
  });
}
for (const b of blobs) {
  const x0 = Math.round(b.x0 * S), x1 = Math.round(b.x1 * S), y0 = Math.round(b.y0 * S), y1 = Math.round(b.y1 * S);
  for (let x = x0; x <= x1; x++) { px(x, y0 - 1, [255, 0, 0]); px(x, y1 + 1, [255, 0, 0]); }
  for (let y = y0; y <= y1; y++) { px(x0 - 1, y, [255, 0, 0]); px(x1 + 1, y, [255, 0, 0]); }
  num(b.id, x0, y0 - 8, [220, 0, 220]);
}
const strips = 4;
const sh = Math.ceil(OH / strips);
for (let s = 0; s < strips; s++) {
  const y0 = Math.max(0, s * sh - 10);
  const h = Math.min(OH - y0, sh + 10);
  const sp = new PNG({ width: OW, height: h });
  for (let y = 0; y < h; y++) out.data.copy(sp.data, y * OW * 4, ((y0 + y) * OW) * 4, ((y0 + y + 1) * OW) * 4);
  fs.writeFileSync(`tools/tmp-mawb/strip${s}.png`, PNG.sync.write(sp));
}
console.log(blobs.map((b) => `${b.id}:${b.x0},${b.y0},${b.x1},${b.y1}`).join(' | '));
