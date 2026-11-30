import { readFileSync } from 'fs';

const t = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = '"code":"INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA"';
const i = t.indexOf(needle);
let start = i;
for (let k = i; k >= 0; k -= 1) {
  if (t[k] === '{') {
    start = k;
    break;
  }
}
let depth = 0;
let end = start;
for (let k = start; k < t.length; k += 1) {
  const c = t[k];
  if (c === '{') depth += 1;
  else if (c === '}') {
    depth -= 1;
    if (depth === 0) {
      end = k + 1;
      break;
    }
  }
}
const obj = t.slice(start, end);
console.log('len', obj.length);
console.log('has rotateDeg', obj.includes('rotateDeg'));
console.log('match', obj.match(/rotateDeg":(\d+)/));
console.log(obj.slice(0, 900));
