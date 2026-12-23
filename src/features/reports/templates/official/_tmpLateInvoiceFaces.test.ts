import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now');

const data = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress:
    'QuickParcel hub - Dubai Airport Free Zone, Recipient - Khalifa City A, Abu Dhabi, Dubai, AE',
  companyPhone: '+971541266616',
  companyEmail: 'oliviacontentmarketing@gmail.com',
  invoiceNumber: 'JOB/FE/11/26/00029',
  jobNumber: 'JOB/FE/11/26/00029',
  billToLines: [
    'Hassan Ahmed',
    'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
    'Faisalabad, AE',
    '+97134878928',
    'hafsaanwaar8@gmail.com',
  ],
  consigneeLines: [
    'Hassan Ahmed, house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan, Faisalabad, AE, +97134878928',
  ],
  shipperLines: [
    'Hassan Ahmed, house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
  ],
  mblNo: 'FEC128932',
  mawbNo: 'FEC128932',
  hblNo: 'XYZ98630',
  shipmentNumber: 'JOB/FE/11/26/00029',
  placeOfReceipt: 'AEAMU',
  portOfLoading: 'AEAMU',
  portOfDischarge: 'ATFG7',
  placeOfDelivery: 'ATFG7',
  pol: 'AEAMU',
  pod: 'ATFG7',
  vesselFlight: 'LIBRA',
  etd: '24-NOV-2026',
  eta: '01-NOV-2026',
  referenceNo: 'FEC128932',
  currencyCode: 'AED',
  containerNo: 'CUD89304, FCIU828705',
  commodity: 'machines',
  pieces: '2',
  grossWeight: '200',
  measurement: '0.66',
  lines: [{ description: 'Ocean Freight', qty: '1', amount: '12,000.00', currency: 'AED' }],
  total: '12,000.00',
};

const codes = [
  '003-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
  '006-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA',
  '007-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE',
  '010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE',
  '022-PURCHASE_INVOICE_REPORT_FORMAT_1',
  '098-LEFTOVER_TAX_INVOICE_INDIA',
  '116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT',
  '009-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA',
  '011-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND',
  '013-INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA',
  '015-INVOICE_REPORT_FORMAT_15_INVOICE_FCY',
  '020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA',
];

describe('tmp late invoice faces', () => {
  it('regenerates confirmed defective invoice faces', { timeout: 180_000 }, async () => {
    mkdirSync(OUT, { recursive: true });
    for (const name of codes) {
      const code = name.replace(/^\d+-/, '');
      const generated = await generateCatalogLayoutPdf(code, data, { purpose: 'generate' });
      writeFileSync(path.join(OUT, `${name}.pdf`), Buffer.from(await generated.blob.arrayBuffer()));
    }
  });
});
