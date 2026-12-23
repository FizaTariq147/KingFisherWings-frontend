import { readFileSync } from 'node:fs';
import { FRESA_INVOICE_SECTION } from '../../../src/features/reports/constants/fresaInvoiceSection.ts';

const registry = readFileSync('src/features/reports/data/fresaReportRegistry.generated.ts', 'utf8');
for (const row of FRESA_INVOICE_SECTION) {
  const i = registry.indexOf(`"code": "${row.code}"`);
  if (i < 0) {
    console.log('NOREG', row.serial, row.code);
    continue;
  }
  const slice = registry.slice(i, i + 280);
  const family = slice.match(/"family":\s*"([^"]+)"/)?.[1];
  if (family !== 'commercial' && family !== 'finance') console.log('FAM', row.serial, row.code, family);
}
