import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format3-user-preview',
);

describe('tmp format 3 visual', () => {
  it('generates bound summary invoice', { timeout: 60_000 }, async () => {
    mkdirSync(OUT, { recursive: true });
    const generated = await generateCatalogLayoutPdf(
      'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
      {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        invoiceNumber: 'JOB/FE/11/26/00229',
        jobNumber: 'JOB/FE/11/26/00229',
        invoiceDate: '11/28/2026',
        billToLines: [
          'Hassan Ahmed',
          'house no a39, street 90, Peoples colony no 1, faisalabad, Pakistan',
          'Faisalabad, Air',
          '+97134879910',
          'thebusiness9@gmail.com',
        ],
        consigneeLines: ['Zoyan Logistics'],
        shipperLines: ['JOB/FE/11/26/00029'],
        mblNo: 'FEC128932',
        placeOfReceipt: 'AEAUH',
        portOfLoading: 'AEAUH',
        portOfDischarge: 'AEFIU',
        placeOfDelivery: 'ATFGT',
        vesselFlight: 'MBL No. NSA.JEA.18/26917 / HBL No. 500138',
        etd: '24-NOV-2020',
        eta: '01-NOV-2020',
        currencyCode: 'AED',
        containerNo: 'MSCU1234567',
        commodity: 'General merchandise',
        pieces: '12',
        grossWeight: '1116.000',
        measurement: '20.000',
        remarks: 'Live remarks',
        lines: [
          { description: 'Ocean Freight', qty: '1', rate: '10,000.00', amount: '10,000.00', currency: 'AED' },
          { description: 'Documentation Charges', qty: '1', rate: '1,500.00', amount: '1,500.00', currency: 'AED' },
          { description: 'Handling Charges', qty: '1', rate: '500.00', amount: '500.00', currency: 'AED' },
        ],
        tax: '600.00',
        total: '12,000.00',
      },
      { purpose: 'generate' },
    );
    writeFileSync(
      path.join(OUT, 'GENERATED.pdf'),
      Buffer.from(await generated.blob.arrayBuffer()),
    );

    const sparse = await generateCatalogLayoutPdf(
      'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
      {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        invoiceNumber: 'JOB/FE/11/26/00229',
        jobNumber: 'JOB/FE/11/26/00229',
        billToLines: ['Hassan Ahmed'],
        currencyCode: 'AED',
        lines: [{ description: 'Ocean Freight', amount: '12,000.00', currency: 'AED' }],
        total: '12,000.00',
      },
      { purpose: 'generate' },
    );
    writeFileSync(
      path.join(OUT, 'GENERATED-sparse.pdf'),
      Buffer.from(await sparse.blob.arrayBuffer()),
    );

    for (const code of [
      'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
      'INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND',
    ]) {
      const other = await generateCatalogLayoutPdf(
        code,
        {
          entityBound: true,
          companyName: 'Zoyan Logistics',
          invoiceNumber: 'JOB/FE/11/26/00229',
          jobNumber: 'JOB/FE/11/26/00229',
          billToLines: ['Hassan Ahmed'],
          currencyCode: 'AED',
          containerNo: 'MSCU1234567',
          commodity: 'General merchandise',
          pieces: '12',
          grossWeight: '1116',
          measurement: '20',
          tax: '600.00',
          lines: [
            { description: 'Ocean Freight', qty: '1', amount: '10,000.00', currency: 'AED' },
            { description: 'Documentation Charges', qty: '1', amount: '1,500.00', currency: 'AED' },
            { description: 'Handling Charges', qty: '1', amount: '500.00', currency: 'AED' },
          ],
          total: '12,000.00',
        },
        { purpose: 'generate' },
      );
      writeFileSync(
        path.join(OUT, `${code}.pdf`),
        Buffer.from(await other.blob.arrayBuffer()),
      );
    }
  });
});
