import { readFileSync } from 'fs';
const s = readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const i = s.indexOf('"code":"FCL_QUOTATION_REPORT_FORMAT"');
console.log('idx', i);
if (i >= 0) console.log(s.slice(i, i + 800));
