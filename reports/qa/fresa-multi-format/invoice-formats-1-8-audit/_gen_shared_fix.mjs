import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve('D:/KingFisherWings-frontend');
const outDir = path.join(root, 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix');
mkdirSync(outDir, { recursive: true });

const { generateCatalogLayoutPdf } = await import(
  pathToFileURL(path.join(root, 'src/features/reports/utils/generateCatalogLayoutPdf.ts')).href
);

const data = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress:
    'Office 12, Jebel Ali Free Zone, Dubai, United Arab Emirates, Near Gate 4 Warehouse Complex',
  companyPhone: '+971500000000',
  companyEmail: 'ops@zoyan.example',
  invoiceNumber: 'INV/FE/11/26/00029',
  jobNumber: 'JOB/FE/11/26/00029',
  billToLines: [
    'Hassan Ahmed',
    'House 18 Street 4, Peoples Colony, Faisalabad, Punjab, Pakistan',
  ],
  consigneeLines: [
    'Hassan Ahmed',
    'House 18 Street 4, Peoples Colony, Faisalabad, Punjab, Pakistan',
  ],
  shipperLines: ['Zoyan Logistics', 'Jebel Ali Free Zone, Dubai'],
  mblNo: 'FEC128932',
  hblNo: 'XYZ98630',
  containerNo: 'CUD89304, FCIU828705',
  pieces: '2',
  grossWeight: '200',
  measurement: '0.66',
  commodity: 'General cargo for export packing',
  currencyCode: 'AED',
  etd: '24-NOV-2026',
  eta: '01-NOV-2026',
  lines: [
    {
      description: 'Ocean Freight international carriage charges',
      qty: '1',
      amount: '12,000.00',
      currency: 'AED',
    },
  ],
  total: '12,000.00',
};

const codes = [
  'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
];

for (const code of codes) {
  const result = await generateCatalogLayoutPdf(code, data, { purpose: 'generate' });
  if (!result?.blob) {
    console.log('FAIL', code, 'no blob');
    continue;
  }
  const buf = Buffer.from(await result.blob.arrayBuffer());
  const file = path.join(outDir, `${code}.pdf`);
  writeFileSync(file, buf);
  console.log('OK', code, buf.length);
}
