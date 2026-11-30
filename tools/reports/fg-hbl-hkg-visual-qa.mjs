/**
 * Visual QA for FG_HBL_HKG. Requires GENERATED.pdf from fgHblHkgGenerate.test.ts
 *   node tools/reports/fg-hbl-hkg-visual-qa.mjs
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = path.join(root, 'reports/qa/fresa-multi-format/hbl-hkg-245');
const refPdf = path.join(root, 'reports/qa/fresa-multi-format/_refs/fg_hbl_hkg_rpm_ref_245.pdf');
const genPdf = path.join(outDir, 'GENERATED.pdf');
const DPI = 150;

function readPng(f) {
  return PNG.sync.read(fs.readFileSync(f));
}
function writePng(f, png) {
  fs.writeFileSync(f, PNG.sync.write(png));
}
function align(a, b) {
  const w = Math.min(a.width, b.width);
  const h = Math.min(a.height, b.height);
  const crop = (src) => {
    if (src.width === w && src.height === h) return src;
    const out = new PNG({ width: w, height: h });
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const si = (y * src.width + x) * 4;
        const di = (y * w + x) * 4;
        out.data[di] = src.data[si];
        out.data[di + 1] = src.data[si + 1];
        out.data[di + 2] = src.data[si + 2];
        out.data[di + 3] = 255;
      }
    }
    return out;
  };
  return { a: crop(a), b: crop(b), w, h };
}

if (!fs.existsSync(genPdf)) {
  console.error('Missing GENERATED.pdf — run fgHblHkgGenerate.test.ts first');
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });
const refP = path.join(outDir, '_ref');
const genP = path.join(outDir, '_gen');
execFileSync('pdftoppm', ['-png', '-r', String(DPI), '-singlefile', refPdf, refP], {
  stdio: 'inherit',
});
execFileSync('pdftoppm', ['-png', '-r', String(DPI), '-singlefile', genPdf, genP], {
  stdio: 'inherit',
});
fs.copyFileSync(`${refP}.png`, path.join(outDir, 'REFERENCE.png'));
fs.copyFileSync(`${genP}.png`, path.join(outDir, 'GENERATED.png'));
const ref = readPng(path.join(outDir, 'REFERENCE.png'));
const gen = readPng(path.join(outDir, 'GENERATED.png'));
const { a, b, w, h } = align(ref, gen);
const overlay = new PNG({ width: w, height: h });
for (let i = 0; i < w * h; i++) {
  const o = i * 4;
  overlay.data[o] = Math.round(a.data[o] * 0.5 + b.data[o] * 0.5);
  overlay.data[o + 1] = Math.round(a.data[o + 1] * 0.45 + b.data[o + 1] * 0.55);
  overlay.data[o + 2] = Math.round(a.data[o + 2] * 0.55 + b.data[o + 2] * 0.45);
  overlay.data[o + 3] = 255;
}
writePng(path.join(outDir, 'OVERLAY.png'), overlay);
const diff = new PNG({ width: w, height: h });
const mismatched = pixelmatch(a.data, b.data, diff.data, w, h, { threshold: 0.1 });
writePng(path.join(outDir, 'DIFF.png'), diff);
const pct = ((mismatched / (w * h)) * 100).toFixed(2);
fs.writeFileSync(
  path.join(outDir, 'VISUAL_QA_REPORT.md'),
  `# FG_HBL_HKG visual QA\n\n- DPI: ${DPI}\n- Mismatched pixels: ${mismatched}/${w * h} (${pct}%)\n- Engine: measured face + stampFgHblHkgBoundChrome\n- Not MASTER_PROMPT accepted\n`,
);
console.log(`HKG visual QA: ${pct}% mismatch → ${outDir}`);
