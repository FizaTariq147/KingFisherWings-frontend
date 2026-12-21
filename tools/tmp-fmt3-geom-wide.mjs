import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const marker = '"code":"INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE"';
const start = src.indexOf(marker);
if (start < 0) throw new Error('format 3 missing');
const slice = src.slice(start, start + 250000);
const next = slice.indexOf('"code":"', 10);
const face = JSON.parse(
  `{${slice.slice(0, next > 0 ? next : slice.length).replace(/,\s*$/, '')}}`,
);
const page = face.pages[0];
const lines = (page.lines || []).filter((l) => {
  const y1 = l[1];
  const y2 = l[3];
  return Math.min(y1, y2) > 390 && Math.max(y1, y2) < 540;
});
const rects = (page.rects || []).filter((r) => r[1] > 390 && r[1] < 540);
writeFileSync(
  'reports/qa/fresa-multi-format/invoice-format3-user-preview/fmt3-geom-wide.json',
  JSON.stringify({ lines, rects }, null, 2),
);
console.log('lines', lines.length, 'rects', rects.length);
