import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const marker = 'MEASURED_OFFICIAL_FACES: OfficialMeasuredFace[] = ';
const start = src.indexOf(marker) + marker.length;
const faces = JSON.parse(src.slice(start).trim().replace(/;?\s*$/, ''));
const face = faces.find((f) => f.code === 'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE');
const page = face.pages[0];
let out = 'LINES near reference\n';
for (const line of page.lines || []) {
  const y1 = line[1];
  const y2 = line[3];
  const y = Math.min(y1, y2);
  const yb = Math.max(y1, y2);
  if (yb >= 520 && y <= 610) {
    out += JSON.stringify(line) + '\n';
  }
}
out += '\nRECTS\n';
for (const rect of page.rects || []) {
  if (rect[1] >= 520 && rect[1] <= 610) out += JSON.stringify(rect) + '\n';
}
const f7 = faces.find((f) => f.code === 'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE');
out += '\nF7 Address texts\n';
for (const run of f7.pages[0].texts || []) {
  if (/Address|TAX INVOICE/i.test(String(run[0]))) out += JSON.stringify(run) + '\n';
}
const f3 = faces.find((f) => f.code === 'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE');
out += '\nF3 tax texts\n';
for (const run of f3.pages[0].texts || []) {
  const y = run[2] || 0;
  if (y >= 440 && y <= 480) out += JSON.stringify(run) + '\n';
}
writeFileSync('_dump_f4_lines.txt', out);
console.log('ok');
