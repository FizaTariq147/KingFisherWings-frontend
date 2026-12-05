import { readFileSync, writeFileSync } from 'fs';

const json = JSON.parse(
  readFileSync('src/features/reports/data/otherReportsFormatUiLayouts.json', 'utf8'),
);
const out =
  `import type { InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';\n\n` +
  `/** Auto-generated Other Reports — synced from otherReportsFormatUiLayouts.json */\n` +
  `export const OTHER_REPORTS_FORMAT_UI_LAYOUTS: InvoiceFormatUiLayout[] = ${JSON.stringify(json, null, 2)} as InvoiceFormatUiLayout[];\n`;
writeFileSync('src/features/reports/data/otherReportsFormatUiLayouts.generated.ts', out);
const air = json.find((r) => r.code === 'AIR_QUOTATION_REPORT_FORMAT');
const title = air?.blocks?.find((b) => b.type === 'docTitle');
console.log(`synced ${json.length}; AIR`, title);
