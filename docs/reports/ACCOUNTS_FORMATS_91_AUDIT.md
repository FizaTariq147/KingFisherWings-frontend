# Accounts Formats audit (91)

Date: 2026-12-23. Local changes only: nothing committed or deployed.

## Counts

| | Formats |
|---|---|
| Accounts Formats before | 91 |
| Accounts Formats listed now | 29 |
| With an official Fresa reference | 29 (28 PDF, 1 workbook) |
| NO REFERENCE, removed from the list | 62 |
| Connected to the shared Accounts renderer | 29 |
| Visual PASS | 29 |
| Functional PASS | 26 |
| Functional REVIEW | 3 |

Functional results come from the test records in `accountsFinance.test.ts` and `financeCases.ts` (11 situations per format). No live accounting backend was available, so real company figures still have to be compared once.

## How it works

- Renderer: `renderAccountsFace.ts` draws the layout file `faces/<CODE>.json` that was read from the reference. No format has its own drawing code.
- Data: `finance/loadAccountsFinance.ts` calls the existing services; `finance/buildAccountsFinance.ts` holds every calculation as pure functions.
- Layout files: `build-finance-faces.mjs` (PDF references) and `build-sheet-face.mjs` (workbooks).

## Formats with a reference

Engine for all: shared Accounts renderer (pdf-lib, selectable text).

| Code | Name | Family | Reference | Data | Calculations | Fixed in this phase | Visual | Functional | Connected |
|---|---|---|---|---|---|---|---|---|---|
| AP_AGING_SUMMARY_REPORT_FORMAT | AP Aging Summary Report Format | Aging | ap-aging-summary-report-format.pdf | `/gl/ap` aging, open items for the split over 90 days | Bucket sums; over-90 split only when open items add up; no total across currencies | - | PASS | PASS | Yes |
| AR_AGING_SUMMARY_REPORT_FORMAT | AR Aging Summary Report Format | Aging | ar-aging-summary-report-format.pdf | `/gl/ar` aging, open items for the split over 90 days | Bucket sums; over-90 split only when open items add up; no total across currencies | - | PASS | PASS | Yes |
| BANK_CASH_BOOK_SUMMARY_LIST_REPORT_FORMAT | Bank Cash Book Summary List Report Format | Bank and cash | bank-cash-book-summary-list-report-format.xlsx | Bank and cash accounts of the chart, ledger of each | Debit, credit and net per account, branch and currency | Printed an invoice layout; new layout built | PASS | REVIEW: Created Branch prints only if the ledger service sends it | Yes |
| GL_LISTING_SORT_BY_CUSTOMER_CODE_VOUCHER_REPORT_FORMAT | GL Listing Sort By Customer Code Voucher Report Format | General ledger | gl-listing-sort-by-customer-code-voucher-report-format.pdf | Party statement (AR, or AP for suppliers), or account ledger | Opening balance, debit, credit | - | PASS | PASS | Yes |
| GL_REPORT_CURRENCY_WISE_VOUCHER_REPORT_FORMAT | GL Report Currency Wise Voucher Report Format | General ledger | gl-report-currency-wise-voucher-report-format.pdf | Party statement (AR, or AP for suppliers), or account ledger | Opening, running, currency, monthly, period and grand totals | Period Total row missing | PASS | PASS | Yes |
| GL_REPORT_VOUCHER_REPORT_FORMAT | GL Report Voucher Report Format | General ledger | gl-report-voucher-report-format.pdf | Party statement (AR, or AP for suppliers), or account ledger | Opening, running, currency, monthly and period totals | Period Total row missing, extra Grand Total | PASS | PASS | Yes |
| JOURNAL_VOUCHER_REPORT_FORMAT_1 | Journal Voucher Report Format-1 | Journal voucher | journal-voucher-report-format-1.pdf | Voucher and its lines, chart of accounts for names | Debit and credit totals, exchange rate | - | PASS | PASS | Yes |
| JOURNAL_VOUCHER_REPORT_FORMAT_2 | Journal Voucher Report Format-2 | Journal voucher | journal-voucher-report-format-2.pdf | Voucher and its lines, chart of accounts for names | Debit and credit totals, exchange rate | Heading band missing on page 2; double colon after Remarks | PASS | PASS | Yes |
| AP_OUTSTANDING_STATEMENT_REPORT_FORMAT | AP Outstanding Statement Report Format | Outstanding | ap-outstanding-statement-report-format.pdf | AP open items, AP statement for a past date | Balance, running total, age in days, aging boxes | Blue band lost with large amounts | PASS | PASS | Yes |
| OUTSTANDING_LETTER_REPORT_FORMAT_1_OUTSTANDING_LETTER | Outstanding Letter Report Format-1 Outstanding Letter | Outstanding letter | outstanding-letter-report-format-1-outstanding-letter.pdf | AR open items, AR statement for a past date | Balance, running total, age in days, aging boxes | Blue band lost with large amounts | PASS | PASS | Yes |
| OUTSTANDING_LETTER_REPORT_FORMAT_2_OUTSTANDING_LETTER_JASPER | Outstanding Letter Report Format-2 Outstanding Letter Jasper | Outstanding letter | outstanding-letter-report-format-2-outstanding-letter-jasper.pdf | AR open items, AR statement for a past date | Balance, running total, age in days, aging boxes | Long company name ran into the bank details | PASS | PASS | Yes |
| OUTSTANDING_LETTER_REPORT_FORMAT_3_OUTSTANDING_LETTER_WITH_AGING | Outstanding Letter Report Format-3 Outstanding Letter With Aging | Outstanding letter | outstanding-letter-report-format-3-outstanding-letter-with-aging.pdf | AR open items, AR statement for a past date | Balance, running total, age in days, aging boxes | White headings on a missing blue band | PASS | PASS | Yes |
| OUTSTANDING_LETTER_REPORT_FORMAT_4_OUTSTANDING_LETTER_WITH_BL_DETAILS | Outstanding Letter Report Format-4 Outstanding Letter With BL Details | Outstanding letter | outstanding-letter-report-format-4-outstanding-letter-with-bl-details.pdf | AR open items, AR statement for a past date | Balance, running total, age in days, aging boxes | - | PASS | PASS | Yes |
| PAYMENT_VOUCHER_REPORT_FORMAT_1 | Payment Voucher Report Format-1 | Payment voucher | payment-voucher-report-format-1.pdf | GL payment, its allocations and their invoices | Allocated and on-account amounts, total in words | Heading band missing on page 2 | PASS | PASS | Yes |
| PAYMENT_VOUCHER_REPORT_FORMAT_2 | Payment Voucher Report Format-2 | Payment voucher | payment-voucher-report-format-2.pdf | GL payment, its allocations and their invoices | Allocated and on-account amounts, total in words | - | PASS | PASS | Yes |
| PAYMENT_VOUCHER_REPORT_FORMAT_3 | Payment Voucher Report Format-3 | Payment voucher | payment-voucher-report-format-3.pdf | GL payment, its allocations and their invoices | Allocated and on-account amounts, total in words | Heading band missing on page 2; local amount not converted | PASS | PASS | Yes |
| PAYMENT_VOUCHER_REPORT_FORMAT_4_VIETNAM | Payment Voucher Report Format-4 Vietnam | Payment voucher | payment-voucher-report-format-4-vietnam.pdf | GL payment, its allocations and their invoices | Allocated and on-account amounts, total in words | Missing colon after Book No. | PASS | PASS | Yes |
| PROFIT_AND_LOSS_REPORT_FORMAT_1_LANDSCAPE | Profit and Loss Report Format-1 Landscape | Profit and loss | profit-and-loss-report-format-1-landscape.pdf | Trial balance of the period | Income less expense per account and group | - | PASS | PASS | Yes |
| PROFIT_AND_LOSS_REPORT_FORMAT_2_JASPER | Profit and Loss Report Format-2 Jasper | Profit and loss | profit-and-loss-report-format-2-jasper.pdf | Trial balance of the period and of the same period last year | Income less expense per account and group | - | PASS | PASS | Yes |
| PROFIT_AND_LOSS_REPORT_FORMAT_3_SUMMARY_PERIODWISE | Profit and Loss Report Format-3 Summary Periodwise | Profit and loss | profit-and-loss-report-format-3-summary-periodwise.pdf | Trial balance of each month and of the period | Twelve months from the From Date, row totals | Months wrong when the period crosses a year | PASS | PASS | Yes |
| RECEIPT_VOUCHER_REPORT_FORMAT_1 | Receipt Voucher Report Format-1 | Receipt voucher | receipt-voucher-report-format-1.pdf | GL receipt, its allocations and their invoices | Against total, total in words | Heading band missing on page 2 | PASS | PASS | Yes |
| RECEIPT_VOUCHER_REPORT_FORMAT_2 | Receipt Voucher Report Format-2 | Receipt voucher | receipt-voucher-report-forat-2.pdf | GL receipt, its allocations and their invoices | Against total, total in words | Heading band missing on page 2 | PASS | PASS | Yes |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT | Statement Of Accounts Report Format | Statement of accounts | statement-of-accounts-report-format.pdf | Party statement (AR, or AP for suppliers) | Opening balance, running balance per currency | - | PASS | PASS | Yes |
| TRIAL_BALANCE_REPORT_FORMAT_1_TRIAL_BALANCE_SUMMARY | Trial Balance Report Format-1 Trial Balance Summary | Trial balance | trial-balance-report-format-1-trial-balance-summary.pdf | Trial balance, cumulative trial balances for openings | Opening, debit, credit, closing, group and grand totals | - | PASS | PASS | Yes |
| TRIAL_BALANCE_REPORT_FORMAT_2_TRIAL_BALANCE_SUMMARY | Trial Balance Report Format-2 Trial Balance Summary | Trial balance | trial-balance-report-format-2-trial-balance-summary.pdf | Trial balance of the month and of the period | Month movement, year to date | Page number on the last page only | PASS | PASS | Yes |
| TRIAL_BALANCE_REPORT_FORMAT_3_TRIAL_BALANCE_SUMMARY_BRANCHWISE | Trial Balance Report Format-3 Trial Balance Summary BranchWise | Trial balance | trial-balance-report-format-3-trial-balance-summary-branchwise.pdf | Trial balance, cumulative trial balances for openings | Opening, debit, credit, closing per type | - | PASS | REVIEW: one block for all branches, the service has no branch figures | Yes |
| TRIAL_BALANCE_REPORT_FORMAT_4_TRIAL_BALANCE_SUMMARY_EXTENDED | Trial Balance Report Format-4 Trial Balance Summary Extended | Trial balance | trial-balance-report-format-4-trial-balance-summary-extended.pdf | Trial balance, cumulative trial balances for openings | Opening, debit, credit, closing, group and grand totals | - | PASS | PASS | Yes |
| TRIAL_BALANCE_REPORT_FORMAT_5_TRIAL_BALANCE_SUMMARY_EXTENDED | Trial Balance Report Format-5 Trial Balance Summary Extended | Trial balance | trial-balance-report-format-5-trial-balance-summary-extended.pdf | Trial balance of the month and of the period | Month movement, year to date | Page number rose into the page | PASS | PASS | Yes |
| TRIAL_BALANCE_REPORT_FORMAT_6_TRIAL_BALANCE_SUMMARY_EXTENDED_BRANCHWISE | Trial Balance Report Format-6 Trial Balance Summary Extended BranchWise | Trial balance | trial-balance-report-format-6-trial-balance-summary-extended-branchwise.pdf | Trial balance, cumulative trial balances for openings | Opening, debit, credit, closing per type | - | PASS | REVIEW: one block for all branches, the service has no branch figures | Yes |

Pictures (reference left, ours right): `docs/reports/accounts-evidence/finance/`.

## Formats without a reference (removed from the list)

Removed from the dashboard and catalogue at the user's request: Fresa does not publish them. Credit Note formats 2 to 10 were removed as well; Format-1 stays, and all ten printed the same layout. The list is `src/features/reports/utils/retiredAccountsFormatCatalog.ts`. The codes stay registered, so saved links still open.

Fresa publishes no file for these numbers (its page lists 198 files; direct addresses return 404). Their old implementation is unchanged: `generateInvoiceFormatPreviewPdf.tsx` draws the JSON layout from `accountsFormatUiLayouts.ts` as a picture. No finance service is read, so there is nothing to validate.

What they print from a saved link, checked with a record open: the title of the report over an invoice table (Invoice No., Date, Due Date, Amount, Paid, Balance), `As Of 10-FEB-19` and `Branch: Chennai` on some, and on others the sample amounts 17,384.00 and 6,200.00. These come from the layout's sample data, not from the company.

| Code | Name | Family | Sample values printed with a record open | Result |
|---|---|---|---|---|
| JOURNAL_VOUCHER_REPORT_FORMAT_3 | Journal Voucher Report Format-3 | Journal voucher | 10-FEB-19, Chennai | NO REFERENCE |
| JOURNAL_VOUCHER_REPORT_FORMAT_4 | Journal Voucher Report Format-4 | Journal voucher | 17,384.00, 6,200.00, 10-FEB-19, Chennai | NO REFERENCE |
| JOURNAL_VOUCHER_REPORT_FORMAT_5 | Journal Voucher Report Format-5 | Journal voucher | 10-FEB-19, Chennai | NO REFERENCE |
| JOURNAL_VOUCHER_REPORT_FORMAT_6 | Journal Voucher Report Format-6 | Journal voucher | 10-FEB-19, Chennai | NO REFERENCE |
| JOURNAL_VOUCHER_REPORT_FORMAT_7 | Journal Voucher Report Format-7 | Journal voucher | 17,384.00, 6,200.00, 10-FEB-19, Chennai | NO REFERENCE |
| JOURNAL_VOUCHER_REPORT_FORMAT_8 | Journal Voucher Report Format-8 | Journal voucher | 10-FEB-19, Chennai | NO REFERENCE |
| JOURNAL_VOUCHER_REPORT_FORMAT_9 | Journal Voucher Report Format-9 | Journal voucher | 10-FEB-19, Chennai | NO REFERENCE |
| JOURNAL_VOUCHER_REPORT_FORMAT_10 | Journal Voucher Report Format-10 | Journal voucher | 17,384.00, 6,200.00, 10-FEB-19, Chennai | NO REFERENCE |
| JOURNAL_VOUCHER_REPORT_FORMAT_11 | Journal Voucher Report Format-11 | Journal voucher | 10-FEB-19, Chennai | NO REFERENCE |
| JOURNAL_VOUCHER_REPORT_FORMAT_12 | Journal Voucher Report Format-12 | Journal voucher | 10-FEB-19, Chennai | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_6 | Outstanding Letter Report Format-6 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_7 | Outstanding Letter Report Format-7 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_8 | Outstanding Letter Report Format-8 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_9 | Outstanding Letter Report Format-9 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_10 | Outstanding Letter Report Format-10 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_11 | Outstanding Letter Report Format-11 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_12 | Outstanding Letter Report Format-12 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_13 | Outstanding Letter Report Format-13 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_14 | Outstanding Letter Report Format-14 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_15 | Outstanding Letter Report Format-15 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_16 | Outstanding Letter Report Format-16 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_17 | Outstanding Letter Report Format-17 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_18 | Outstanding Letter Report Format-18 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_19 | Outstanding Letter Report Format-19 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| OUTSTANDING_LETTER_REPORT_FORMAT_20 | Outstanding Letter Report Format-20 | Outstanding letter | 17,384.00, 6,200.00 | NO REFERENCE |
| PAYMENT_VOUCHER_REPORT_FORMAT_4 | Payment Voucher Report Format-4 | Payment voucher | 10-FEB-19, Chennai | NO REFERENCE |
| PAYMENT_VOUCHER_REPORT_FORMAT_5 | Payment Voucher Report Format-5 | Payment voucher | 17,384.00, 6,200.00, 10-FEB-19, Chennai | NO REFERENCE |
| PAYMENT_VOUCHER_REPORT_FORMAT_6 | Payment Voucher Report Format-6 | Payment voucher | 10-FEB-19, Chennai | NO REFERENCE |
| PAYMENT_VOUCHER_REPORT_FORMAT_7 | Payment Voucher Report Format-7 | Payment voucher | 10-FEB-19, Chennai | NO REFERENCE |
| PAYMENT_VOUCHER_REPORT_FORMAT_8 | Payment Voucher Report Format-8 | Payment voucher | 17,384.00, 6,200.00, 10-FEB-19, Chennai | NO REFERENCE |
| PAYMENT_VOUCHER_REPORT_FORMAT_9 | Payment Voucher Report Format-9 | Payment voucher | 10-FEB-19, Chennai | NO REFERENCE |
| PAYMENT_VOUCHER_REPORT_FORMAT_10 | Payment Voucher Report Format-10 | Payment voucher | 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_4 | Profit and Loss Report Format-4 | Profit and loss | 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_5 | Profit and Loss Report Format-5 | Profit and loss | 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_6 | Profit and Loss Report Format-6 | Profit and loss | 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_7 | Profit and Loss Report Format-7 | Profit and loss | 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_8 | Profit and Loss Report Format-8 | Profit and loss | 17,384.00, 6,200.00, 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_9 | Profit and Loss Report Format-9 | Profit and loss | 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_10 | Profit and Loss Report Format-10 | Profit and loss | 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_11 | Profit and Loss Report Format-11 | Profit and loss | 17,384.00, 6,200.00, 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_12 | Profit and Loss Report Format-12 | Profit and loss | 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_13 | Profit and Loss Report Format-13 | Profit and loss | 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_14 | Profit and Loss Report Format-14 | Profit and loss | 17,384.00, 6,200.00, 10-FEB-19, Chennai | NO REFERENCE |
| PROFIT_AND_LOSS_REPORT_FORMAT_15 | Profit and Loss Report Format-15 | Profit and loss | 10-FEB-19, Chennai | NO REFERENCE |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_2 | Statement Of Accounts Report Format-2 | Statement of accounts | 17,384.00, 6,200.00 | NO REFERENCE |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_3 | Statement Of Accounts Report Format-3 | Statement of accounts | 17,384.00, 6,200.00 | NO REFERENCE |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_4 | Statement Of Accounts Report Format-4 | Statement of accounts | 17,384.00, 6,200.00 | NO REFERENCE |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_5 | Statement Of Accounts Report Format-5 | Statement of accounts | 17,384.00, 6,200.00 | NO REFERENCE |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_6 | Statement Of Accounts Report Format-6 | Statement of accounts | 17,384.00, 6,200.00 | NO REFERENCE |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_7 | Statement Of Accounts Report Format-7 | Statement of accounts | 17,384.00, 6,200.00 | NO REFERENCE |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_8 | Statement Of Accounts Report Format-8 | Statement of accounts | 17,384.00, 6,200.00 | NO REFERENCE |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_9 | Statement Of Accounts Report Format-9 | Statement of accounts | 17,384.00, 6,200.00 | NO REFERENCE |
| TRIAL_BALANCE_REPORT_FORMAT_7 | Trial Balance Report Format-7 | Trial balance | 10-FEB-19, Chennai | NO REFERENCE |
| TRIAL_BALANCE_REPORT_FORMAT_8 | Trial Balance Report Format-8 | Trial balance | 10-FEB-19, Chennai | NO REFERENCE |
| TRIAL_BALANCE_REPORT_FORMAT_9 | Trial Balance Report Format-9 | Trial balance | 10-FEB-19, Chennai | NO REFERENCE |
| TRIAL_BALANCE_REPORT_FORMAT_10 | Trial Balance Report Format-10 | Trial balance | 10-FEB-19, Chennai | NO REFERENCE |
| TRIAL_BALANCE_REPORT_FORMAT_11 | Trial Balance Report Format-11 | Trial balance | 10-FEB-19, Chennai | NO REFERENCE |
| TRIAL_BALANCE_REPORT_FORMAT_12 | Trial Balance Report Format-12 | Trial balance | 10-FEB-19, Chennai | NO REFERENCE |
| TRIAL_BALANCE_REPORT_FORMAT_13 | Trial Balance Report Format-13 | Trial balance | 10-FEB-19, Chennai | NO REFERENCE |
| TRIAL_BALANCE_REPORT_FORMAT_14 | Trial Balance Report Format-14 | Trial balance | 10-FEB-19, Chennai | NO REFERENCE |
| TRIAL_BALANCE_REPORT_FORMAT_15 | Trial Balance Report Format-15 | Trial balance | 17,384.00, 6,200.00, 10-FEB-19, Chennai | NO REFERENCE |
| TRIAL_BALANCE_REPORT_FORMAT_16 | Trial Balance Report Format-16 | Trial balance | 10-FEB-19, Chennai | NO REFERENCE |

## Accounting rules corrected

| Rule | Before | Now |
|---|---|---|
| Branch chosen in the form | Ignored: figures of all branches | Vouchers are picked from that branch. Other reports stop with a message, because the service cannot filter by branch |
| Unpaid invoices for a past date | Today's balances under an old date | Printed only when they add up to the statement of that day; otherwise a message |
| Several currencies | Added together in aging, statements and ledgers | Kept apart, each with its own balance and totals |
| Trial balance openings | 0.00 when the service sends none | Read from two cumulative trial balances that must agree with the period; otherwise blank |
| Suppliers in statements and ledgers | Receivables ledger | Payables ledger (`isApPartyType`) |
| Periodwise profit and loss | Always January to December of the first year | Twelve months from the From Date; longer periods give a message |
| From Date after To Date | Empty report | A message |
| Dates in the form for vouchers | Ignored | The newest voucher inside the period |
| Local Amount on Payment Voucher 3 | Foreign amount repeated | Converted with the voucher's rate; blank without one |

## Open points

- The form offers no Department, and no accounting service accepts one.
- An amount in a foreign currency is taken to be in the currency named on its ledger line. The backend should confirm this.
- Statement column "Shipment No." and ledger column "Ref Date" stay blank: the services do not send them.
- Outstanding Letter 5 (Invoices section) has the same invisible heading that was fixed in letter 3, and one figure on WAREHOUSE_INVOICE_INDIA_FORMAT_RPM_REF_1109 cannot be read on its background. Both are left as approved.

## Regression

- Designs on the Accounts renderer: 143 pass, 0 fail (every design in 11 situations, invoices included).
- Accounts and catalogue tests: 42 of 42 pass.
- Existing report tests: 1,176 run, 95 fail. The same 95 failed before this work; no new failure.
- Page comparison before and after: only finance designs changed, no invoice.
- Dashboard: 690 rows before, 619 now. The 71 removed rows are the 62 finance variants and 9 credit notes; no Air, Sea, Invoice, Additional or My Reports row changed.
