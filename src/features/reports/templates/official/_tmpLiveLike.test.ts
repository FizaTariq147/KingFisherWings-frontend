import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-formats-1-8-audit',
);

describe('tmp live-like invoices', () => {
  it('generates Formats 1-5, 7, 8 from the live job shape', { timeout: 180_000 }, async () => {
    mkdirSync(OUT, { recursive: true });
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
      sealNo: 'FCIU828705',
      commodity: 'machines',
      pieces: '2',
      grossWeight: '200',
      measurement: '0.66',
      lines: [{ description: 'Ocean Freight', qty: '1', amount: '12,000.00', currency: 'AED' }],
      total: '12,000.00',
    };
    for (const code of [
      'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
      'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
      'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
      'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE',
      'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
      'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE',
      'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
    ]) {
      const generated = await generateCatalogLayoutPdf(code, data, { purpose: 'generate' });
      writeFileSync(
        path.join(OUT, `LIVE-${code}.pdf`),
        Buffer.from(await generated.blob.arrayBuffer()),
      );
    }
  });
});
