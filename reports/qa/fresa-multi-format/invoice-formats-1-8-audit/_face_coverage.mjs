import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

// Lightweight coverage check without TS: parse section codes and alias map + measured face codes.
const section = readFileSync('src/features/reports/constants/fresaInvoiceSection.ts', 'utf8');
const codes = [...section.matchAll(/"code": "([^"]+)"/g)].map((m) => m[1]);
const aliasesSrc = readFileSync('src/features/reports/templates/official/invoiceFormatMeasuredAliases.ts', 'utf8');
const aliases = {};
for (const m of aliasesSrc.matchAll(/([A-Z0-9_]+):\s*'([A-Z0-9_]+)'/g)) aliases[m[1]] = m[2];
const facesSrc = readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const faceCodes = new Set([...facesSrc.matchAll(/"code":"([^"]+)"/g)].map((m) => m[1].toUpperCase()));

const missing = [];
for (const code of codes) {
  const key = code.toUpperCase();
  const alias = aliases[key] || key;
  if (!faceCodes.has(key) && !faceCodes.has(alias)) missing.push(`${code} -> ${alias}`);
}
const report = `section ${codes.length}\nfaces ${faceCodes.size}\nmissing ${missing.length}\n${missing.join('\n')}\n`;
writeFileSync('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_face-coverage.txt', report);
console.log(report);
