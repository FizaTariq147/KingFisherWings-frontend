import { readFileSync, writeFileSync } from 'fs';
import { createRequire } from 'module';

// Parse face lines shape for Format-3 from generated file
const s = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const marker = '"code":"INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE"';
const idx = s.indexOf(marker);
const slice = s.slice(idx, idx + 12000);
const linesIdx = slice.indexOf('"lines":[');
console.log('linesIdx', linesIdx);
console.log(slice.slice(linesIdx, linesIdx + 200));
