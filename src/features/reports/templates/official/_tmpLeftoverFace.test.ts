import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-formats-1-8-audit',
);

describe('tmp leftover invoice face', () => {
  it('generates unbound tax india pin face', { timeout: 60_000 }, async () => {
    mkdirSync(OUT, { recursive: true });
    const simple = await generateOfficialMeasuredPdf('FG_SIMPLE_INVOICE_RPM_REF_861', {
      entityBound: false,
    });
    writeFileSync(
      path.join(OUT, 'NOW-SIMPLE-UNBOUND.pdf'),
      Buffer.from(await simple.blob.arrayBuffer()),
    );
    const generated = await generateOfficialMeasuredPdf('TAX_INVOICE_INDIA_RPM_REF_351', {
      entityBound: false,
    });
    writeFileSync(
      path.join(OUT, 'NOW-TAX-UNBOUND.pdf'),
      Buffer.from(await generated.blob.arrayBuffer()),
    );
    const bound = await generateOfficialMeasuredPdf('TAX_INVOICE_INDIA_RPM_REF_351', {
      entityBound: true,
      companyName: 'Zoyan Logistics',
      invoiceNumber: 'JOB/FE/11/26/00029',
      billToLines: ['Hassan Ahmed', 'Faisalabad, Pakistan'],
      consigneeLines: ['Hassan Ahmed'],
      shipperLines: ['Zoyan Logistics'],
      currencyCode: 'AED',
      lines: [{ description: 'Ocean Freight', qty: '1', amount: '12,000.00', currency: 'AED' }],
      total: '12,000.00',
    });
    writeFileSync(
      path.join(OUT, 'NOW-TAX-BOUND.pdf'),
      Buffer.from(await bound.blob.arrayBuffer()),
    );
  });
});
