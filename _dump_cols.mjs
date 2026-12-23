import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const marker = 'MEASURED_OFFICIAL_FACES: OfficialMeasuredFace[] = ';
const faces = JSON.parse(src.slice(src.indexOf(marker) + marker.length).trim().replace(/;?\s*$/, ''));
function cols(code, pred) {
  const face = faces.find((f) => f.code === code);
  const ys = new Set();
  const xs = new Set();
  for (const line of face.pages[0].lines || []) {
    const [x1, y1, x2, y2] = line;
    if (!pred(x1, y1, x2, y2)) continue;
    if (Math.abs(y1 - y2) < 0.4) ys.add(Math.round(y1 * 10) / 10);
    if (Math.abs(x1 - x2) < 0.4) xs.add(Math.round(x1 * 10) / 10);
  }
  return { xs: [...xs].sort((a, b) => a - b), ys: [...ys].sort((a, b) => a - b) };
}
const out = {
  f2: cols('INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA', (x1, y1, x2, y2) => Math.min(x1, x2) >= 210 && Math.max(x1, x2) <= 300),
  f5: cols('INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA', (x1, y1, x2, y2) => Math.min(y1, y2) >= 400 && Math.max(y1, y2) <= 570),
  f3: cols('INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE', (x1, y1, x2, y2) => Math.min(y1, y2) >= 450 && Math.max(y1, y2) <= 540),
  f4: cols('INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE', (x1, y1, x2, y2) => Math.min(y1, y2) >= 500 && Math.max(y1, y2) <= 550),
};
writeFileSync('_dump_cols.txt', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
