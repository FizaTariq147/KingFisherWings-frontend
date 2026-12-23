import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { FRESA_INVOICE_SECTION } from '../../constants/fresaInvoiceSection';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/batch-now',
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
  lines: [
    {
      description: 'Ocean Freight international carriage and handling',
      qty: '1',
      amount: '12,000.00',
      currency: 'AED',
    },
  ],
  total: '12,000.00',
};

describe('tmp invoice batch generate', () => {
  it('generates the official invoice section', { timeout: 300_000 }, async () => {
    mkdirSync(OUT, { recursive: true });
    const failures: string[] = [];
    for (const row of FRESA_INVOICE_SECTION) {
      try {
        const generated = await generateCatalogLayoutPdf(row.code, data, { purpose: 'generate' });
        if (!generated?.blob) throw new Error('no blob');
        const name = `${String(row.serial).padStart(3, '0')}-${row.code}.pdf`;
        writeFileSync(path.join(OUT, name), Buffer.from(await generated.blob.arrayBuffer()));
      } catch (error) {
        failures.push(`${row.serial} ${row.code}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    writeFileSync(path.join(OUT, '_failures.txt'), failures.join('\n') || 'none');
    if (failures.length) throw new Error(failures.join('\n'));
  });
});
