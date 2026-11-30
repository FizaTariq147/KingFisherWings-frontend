import fs from 'node:fs';
import { PNG } from 'pngjs';

const [, , x0s, y0s, x1s, y1s, ss, out] = process.argv;
const x0 = +x0s, y0 = +y0s, x1 = +x1s, y1 = +y1s, s = +ss;
const p = PNG.sync.read(fs.readFileSync('tools/tmp-mawb/form.png'));
const W = p.width;
const w = (x1 - x0) * s, h = (y1 - y0) * s;
const o = new PNG({ width: w, height: h });
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const sx = x0 + Math.floor(x / s), sy = y0 + Math.floor(y / s);
  const i = (sy * W + sx) * 4, j = (y * w + x) * 4;
  o.data[j] = p.data[i]; o.data[j + 1] = p.data[i + 1]; o.data[j + 2] = p.data[i + 2]; o.data[j + 3] = 255;
}
fs.writeFileSync(out, PNG.sync.write(o));
