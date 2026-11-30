/**
 * Visual QA pack for HBL_DRAFT_REPORT_FORMAT_6.
 * Writes REFERENCE / GENERATED / OVERLAY / DIFF PNGs under reports/qa/hbl-draft-format-6/.
 *
 * Requires: pdftoppm (poppler), pngjs, pixelmatch.
 * Run: node tools/reports/hbl-draft-format-6-visual-qa.mjs
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = path.join(root, 'reports/qa/hbl-draft-format-6');
const refPdf = path.join(
  root,
  'src/features/reports/qa/fresa-references/pdfs/hbl-draft-report-format-6.pdf',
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

async function generateLivePdf() {
  // Dynamic import of the app generator via vitest-free path is heavy; instead
  // expect GENERATED.pdf to be written by the companion vitest, or build via tsx.
  const generatedPath = path.join(outDir, 'GENERATED.pdf');
  if (fs.existsSync(generatedPath) && fs.statSync(generatedPath).size > 1000) {
    return generatedPath;
  }
  const { register } = await import('node:module');
  // Fallback: shell out to a small tsx harness.
  const harness = path.join(outDir, '_generate-harness.mjs');
  fs.writeFileSync(
    harness,
    `
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { generateCatalogLayoutPdf } = await import(pathToFileURL(${JSON.stringify(
      path.join(root, 'src/features/reports/utils/generateCatalogLayoutPdf.ts'),
    )}).href);
const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  shipperLines: ['Hassan Ahmed', 'Peoples colony no 2, Faisalabad, Pakistan'],
  consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  notifyLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  hblNo: 'HBL-AE-112600024',
  jobNumber: 'JOB-AE-11-26-00024',
  pol: 'AEAUH',
  pod: 'AUABP',
  placeOfReceipt: 'AEAUH',
  portOfLoading: 'AEAUH',
  placeOfDelivery: 'AUABP',
  portOfDischarge: 'AUABP',
  numberOfBls: '1(ONE)',
  vesselFlight: 'CMA CGM / 9887',
  carrier: 'CMA CGM',
  pieces: '10',
  grossWeight: '100',
  measurement: '24.00',
  commodity: 'General merchandise',
  containerNo: 'ABCD1234567',
  sealNo: 'SL998877',
  containerType: "20' DC",
  marks: 'NIL MARKS',
  containersInWords: "ONE(1X20' DC) CONTAINER ONLY",
  incoterm: 'PREPAID',
  executedOn: '16-JAN-26',
  executedAt: 'AEAUH',
};
const generated = await generateCatalogLayoutPdf('HBL_DRAFT_REPORT_FORMAT_6', LIVE, { purpose: 'generate' });
writeFileSync(${JSON.stringify(generatedPath)}, Buffer.from(await generated.blob.arrayBuffer()));
console.log('wrote', ${JSON.stringify(generatedPath)}, generated.blob.size);
`,
  );
  execFileSync('npx', ['tsx', harness], { cwd: root, stdio: 'inherit', shell: true });
  return generatedPath;
}

ensureDir(outDir);

// Reference pages
const refPrefix = path.join(outDir, '_ref');
pdftoppm(refPdf, refPrefix, { from: 1, to: 2 });
const ref1 = `${refPrefix}-1.png`;
const ref2 = `${refPrefix}-2.png`;
fs.copyFileSync(ref1, path.join(outDir, 'REFERENCE_PAGE_1.png'));
if (fs.existsSync(ref2)) {
  fs.copyFileSync(ref2, path.join(outDir, 'REFERENCE_PAGE_2.png'));
} else {
  // Blank pin page 2 — write a white placeholder matching page 1 size.
  const r1 = readPng(path.join(outDir, 'REFERENCE_PAGE_1.png'));
  const blank = new PNG({ width: r1.width, height: r1.height, fill: true });
  for (let i = 0; i < blank.data.length; i += 4) {
    blank.data[i] = 255;
    blank.data[i + 1] = 255;
    blank.data[i + 2] = 255;
    blank.data[i + 3] = 255;
  }
  writePng(path.join(outDir, 'REFERENCE_PAGE_2.png'), blank);
}

const generatedPdf = await generateLivePdf();
const genPrefix = path.join(outDir, '_gen');
pdftoppm(generatedPdf, genPrefix, { from: 1, to: 2 });
fs.copyFileSync(`${genPrefix}-1.png`, path.join(outDir, 'GENERATED_PAGE_1.png'));
if (fs.existsSync(`${genPrefix}-2.png`)) {
  fs.copyFileSync(`${genPrefix}-2.png`, path.join(outDir, 'GENERATED_PAGE_2.png'));
}

for (const page of [1, 2]) {
  const ref = readPng(path.join(outDir, `REFERENCE_PAGE_${page}.png`));
  const genPath = path.join(outDir, `GENERATED_PAGE_${page}.png`);
  if (!fs.existsSync(genPath)) {
    console.warn(`Missing GENERATED_PAGE_${page}.png — skip overlay/diff`);
    continue;
  }
  const gen = readPng(genPath);
  writePng(path.join(outDir, `PAGE_${page}_OVERLAY.png`), overlay(ref, gen));
  const d = diff(ref, gen);
  writePng(path.join(outDir, `PAGE_${page}_DIFF.png`), d.png);
  console.log(
    `page ${page}: mismatched ${d.mismatched}/${d.total} (${((d.mismatched / d.total) * 100).toFixed(2)}%)`,
  );
}

fs.writeFileSync(
  path.join(outDir, 'README.md'),
  `# HBL Draft Report Format-6 visual QA

Artifacts produced by \`node tools/reports/hbl-draft-format-6-visual-qa.mjs\`.

| File | Meaning |
|------|---------|
| REFERENCE_PAGE_1.png | Fresa pin page 1 @ ${DPI} dpi |
| REFERENCE_PAGE_2.png | Fresa pin page 2 (blank in pin) @ ${DPI} dpi |
| GENERATED_PAGE_1.png | Freightnest measured face with live fixture |
| GENERATED_PAGE_2.png | Appended BL Terms & Conditions |
| PAGE_N_OVERLAY.png | 50/50 blend |
| PAGE_N_DIFF.png | pixelmatch heatmap |
| GENERATED.pdf | Full two-page output |

Page 2 of the Fresa pin is empty; product page 2 is Freightnest \`BL_Terms_and_Conditions.pdf\`.
`,
);

console.log('Wrote visual QA pack to', outDir);
