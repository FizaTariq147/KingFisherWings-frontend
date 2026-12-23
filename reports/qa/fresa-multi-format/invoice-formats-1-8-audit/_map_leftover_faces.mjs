import { readFileSync, writeFileSync } from 'node:fs';

const section = readFileSync('src/features/reports/constants/fresaInvoiceSection.ts', 'utf8');
const rows = [...section.matchAll(/"code": "([^"]+)",\s*"name": "([^"]+)"/g)].map((m) => ({
  code: m[1],
  name: m[2],
}));
const manifest = readFileSync('reports/references/manifest.csv', 'utf8').split(/\r?\n/);
const byName = new Map();
for (const line of manifest.slice(1)) {
  const cols = line.split(',');
  const code = cols[0];
  const name = cols[2];
  if (code && name) byName.set(name.trim().toLowerCase(), code);
}
const facesSrc = readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const faceCodes = new Set([...facesSrc.matchAll(/"code":"([^"]+)"/g)].map((m) => m[1].toUpperCase()));

const out = [];
for (const row of rows) {
  if (!row.code.startsWith('LEFTOVER_')) continue;
  const manifestCode = byName.get(row.name.trim().toLowerCase()) || '';
  const face = faceCodes.has(row.code) ? row.code : faceCodes.has(manifestCode) ? manifestCode : '';
  out.push(`${row.code}\t${row.name}\tmanifest=${manifestCode || '-'}\tface=${face || 'NONE'}`);
}
writeFileSync('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_leftover-face-map.txt', out.join('\n'));
console.log(out.join('\n'));
console.log('none', out.filter((l) => l.endsWith('NONE')).length);
