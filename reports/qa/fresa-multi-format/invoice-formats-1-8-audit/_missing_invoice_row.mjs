import { readFileSync, writeFileSync } from 'node:fs';

function names(path) {
  const lines = readFileSync(path, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (/^\d+\.$/.test(lines[i])) {
      // catalogue has extra chrome lines; dashboard name is the next non-serial line
      let j = i + 1;
      while (j < lines.length && /^(#\d+|NATIVE LAYOUT|REFERENCE ONLY|IN PROGRESS|item \d+)/i.test(lines[j])) j++;
      const name = lines[j] || '';
      if (name && !/^\d+\.$/.test(name) && !name.startsWith('INVOICE FORMATS')) out.push(name);
    }
  }
  return out;
}

const catalog115 = names('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_slice-catalog-invoice.txt');
const catalog116 = names('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_slice-catalog-all.txt');
const dashboard = names('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_slice-dashboard.txt');

function missing(a, b) {
  const setB = new Set(b);
  return a.filter((n) => !setB.has(n));
}

const report = [
  `catalog-invoice ${catalog115.length}`,
  `catalog-all ${catalog116.length}`,
  `dashboard ${dashboard.length}`,
  `in 116 not 115: ${missing(catalog116, catalog115).join(' | ') || '(none by name)'}`,
  `in 115 not 116: ${missing(catalog115, catalog116).join(' | ') || '(none)'}`,
  `dashboard vs catalog-all missing: ${missing(catalog116, dashboard).join(' | ') || '(none)'}`,
  `dashboard extra: ${missing(dashboard, catalog116).join(' | ') || '(none)'}`,
].join('\n');
writeFileSync('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_missing-invoice-row.txt', report);
console.log(report);
console.log('catalog115 last 8:');
console.log(catalog115.slice(-8).join('\n'));
console.log('catalog116 last 8:');
console.log(catalog116.slice(-8).join('\n'));
