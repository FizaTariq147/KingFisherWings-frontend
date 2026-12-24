import { describe, expect, it } from 'vitest';
import type { ReportTemplate } from '../types/reportCatalog.types';
import { accountsFaceFor } from '../accounts/generateAccountsFacePdf';
import kinds from '../accounts/accountsFinanceKinds.json';
import { listAccountsFormats } from '../constants/accountsFormatCatalog';
import { listCommercialExtraFormats } from '../constants/commercialExtraFormatCatalog';
import { isFresaInvoiceSectionCode } from '../constants/fresaInvoiceSection';
import { fresaColumnForFamily } from '../constants/fresaPageColumns';
import { getRegistryByCode } from '../data/fresaReportRegistry';
import {
  findRegisteredFormatCatalogEntry,
  listAllRegisteredFormatCatalogEntries,
} from '../data/resolveAnyFormatUiLayout';
import { fresaCatalogBandForTemplate } from './fresaCatalogBand';
import { isRetiredAccountsFormatCode } from './retiredAccountsFormatCatalog';

const RANGES: Array<[string, number, number]> = [
  ['CREDIT_NOTE', 2, 10],
  ['JOURNAL_VOUCHER', 3, 12],
  ['OUTSTANDING_LETTER', 6, 20],
  ['PAYMENT_VOUCHER', 4, 10],
  ['PROFIT_AND_LOSS', 4, 15],
  ['STATEMENT_OF_ACCOUNTS', 2, 9],
  ['TRIAL_BALANCE', 7, 16],
];
const retired = RANGES.flatMap(([name, from, to]) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${name}_REPORT_FORMAT_${from + i}`),
);
const listed = listAllRegisteredFormatCatalogEntries();

describe('retired Accounts formats', () => {
  it('takes 62 finance variants and 9 credit notes off every list', () => {
    expect(retired).toHaveLength(71);
    expect(retired.filter((code) => !isRetiredAccountsFormatCode(code))).toEqual([]);
    expect(listed.filter((row) => isRetiredAccountsFormatCode(row.code))).toEqual([]);
    expect(listAccountsFormats().filter((row) => isRetiredAccountsFormatCode(row.code))).toEqual([]);
    expect(listCommercialExtraFormats().filter((row) => isRetiredAccountsFormatCode(row.code))).toEqual([]);
  });

  it('lists exactly the finance formats that have a Fresa reference', () => {
    const accounts = listed
      .map((row) => ({ ...row, family: getRegistryByCode(row.code)?.family ?? row.family }))
      .filter(
        (row) =>
          !isFresaInvoiceSectionCode(row.code) &&
          fresaColumnForFamily(row.family) === 'accounts' &&
          fresaCatalogBandForTemplate(row as unknown as ReportTemplate) === 'accounts',
      )
      .map((row) => row.code);
    expect(accounts).toHaveLength(29);
    expect(accounts.filter((code) => !accountsFaceFor(code) || !(code in kinds))).toEqual([]);
  });

  it('keeps one credit note format', () => {
    expect(listed.filter((row) => /^CREDIT_NOTE/.test(row.code)).map((row) => row.code)).toEqual(['CREDIT_NOTE_REPORT_FORMAT_1']);
  });

  it('lists only the official Fresa entries of the five My Reports groups', () => {
    const codes = listed
      .map((row) => row.code)
      .filter((code) => /^(BOOKING_CONFIRMATION|DAILY_STATUS|JOB_STATUS|PENDING_SHIPMENTS?|PRE_?ALERT)_/.test(code));
    expect(codes.sort()).toEqual([
      'BOOKING_CONFIRMATION_AIR_REPORT_FORMAT',
      'BOOKING_CONFIRMATION_REPORT_FORMAT_1',
      'BOOKING_CONFIRMATION_REPORT_FORMAT_2',
      'DAILY_STATUS_REPORT_FORMAT_1',
      'DAILY_STATUS_REPORT_FORMAT_1_DSR_LIST_REPORT_FORMAT',
      'DAILY_STATUS_REPORT_FORMAT_2',
      'PENDING_SHIPMENTS_FOR_CARGO_ARRIVAL_NOTICE_LIST_REPORT_FORMAT',
      'PENDING_SHIPMENTS_FOR_CARGO_DELIVERY_LIST_REPORT_FORMAT',
      'PENDING_SHIPMENTS_FOR_DELIVERY_ORDER_LIST_REPORT_FORMAT',
      'PENDING_SHIPMENTS_FOR_DRAFT_BL_LIST_REPORT_FORMAT',
      'PENDING_SHIPMENT_FOR_CARGO_DELIVERY_DO_ISSUED_LIST_REPORT_FORMAT',
      'PREALERT_USA_JASPER_REPORT_FORMAT',
      'PRE_ALERT_AIR_REPORT_FORMAT',
      'PRE_ALERT_TO_CLIENT_REPORT_FORMAT',
    ]);
    // Job screens still open the pre alert by its code.
    expect(findRegisteredFormatCatalogEntry('PRE_ALERT_REPORT_FORMAT_1')).toBeDefined();
  });

  it('keeps retired codes registered for saved links', () => {
    expect(retired.filter((code) => !findRegisteredFormatCatalogEntry(code))).toEqual([]);
  }, 30_000);
});
