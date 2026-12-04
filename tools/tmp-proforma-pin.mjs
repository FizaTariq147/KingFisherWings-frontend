import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const candidates = [
  'reports/references/files/proforma-invoice-all-charges-report-format.pdf',
  'src/features/reports/qa/fresa-references/pdfs/proforma-invoice-all-charges-report-format.pdf',
];
const PIN = candidates.find((p) => existsSync(p));
const QA = 'reports/qa/fresa-multi-format/proforma-all-charges';
mkdirSync(QA, { recursive: true });
console.log('PIN', PIN);

const buf = readFileSync(PIN);
const doc = await getDocument({ data: new Uint8Array(buf) }).promise;
const page = await doc.getPage(1);
const vp = page.getViewport({ scale: 1 });
const content = await page.getTextContent();
const items = content.items
  .filter((i) => i.str)
  .map((i) => ({
    str: String(i.str),
    x: Number(i.transform[4] || 0),
    y: Number(i.transform[5] || 0),
    s: Math.hypot(i.transform[0] || 0, i.transform[1] || 0),
  }));
writeFileSync(
  `${QA}/PIN_TEXT_XY.txt`,
  [
    `page ${vp.width}x${vp.height}`,
    ...items
      .slice()
      .sort((a, b) => b.y - a.y || a.x - b.x)
      .map(
        (i) =>
          `${i.y.toFixed(1).padStart(6)} ${i.x.toFixed(1).padStart(6)} s${i.s.toFixed(1).padStart(4)} | ${i.str}`,
      ),
  ].join('\n'),
);
console.log('size', vp.width, vp.height, 'n', items.length);
for (const i of items.filter((t) => t.y > 700).sort((a, b) => b.y - a.y || a.x - b.x).slice(0, 40)) {
  console.log(i.y.toFixed(1), i.x.toFixed(1), 's' + i.s.toFixed(1), JSON.stringify(i.str));
}
await doc.destroy();
