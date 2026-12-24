/**
 * Accounts formats taken off the dashboard and catalogue.
 *
 * - Finance: numbered variants that Fresa does not publish. Only official Fresa formats are listed.
 * - Credit notes: formats 2-10 printed the same layout as Format-1, which stays.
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
};

/** Official codes carry a suffix after the number (PAYMENT_VOUCHER_REPORT_FORMAT_4_VIETNAM) and never match. */
export function isRetiredAccountsFormatCode(code: string): boolean {
  const match = /^([A-Z_]+)_REPORT_FORMAT_(\d+)$/.exec(code.trim().toUpperCase());
  const first = match ? FIRST_RETIRED_NUMBER[match[1]!] : undefined;
  return first !== undefined && Number(match![2]) >= first;
}
