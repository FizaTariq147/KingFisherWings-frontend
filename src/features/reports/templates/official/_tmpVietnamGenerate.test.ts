import { describe, it } from 'vitest';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';

describe('tmp vietnam invoice generate', () => {
  it('generates leftover vietnam invoice', { timeout: 60_000 }, async () => {
    const generated = await generateCatalogLayoutPdf(
      'LEFTOVER_VIETNAM_INVOICE',
      {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        invoiceNumber: 'JOB/FE/11/26/00029',
        jobNumber: 'JOB/FE/11/26/00029',
        currencyCode: 'AED',
        lines: [{ description: 'Ocean Freight', qty: '1', amount: '12,000.00', currency: 'AED' }],
        total: '12,000.00',
      },
      { purpose: 'generate' },
    );
    if (!generated?.blob) throw new Error('missing blob');
  });
});
