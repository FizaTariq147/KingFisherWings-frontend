import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../../../..');
const outDir = path.join(root, 'reports/qa/hbl-draft-format-6-correction');
const genPdf = path.join(outDir, 'GENERATED.pdf');
const pdftoppm =
  process.env.PDFTOPPM ||
  'C:\\Users\\fizat\\AppData\\Local\\Microsoft\\WinGet\\Packages\\oschwartz10612.Poppler_Microsoft.Winget.Source_8wekyb3d8bbwe\\poppler-25.07.0\\Library\\bin\\pdftoppm.exe';

execFileSync(pdftoppm, ['-png', '-r', '150', '-f', '1', '-l', '1', genPdf, path.join(dir, 'after-gen')], {
  stdio: 'inherit',
});
fs.copyFileSync(path.join(dir, 'after-gen-1.png'), path.join(dir, 'gen-1.png'));

function read(p) {
  return PNG.sync.read(fs.readFileSync(p));
}
function write(p, png) {
  fs.writeFileSync(p, PNG.sync.write(png));
}
function crop(src, x0, y0, w, h) {
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const si = (Math.min(src.height - 1, y0 + y) * src.width + Math.min(src.width - 1, x0 + x)) * 4;
      const di = (y * w + x) * 4;
      out.data[di] = src.data[si];
      out.data[di + 1] = src.data[si + 1];
      out.data[di + 2] = src.data[si + 2];
      out.data[di + 3] = src.data[si + 3];
    }
  }
  return out;
}
function bottomInk(src) {
  const rows = [];
  for (let y = 1680; y < src.height; y += 1) {
    let dark = 0;
    for (let x = 20; x < src.width - 20; x += 1) {
      const i = (y * src.width + x) * 4;
      const lum = (src.data[i] + src.data[i + 1] + src.data[i + 2]) / 3;
      if (lum < 40) dark += 1;
    }
    const dens = dark / (src.width - 40);
    if (dens > 0.05) rows.push({ y, dens: +dens.toFixed(3) });
  }
  return rows;
}

const ref = read(path.join(dir, 'ref-1.png'));
const gen = read(path.join(dir, 'gen-1.png'));
write(path.join(dir, 'crop-after-gen-bottomFrame.png'), crop(gen, 0, 1550, 1240, 210));
write(path.join(dir, 'crop-after-gen-bottomLeftCorner.png'), crop(gen, 0, 1650, 220, 110));

const summary = [
  `ref bottom ink: ${JSON.stringify(bottomInk(ref))}`,
  `gen(after) bottom ink: ${JSON.stringify(bottomInk(gen))}`,
  `correction pack page1 mismatch: see visual-qa stdout (expect ~2.x%)`,
];
fs.writeFileSync(path.join(dir, 'AFTER_BOTTOM_INK.txt'), summary.join('\n') + '\n');
console.log(summary.join('\n'));
