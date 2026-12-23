import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';

const data = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress:
    'QuickParcel hub - Dubai Airport Free Zone, Recipient - Khalifa City A, Abu Dhabi, Dubai, AE',
  billToLines: [
    'Hassan Ahmed',
    'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
    'Faisalabad, AE',
  ],
  consigneeLines: [
    'Hassan Ahmed, house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan, Faisalabad, AE',
  ],
  shipperLines: [
    'Hassan Ahmed, house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
  ],
  invoiceNumber: 'JOB/FE/11/26/00029',
  jobNumber: 'JOB/FE/11/26/00029',
  currencyCode: 'AED',
  containerNo: 'CUD89304, FCIU828705',
  pieces: '2',
  grossWeight: '200',
  measurement: '0.66',
  lines: [{ description: 'Ocean Freight international carriage and handling', qty: '1', amount: '12,000.00', currency: 'AED' }],
  total: '12,000.00',
};

describe('tmp f8', () => {
  it('generates format 8', { timeout: 60_000 }, async () => {
    const generated = await generateCatalogLayoutPdf('INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC', data, { purpose: 'generate' });
    if (!generated?.blob) throw new Error('no blob');
    const out = path.resolve('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix');
    mkdirSync(out, { recursive: true });
    writeFileSync(path.join(out, 'f8-debug.pdf'), Buffer.from(await generated.blob.arrayBuffer()));
  });
});
