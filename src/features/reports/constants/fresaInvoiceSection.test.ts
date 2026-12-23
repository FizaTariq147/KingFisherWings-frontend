import { describe, expect, it } from 'vitest';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';
import { fresaColumnForFamily } from './fresaPageColumns';
import { FRESA_INVOICE_SECTION, isFresaInvoiceSectionCode } from './fresaInvoiceSection';
import { fresaCatalogBandForTemplate, groupColumnIntoBands } from '../utils/fresaCatalogBand';
import type { ReportTemplate } from '../types/reportCatalog.types';

describe('official Fresa Invoice Formats section', () => {
  it('lists the 116 official invoice-section rows in page order', () => {
    expect(FRESA_INVOICE_SECTION).toHaveLength(116);
    expect(FRESA_INVOICE_SECTION[0]?.name).toBe('Invoice Report Format-1 Tax Invoice India');
    expect(FRESA_INVOICE_SECTION[21]?.name).toBe('Purchase Invoice Report Format-1');
    expect(FRESA_INVOICE_SECTION[24]?.name).toBe(
      'Proforma Invoice Report Format-1 Proforma Invoice All Charges',
    );
    expect(FRESA_INVOICE_SECTION[25]?.name).toBe(
      'Proforma Invoice Report Format-2 Proforma Invoice All Charges',
    );
    expect(FRESA_INVOICE_SECTION[115]?.name).toBe('Proforma Invoice All Charges Report Format');
  });

  it('catalogue Invoice Formats band matches the official section names and order', () => {
    const entries = listAllRegisteredFormatCatalogEntries();
    const byCode = new Map(entries.map((entry) => [entry.code.toUpperCase(), entry]));
    const missing = FRESA_INVOICE_SECTION.filter((row) => !byCode.has(row.code.toUpperCase()));
    expect(missing.map((row) => row.code)).toEqual([]);

    const accounts: ReportTemplate[] = entries
      .filter((entry) => fresaColumnForFamily(entry.family) === 'accounts')
      .map((entry) => ({
        id: entry.code,
        code: entry.code,
        name: entry.name,
        family: entry.family,
        contexts: entry.contexts,
        formats: ['PDF'],
        description: '',
      }));

    const invoice = groupColumnIntoBands('accounts', accounts, (a, b) =>
      a.name.localeCompare(b.name),
    ).find((band) => band.id === 'invoice');

    expect(invoice?.items).toHaveLength(116);
    expect(invoice?.items.map((item) => item.name)).toEqual(
      FRESA_INVOICE_SECTION.map((row) => row.name),
    );
    expect(invoice?.items.map((item) => item.code)).toEqual(
      FRESA_INVOICE_SECTION.map((row) => row.code),
    );

    for (const row of FRESA_INVOICE_SECTION) {
      expect(
        fresaCatalogBandForTemplate({
          id: row.code,
          code: row.code,
          name: row.name,
          family: 'commercial',
          contexts: ['invoice'],
          formats: ['PDF'],
          description: '',
        }),
      ).toBe('invoice');
    }

    const outstanding = byCode.get(
      'OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES',
    );
    expect(outstanding?.contexts).toContain('invoice');
  });

  it('keeps every official invoice row in Invoice Formats even when live family is not accounts', () => {
    const liveOther: ReportTemplate[] = FRESA_INVOICE_SECTION.map((row) => ({
      id: row.code,
      code: row.code,
      name: row.name,
      family: 'other',
      contexts: ['invoice'],
      formats: ['PDF'],
      description: '',
    }));
    const accounts = liveOther.filter((row) =>
      fresaColumnForFamily(row.family) === 'accounts' || isFresaInvoiceSectionCode(row.code),
    );
    const invoice = groupColumnIntoBands('accounts', accounts, (a, b) =>
      a.name.localeCompare(b.name),
    ).find((band) => band.id === 'invoice');
    expect(invoice?.items).toHaveLength(116);
  });
});
