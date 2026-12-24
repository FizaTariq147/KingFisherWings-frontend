/**
 * Accounts and My Reports formats taken off the dashboard and catalogue.
 *
 * - Finance: numbered variants that Fresa does not publish. Only official Fresa formats are listed.
 * - Credit notes: formats 2-10 printed the same layout as Format-1, which stays.
 * - My Reports: numbered variants of five reports that Fresa does not publish, and the two long Booking
 *   Confirmation codes that repeat Format-1 and Format-2.
 *
 * Only the listing is dropped. The codes stay registered, so saved links and templates do not break.
 */
const FIRST_RETIRED_NUMBER: Readonly<Record<string, number>> = {
  CREDIT_NOTE: 2,
  JOURNAL_VOUCHER: 3,
  OUTSTANDING_LETTER: 6,
  PAYMENT_VOUCHER: 4,
  PROFIT_AND_LOSS: 4,
  STATEMENT_OF_ACCOUNTS: 2,
  TRIAL_BALANCE: 7,
  BOOKING_CONFIRMATION: 3,
  DAILY_STATUS: 3,
  JOB_STATUS_LIST: 1,
  PENDING_SHIPMENTS_LIST: 1,
  PRE_ALERT: 1,
};

const RETIRED_CODES: ReadonlySet<string> = new Set([
  'BOOKING_CONFIRMATION_REPORT_FORMAT_1_BOOKING_CONFIRMATION',
  'BOOKING_CONFIRMATION_REPORT_FORMAT_2_BOOKING_CONFIRMATION',
]);

/** Official codes carry a suffix after the number (PAYMENT_VOUCHER_REPORT_FORMAT_4_VIETNAM) and never match. */
export function isRetiredAccountsFormatCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (RETIRED_CODES.has(needle)) return true;
  const match = /^([A-Z_]+)_REPORT_FORMAT_(\d+)$/.exec(needle);
  const first = match ? FIRST_RETIRED_NUMBER[match[1]!] : undefined;
  return first !== undefined && Number(match![2]) >= first;
}
