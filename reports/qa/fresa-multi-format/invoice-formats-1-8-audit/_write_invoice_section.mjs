import { readFileSync, writeFileSync } from 'node:fs';

const page = readFileSync(
  'C:/Users/fizat/.grok/agent-host-daemon/projects/D-KingFisherWings-frontend/agent-tools/015941ec-7b4a-4ad7-883a-c672cc3ef479.txt',
  'utf8',
);
const lines = page.split(/\r?\n/);
const start = lines.findIndex((l) => l.trim() === '### Invoice Formats');
const end = lines.findIndex((l, i) => i > start && l.startsWith('### '));
const official = [];
for (const line of lines.slice(start + 1, end)) {
  const m = line.match(/^\d+\.\s+(.*)$/);
  if (m) official.push(m[1].trim());
}

const registry = readFileSync('src/features/reports/data/fresaReportRegistry.generated.ts', 'utf8');
const entries = [];
const re = /"code":\s*"([^"]+)"[\s\S]*?"name":\s*"([^"]+)"/g;
let match;
while ((match = re.exec(registry))) entries.push({ code: match[1], name: match[2] });

function norm(s) {
  return s.toLowerCase().replace(/[–—]/g, '-').replace(/[^a-z0-9]+/g, ' ').trim();
}
const byNorm = new Map();
for (const e of entries) {
  const k = norm(e.name);
  if (!byNorm.has(k)) byNorm.set(k, []);
  byNorm.get(k).push(e);
}

const manual = {
  'Land Freight/ Transportation Invoice': 'LAND_FREIGHT_TRANSPORTATION_INVOICE_RPM_REF_525',
  'Simple Invoice': 'SIMPLE_INVOICE_RPM_REF_325',
  'Standard Invoice': 'STANDARD_INVOICE_RPM_REF_79',
  'Standard Invoice FCY': 'STANDARD_INVOICE_FCY_RPM_REF_486',
  'Standard Invoice Kampala': 'STANDARD_INVOICE_KAMPALA_RPM_REF_879',
  'Standard Invoice USA': 'STANDARD_INVOICEUSA_RPM_REF_412',
  'Summary Invoice': 'SUMMARY_INVOICE_RPM_REF_202',
  'Warehouse Invoice': 'WAREHOUSE_INVOICE_RPM_REF_201',
};

const rows = official.map((name, i) => {
  const hits = byNorm.get(norm(name)) || [];
  const code = hits.length === 1 ? hits[0].code : manual[name];
  if (!code) throw new Error(`unmapped ${i + 1} ${name}`);
  return { serial: i + 1, code, name };
});

const body = `/**
 * Official Invoice Formats section on
 * https://fresatechnologies.com/sample-report-formats/
 * Order and link text match that page. Codes are the catalogue faces for each row.
 */
export type FresaInvoiceSectionEntry = {
  serial: number;
  code: string;
  name: string;
};

export const FRESA_INVOICE_SECTION: readonly FresaInvoiceSectionEntry[] = ${JSON.stringify(rows, null, 2)};

const BY_CODE = new Map(FRESA_INVOICE_SECTION.map((row) => [row.code.toUpperCase(), row]));

export function fresaInvoiceSectionEntry(code: string): FresaInvoiceSectionEntry | undefined {
  return BY_CODE.get(String(code || '').trim().toUpperCase());
}

export function isFresaInvoiceSectionCode(code: string): boolean {
  return BY_CODE.has(String(code || '').trim().toUpperCase());
}

export function fresaInvoiceSectionName(code: string, fallback: string): string {
  return fresaInvoiceSectionEntry(code)?.name || fallback;
}

export function compareFresaInvoiceSection(aCode: string, bCode: string): number {
  const a = fresaInvoiceSectionEntry(aCode)?.serial ?? 9999;
  const b = fresaInvoiceSectionEntry(bCode)?.serial ?? 9999;
  return a - b;
}
`;

writeFileSync('src/features/reports/constants/fresaInvoiceSection.ts', body);
console.log('wrote', rows.length);
