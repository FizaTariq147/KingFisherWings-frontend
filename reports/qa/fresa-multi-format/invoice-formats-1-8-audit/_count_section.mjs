import { readFileSync } from 'node:fs';

const src = readFileSync('src/features/reports/constants/fresaInvoiceSection.ts', 'utf8');
const codes = [...src.matchAll(/"code": "([^"]+)"/g)].map((m) => m[1]);
const names = [...src.matchAll(/"name": "([^"]+)"/g)].map((m) => m[1]);
console.log('codes', codes.length, 'unique', new Set(codes).size);
const seen = new Map();
for (const code of codes) seen.set(code, (seen.get(code) || 0) + 1);
for (const [code, n] of seen) if (n > 1) console.log('dup', code, n);
console.log('names', names.length);
