import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now',
);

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
  hblNo: 'XYZ98630',
  placeOfReceipt: 'AEAMU',
  portOfLoading: 'AEAMU',
  portOfDischarge: 'ATFG7',
  placeOfDelivery: 'ATFG7',
  vesselFlight: 'LIBRA',
  etd: '24-NOV-2026',
  eta: '01-NOV-2026',
  shipmentNumber: 'JOB/FE/11/26/00029',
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

describe('tmp regen invoice subset', () => {
  it('regenerates repaired and leftover invoice faces', { timeout: 300_000 }, async () => {
    mkdirSync(OUT, { recursive: true });
    for (const code of [
      'LEFTOVER_TAX_INVOICE_INDIA',
      'LEFTOVER_STANDARD_INVOICE_LAND',
      'SUMMARY_INVOICE_RPM_REF_202',
      'SIMPLE_INVOICE_RPM_REF_325',
      'LEFTOVER_SIMPLE_INVOICE_JASPER',
      'LEFTOVER_INVOICE_FORMAT6',
      'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
      'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
      'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
      'INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA',
      'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
      'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE',
      'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
      'INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA',
      'INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE',
      'INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED',
      'INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA',
      'INVOICE_REPORT_FORMAT_14_INVOICE',
      'INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED',
      'INVOICE_REPORT_FORMAT_17_INVOICE_JASPER',
      'INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA',
      'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE',
      'INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND',
      'INVOICE_REPORT_FORMAT_15_INVOICE_FCY',
      'INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE',
      'INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM',
      'INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE',
    ]) {
      const generated = await generateCatalogLayoutPdf(code, data, { purpose: 'generate' });
      writeFileSync(
        path.join(OUT, `FIX-${code}.pdf`),
        Buffer.from(await generated.blob.arrayBuffer()),
      );
    }
  });
});
