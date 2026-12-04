import fs from 'node:fs';

const src = fs.readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const marker = '"code":"INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE"';
const i = src.indexOf(marker);
if (i < 0) {
  console.log('not found');
  process.exit(1);
}
let start = i;
while (start > 0 && src[start] !== '{') start -= 1;
let depth = 0;
let end = start;
for (; end < src.length; end += 1) {
  if (src[end] === '{') depth += 1;
  else if (src[end] === '}') {
    depth -= 1;
    if (depth === 0) {
      end += 1;
      break;
    }
  }
}
const obj = src.slice(start, end);
fs.writeFileSync(
  'reports/qa/fresa-multi-format/invoice-format3-summary/_slots3.json',
  obj,
);
console.log(obj);
