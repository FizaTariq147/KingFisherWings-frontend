import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const require = createRequire(import.meta.url);

// Avoid importing generateCatalogLayoutPdf (pulls BL PDF assets under tsx).
// Use the compiled-friendly vitest path via dynamic import of measured generator
// through a tiny vitest-less entry that only loads generateOfficialMeasuredPdf.
const { generateOfficialMeasuredPdf } = await import(
  '../../../../src/features/reports/templates/official/generateOfficialMeasuredPdf.ts'
);

const OUT = path.resolve('reports/qa/fresa-multi-format/invoice-format2-tax-india');
fs.mkdirSync(OUT, { recursive: true });

const logoBytes = fs.readFileSync('public/kingfisher-logo.png');
const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;

const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Suite 1204, Business Bay Tower, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zoyan.example',
  companyWeb: 'www.zoyan.example',
  logoUrl,
  printedBy: 'ops@zoyan.example',
  invoiceNumber: 'MAAINV1800727',
  jobNumber: 'CEXP190148',
  referenceNo: '987898',
  hblNo: 'PLMAAJEA00080',
  mawbNo: 'MBLC9878909999',
  departure: 'CHENNAI (EX MADRAS), INDIA',
  destination: 'JEBEL ALI, UNITED ARAB EMIRATES',
  flightDate: 'MSC MARINA / 876',
  currency: 'INR',
  shipperLines: [
    '4G LOGISTICS INDIA PVT LTD',
    '10, DBS CENTRE, NUNGAMBAKKAM HIGH ROAD,',
    'NUNGAMBAKKAM, CHENNAI, TAMILNADU, INDIA, 600084',
  ],
  consigneeLines: ['AL NASER TRADING COMPANY LLC'],
  billToLines: [
    '4G LOGISTICS INDIA PVT LTD',
    '10, DBS CENTRE, NUNGAMBAKKAM HIGH ROAD,',
    'NUNGAMBAKKAM, CHENNAI, TAMILNADU, INDIA, 600084',
  ],
};

const result = await generateOfficialMeasuredPdf(
  'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
  LIVE,
);
console.log('blob', result.blob.size);
const bytes = Buffer.from(await result.blob.arrayBuffer());
fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
const page = await doc.getPage(1);
console.log({ rotate: page.rotate, numPages: doc.numPages });
const content = await page.getTextContent();
const items = content.items
  .filter((i) => i.str && String(i.str).trim())
  .map((i) => ({
    str: String(i.str),
    x: +Number(i.transform[4]).toFixed(1),
    y: +Number(i.transform[5]).toFixed(1),
    s: +Math.abs(Number(i.transform[0] || i.transform[3] || 0)).toFixed(1),
  }));
fs.writeFileSync(path.join(OUT, '_gen-texts.json'), JSON.stringify(items, null, 2));
const text = items.map((i) => i.str).join(' ');
const checks = [
  'TAX INVOICE',
  'Client',
  'Invoice No',
  'Shipper',
  'Consignee',
  'Remarks',
  'Charges',
  'SAC Code',
  'Amount / Qty',
  'Ex.Rate',
  'FCY Amount',
  'SGST %',
  'Total Amount',
  'GST18',
  'Rupee',
  'Container No',
  'Volume',
  'Bank Details',
  'Beneficiary',
  'Printed By',
  'Created By',
  'Powered By',
  'FRESA',
  '4G LOGISTICS',
  'Zoyan Logistics',
  'YOUR COMPANY',
  'HDFC',
  'AL NASER',
  'FRESA DEMO',
];
for (const c of checks) console.log(text.includes(c) ? 'Y' : 'N', c);

console.log('--- letterhead / key ---');
for (const i of items.filter((t) =>
  /Zoyan|TAX INVOICE|Beneficiary|Printed|Created|Powered|Volume|Amount \/ Qty|Ex\.Rate|Shipper|Consignee|Client|HDFC|YOUR COMPANY|FRESA DEMO|www\.|WEB/i.test(
    t.str,
  ),
)) {
  console.log(JSON.stringify(i));
}
await doc.destroy();
void require;
