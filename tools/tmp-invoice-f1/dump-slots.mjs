import { readFileSync } from 'fs';

const raw = readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const needle = '{"code":"INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA"';
const start = raw.indexOf(needle);
if (start < 0) {
  console.error('not found');
  process.exit(1);
}
let depth = 0;
let end = -1;
for (let i = start; i < raw.length; i++) {
  if (raw[i] === '{') depth++;
  else if (raw[i] === '}') {
    depth--;
    if (depth === 0) {
      end = i + 1;
      break;
    }
  }
}
const obj = JSON.parse(raw.slice(start, end));
console.log(JSON.stringify(obj, null, 2));
