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
const obj = JSON.parse(objFix(t.slice(start, end)));
const lines = obj.pages[0].lines;
const longH = lines.filter(
  (l) => Math.abs(l[1] - l[3]) < 0.75 && Math.abs(l[2] - l[0]) > 300,
);
const longV = lines.filter(
  (l) => Math.abs(l[0] - l[2]) < 0.75 && Math.abs(l[3] - l[1]) > 400,
);
console.log(
  'longH',
  longH.map((l) => ({ y: (l[1] + l[3]) / 2, x1: Math.min(l[0], l[2]), x2: Math.max(l[0], l[2]) })),
);
console.log(
  'longV',
  longV.map((l) => ({ x: (l[0] + l[2]) / 2, y1: Math.min(l[1], l[3]), y2: Math.max(l[1], l[3]) })),
);
const nearTop = lines.filter((l) => Math.abs(l[1] - 822) < 2 || Math.abs(l[3] - 822) < 2);
console.log('near y822', nearTop.slice(0, 10));

function objFix(s) {
  // measured faces use bare arrays; already JSON-compatible
  return s;
}
