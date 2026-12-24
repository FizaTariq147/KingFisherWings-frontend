import { describe, expect, it } from 'vitest';
import type { ReportTemplate } from '../types/reportCatalog.types';
import { accountsFaceFor } from '../accounts/generateAccountsFacePdf';
import { isFresaInvoiceSectionCode } from '../constants/fresaInvoiceSection';
import { fresaColumnForFamily } from '../constants/fresaPageColumns';
import { getRegistryByCode } from '../data/fresaReportRegistry';
import {
  findRegisteredFormatCatalogEntry,
  listAllRegisteredFormatCatalogEntries,
} from '../data/resolveAnyFormatUiLayout';
import { fresaCatalogBandForTemplate } from './fresaCatalogBand';
import { hasFreightnestGeneratePath } from './generateCatalogLayoutPdf';
import { INVOICE_DUPLICATE_OF } from './invoiceDuplicateCatalog';

const pairs = Object.entries(INVOICE_DUPLICATE_OF);
const listed = listAllRegisteredFormatCatalogEntries();
const listedCodes = new Set(listed.map((row) => row.code.toUpperCase()));

describe('invoice duplicates in Additional Formats', () => {
  it('points every hidden code at an entry that Invoice Formats still lists', () => {
    expect(pairs).toHaveLength(141);
    expect(pairs.filter(([, keep]) => !isFresaInvoiceSectionCode(keep) || !listedCodes.has(keep))).toEqual([]);
    expect(pairs.filter(([code]) => isFresaInvoiceSectionCode(code))).toEqual([]);
  });

  it('draws the same design for the hidden code and the entry that is kept', () => {
    expect(pairs.filter(([code, keep]) => !accountsFaceFor(code) || accountsFaceFor(code) !== accountsFaceFor(keep))).toEqual([]);
  });

  it('drops the listing only: hidden codes still resolve and generate', () => {
    expect(pairs.filter(([code]) => listedCodes.has(code))).toEqual([]);
    expect(pairs.filter(([code]) => !findRegisteredFormatCatalogEntry(code))).toEqual([]);
    expect(pairs.filter(([code]) => !hasFreightnestGeneratePath(code))).toEqual([]);
    expect(getRegistryByCode('INVOICE_REPORT_FORMAT_54')).toBeTruthy();
  }, 30_000);

  it('keeps the unique formats in the Accounts column', () => {
    const additional = listed
      .map((row) => ({ ...row, family: getRegistryByCode(row.code)?.family ?? row.family }))
      .filter((row) => fresaColumnForFamily(row.family) === 'accounts' && fresaCatalogBandForTemplate(row as unknown as ReportTemplate) === 'leftover')
      .map((row) => row.code)
      .filter((code) => code !== 'INVOICE_FLOW_TAX_INVOICE_1');
    expect(additional.sort()).toEqual([
      'AR_JOB_NOT_INVOICE_REPORT_FORMAT',
      'DEBIT_NOTE_REPORT_FORMAT_1',
      'LEFTOVER_HBL_DRAFT_JASPER',
      'LEFTOVER_HBL_DRAFT_JASPER_FORMAT_1',
    ]);
  });
});
