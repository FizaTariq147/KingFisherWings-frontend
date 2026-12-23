import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const marker = 'MEASURED_OFFICIAL_FACES: OfficialMeasuredFace[] = ';
const faces = JSON.parse(src.slice(src.indexOf(marker) + marker.length).trim().replace(/;?\s*$/, ''));
const face = faces.find((f) => f.code === 'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA');
const page = face.pages[0];
let out = 'F2 lines with x in 210-300 or y span charge\n';
for (const line of page.lines || []) {
  const [x1, y1, x2, y2] = line;
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  if (maxX >= 220 && minX <= 300) out += JSON.stringify(line) + '\n';
}
const f5 = faces.find((f) => f.code === 'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA');
out += '\nF5 charge lines y 400-560\n';
for (const line of f5.pages[0].lines || []) {
  const y1 = line[1];
  const y2 = line[3];
  if (Math.max(y1, y2) >= 400 && Math.min(y1, y2) <= 560) out += JSON.stringify(line) + '\n';
}
writeFileSync('_dump_f2_lines.txt', out);
console.log('lines', (page.lines || []).length);
