import { readFileSync } from 'node:fs';
const src = readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const re = /"code":"([^"]*STANDARD_INVOICE[^"]*)"/g;
let m;
const codes = new Set();
while ((m = re.exec(src))) codes.add(m[1]);
console.log([...codes].filter((c) => /RPM_REF_79|STANDARD_INVOICE_RPM/.test(c) || c === 'STANDARD_INVOICE').join('\n') || 'none');
console.log('count', codes.size);
