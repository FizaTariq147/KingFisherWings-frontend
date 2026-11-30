/**
 * Visual QA pack for HBL_DRAFT_REPORT_FORMAT_6 correction.
 * Run after vitest writes reports/qa/hbl-draft-format-6-correction/GENERATED.pdf
 *   node tools/reports/hbl-draft-format-6-correction-visual-qa.mjs
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = path.join(root, 'reports/qa/hbl-draft-format-6-correction');
const refPdf = path.join(
  root,
  'src/features/reports/qa/fresa-references/pdfs/hbl-draft-report-format-6.pdf',
);
const jobPdf = path.join(
  process.env.USERPROFILE || process.env.HOME || '',
  'Downloads',
  'JOB-FE-11-26-00016.pdf',
);
const DPI = 150;

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function pdftoppm(pdfPath, prefix, pages) {
  const args = ['-png', '-r', String(DPI)];
  if (pages?.from) args.push('-f', String(pages.from));
  if (pages?.to) args.push('-l', String(pages.to));
  args.push(pdfPath, prefix);
  execFileSync('pdftoppm', args, { stdio: 'inherit' });
}

function readPng(file) {
  return PNG.sync.read(fs.readFileSync(file));
}

function writePng(file, png) {
  fs.writeFileSync(file, PNG.sync.write(png));
}

function alignSize(a, b) {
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
  const { a, b, w, h } = alignSize(ref, gen);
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
  const { a, b, w, h } = alignSize(ref, gen);
  const out = new PNG({ width: w, height: h });
  const mismatched = pixelmatch(a.data, b.data, out.data, w, h, { threshold: 0.1 });
  return { png: out, mismatched, total: w * h };
}

ensureDir(outDir);

const generatedPdf = path.join(outDir, 'GENERATED.pdf');
if (!fs.existsSync(generatedPdf)) {
  console.error('Missing GENERATED.pdf — run hblDraftFormat6VisualQa.test.ts first');
  process.exit(1);
}

const refPrefix = path.join(outDir, '_ref');
pdftoppm(refPdf, refPrefix, { from: 1, to: 2 });
fs.copyFileSync(`${refPrefix}-1.png`, path.join(outDir, 'reference-page-1.png'));
fs.copyFileSync(`${refPrefix}-2.png`, path.join(outDir, 'reference-page-2.png'));

const genPrefix = path.join(outDir, '_gen');
pdftoppm(generatedPdf, genPrefix, { from: 1, to: 2 });
fs.copyFileSync(`${genPrefix}-1.png`, path.join(outDir, 'generated-page-1.png'));
fs.copyFileSync(`${genPrefix}-2.png`, path.join(outDir, 'generated-page-2.png'));

if (fs.existsSync(jobPdf)) {
  const jobPrefix = path.join(outDir, '_job');
  pdftoppm(jobPdf, jobPrefix, { from: 1, to: 2 });
  fs.copyFileSync(`${jobPrefix}-1.png`, path.join(outDir, 'before-job-page-1.png'));
  fs.copyFileSync(`${jobPrefix}-2.png`, path.join(outDir, 'before-job-page-2.png'));
}

for (const page of [1, 2]) {
  const ref = readPng(path.join(outDir, `reference-page-${page}.png`));
  const gen = readPng(path.join(outDir, `generated-page-${page}.png`));
  writePng(path.join(outDir, `page-${page}-overlay.png`), overlay(ref, gen));
  const d = diff(ref, gen);
  writePng(path.join(outDir, `page-${page}-diff.png`), d.png);
  console.log(
    `page ${page}: mismatched ${d.mismatched}/${d.total} (${((d.mismatched / d.total) * 100).toFixed(2)}%)`,
  );
}

fs.writeFileSync(
  path.join(outDir, 'README.md'),
  `# HBL Draft Format-6 correction visual QA

| File | Meaning |
|------|---------|
| reference-page-N.png | Fresa pin @ ${DPI} dpi |
| generated-page-N.png | Corrected Freightnest output |
| page-N-overlay.png / page-N-diff.png | Compare |
| before-job-page-N.png | JOB-FE-11-26-00016 prior output (if present) |
| GENERATED.pdf | Corrected two-page PDF |

Page 2 is the pin Forwarder Bill of Lading reverse (image), not Carrier BL Terms.
`,
);

console.log('Wrote correction visual QA pack to', outDir);
