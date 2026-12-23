import { describe, expect, it } from 'vitest';
import {
  parseProformaInvoiceReportFormatNumber,
  shouldExposeProformaInvoiceReportFormatInCatalogue,
} from './proformaInvoiceReportFormatCatalog';
import { listCommercialExtraFormats } from '../constants/commercialExtraFormatCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';

describe('proformaInvoiceReportFormatCatalog', () => {
  it('parses Format-1…17 numbers', () => {
    expect(
      parseProformaInvoiceReportFormatNumber(
        'PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES',
      ),
    ).toBe(1);
    expect(
      parseProformaInvoiceReportFormatNumber(
        'PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES',
      ),
    ).toBe(2);
    expect(parseProformaInvoiceReportFormatNumber('PROFORMA_INVOICE_REPORT_FORMAT_16')).toBe(
      16,
    );
    expect(parseProformaInvoiceReportFormatNumber('PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT')).toBe(
      undefined,
    );
  });

  it('exposes Format-1 and Format-2 from the official Invoice Formats section', () => {
    expect(
      shouldExposeProformaInvoiceReportFormatInCatalogue(
        'PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES',
      ),
    ).toBe(true);
    expect(
      shouldExposeProformaInvoiceReportFormatInCatalogue(
        'PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES',
      ),
    ).toBe(true);
    expect(
      shouldExposeProformaInvoiceReportFormatInCatalogue('PROFORMA_INVOICE_REPORT_FORMAT_16'),
    ).toBe(false);
    expect(
      shouldExposeProformaInvoiceReportFormatInCatalogue('PROFORMA_INVOICE_REPORT_FORMAT_17'),
    ).toBe(false);
    expect(
      shouldExposeProformaInvoiceReportFormatInCatalogue(
        'PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT',
      ),
    ).toBe(true);

    const listed = listCommercialExtraFormats().filter((r) =>
      /^PROFORMA_INVOICE_REPORT_FORMAT_/i.test(r.code),
    );
    expect(listed.map((r) => r.code)).toEqual([
      'PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES',
      'PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES',
    ]);

    const dashboard = listAllRegisteredFormatCatalogEntries().filter((r) =>
      /^PROFORMA_INVOICE_REPORT_FORMAT_/i.test(r.code),
    );
    expect(dashboard.map((r) => r.code)).toEqual([
      'PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES',
      'PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES',
    ]);
  });
});
