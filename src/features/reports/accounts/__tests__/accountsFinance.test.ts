import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ arOpen: vi.fn(), arStatement: vi.fn(), apStatement: vi.fn(), arAging: vi.fn(), chart: vi.fn(), trial: vi.fn(), ledger: vi.fn(), payments: vi.fn(), payment: vi.fn(), vouchers: vi.fn(), voucher: vi.fn(), invoice: vi.fn(), party: vi.fn() }));
vi.mock('@/features/arApAging/services/arApAging.service', () => ({ arApAgingService: { getArOpenItems: api.arOpen, getApOpenItems: api.arOpen, getArStatement: api.arStatement, getApStatement: api.apStatement, getArAging: api.arAging, getApAging: api.arAging } }));
vi.mock('@/features/chartOfAccounts/services/chartOfAccount.service', () => ({ chartOfAccountService: { list: api.chart, getTrialBalance: api.trial, getLedger: api.ledger } }));
vi.mock('@/features/glPayments/services/glPayment.service', () => ({ glPaymentService: { list: api.payments, getById: api.payment } }));
vi.mock('@/features/vouchers/services/voucher.service', () => ({ voucherService: { list: api.vouchers, getById: api.voucher } }));
vi.mock('@/features/invoices/services/invoice.service', () => ({ invoiceService: { getById: api.invoice } }));
vi.mock('@/features/parties/services/party.service', () => ({ partyService: { getById: api.party } }));

import { buildAgingSummary, buildLedger, buildOpenItems, buildPayment, buildStatement, buildTrialBalance, monthsFrom, type LedgerEntry } from '../finance/buildAccountsFinance';
import { loadAccountsFinance } from '../finance/loadAccountsFinance';

const PARTY = '11111111-1111-4111-8111-111111111111';
const INVOICE = '22222222-2222-4222-8222-222222222222';
const params = { from_date: '2026-01-01', to_date: '2026-12-23' };

// The services are imported on first use, which takes a while on a busy machine.
vi.setConfig({ testTimeout: 30_000 });
beforeEach(() => { Object.values(api).forEach((f) => f.mockReset()); });

describe('Accounts finance data', () => {
  it('splits over-90 aging from open items only when they add up', async () => {
    api.arAging.mockResolvedValue({ lines: [{ party_id: PARTY, party_name: 'A', current: 100, days_1_30: 50, days_31_60: 0, days_61_90: 0, days_over_90: 300, total: 450 }] });
    api.arOpen.mockResolvedValue({ items: [{ id: '1', dueDate: '2026-09-10', balanceDue: 100 }, { id: '2', dueDate: '2026-01-10', balanceDue: 200 }] });
    const ok = (await loadAccountsFinance({ kind: 'arAging' }, {}, params))!;
    expect(ok.rows[0]).toMatchObject({ os: '450.00', b1: '150.00', b4: '100.00', b5: '', b6: '200.00' });
    expect(ok.sums).toMatchObject({ os: '450.00', b1: '150.00', b6: '200.00' });
    api.arOpen.mockResolvedValue({ items: [] });
    const unknown = (await loadAccountsFinance({ kind: 'arAging' }, {}, params))!;
    expect(unknown.rows[0]!.b6).toBe('');
    expect(unknown.rows[0]!.comments).toContain('300.00');
  });

  it('runs balances and never adds different currencies together', () => {
    const one = buildOpenItems([{ id: '1', invoiceDate: '2026-02-01', totalAmount: 100, balanceDue: 40, currencyCode: 'AED' }, { id: '2', invoiceDate: '2026-01-01', totalAmount: 60, balanceDue: 60, currencyCode: 'AED' }], '2026-02-11', 'AED');
    expect(one.rows.map((r) => r.running)).toEqual(['60.00', '100.00']);
    expect(one.rows[1]!.days).toBe('10');
    expect(one.text.total).toBe('100.00');
    const two = buildOpenItems([{ id: '1', balanceDue: 40, currencyCode: 'AED' }, { id: '2', balanceDue: 60, currencyCode: 'USD' }], '2026-02-11', 'AED');
    expect(two.text.total).toBe('');
    expect(two.aging).toBeUndefined();
    const letter = buildOpenItems([{ id: '1', balanceDue: 40, currencyCode: 'AED' }, { id: '2', balanceDue: 60, currencyCode: 'USD' }], '2026-02-11', 'AED', false, true);
    expect(letter.rows.map((r) => r.os)).toEqual(['AED 40.00', 'USD 60.00']);
    expect(letter.text).toMatchObject({ total: '', totalWords: 'AED 40.00 / USD 60.00' });
  });

  it('carries movements before the period into the opening balance', async () => {
    api.arStatement.mockResolvedValue({ party_name: 'A', currency_code: 'AED', opening_balance: 10, lines: [{ date: '2025-12-01', debit: 100 }, { date: '2026-02-01', debit: 50, document_number: 'X' }, { date: '2026-03-01', credit: 30 }] });
    api.party.mockResolvedValue({ name: 'A' });
    const s = (await loadAccountsFinance({ kind: 'statement' }, { party_id: PARTY }, params))!;
    expect(s.rows.map((r) => r.running)).toEqual(['110.00', '160.00', '130.00']);
    const gl = (await loadAccountsFinance({ kind: 'glReport' }, { party_id: PARTY }, params))!;
    expect(gl.rows[gl.rows.length - 1]).toMatchObject({ voucher: 'Period Total :', debit: '50.00', credit: '30.00' });
    const byCurrency = (await loadAccountsFinance({ kind: 'glCurrency' }, { party_id: PARTY }, params))!;
    expect(byCurrency.rows.slice(-2)).toMatchObject([{ date: 'Period Total', debit: '50.00\n50.00' }, { date: 'Grand Total', debit: '160.00\n160.00', credit: '30.00\n30.00', running: '130.00\n130.00' }]);
  });

  it('balances the trial balance and reports profit as income less expense', async () => {
    api.chart.mockResolvedValue({ accounts: [{ id: 'r', account_code: '4', account_type: 'REVENUE', account_group: 'REVENUE', currency_code: 'AED' }, { id: 'c', account_code: '5', account_type: 'COST_OF_SALES', account_group: 'EXPENSES' }, { id: 'b', account_code: '1', account_type: 'CURRENT_ASSET', account_group: 'ASSETS' }] });
    // Nothing was booked before the year.
    api.trial.mockImplementation(async (q: { to_date: string }) => (q.to_date < '2026' ? { lines: [] } : { lines: [{ account_id: 'r', account_name: 'Sales', debit: 0, credit: 900 }, { account_id: 'c', account_name: 'Cost', debit: 400, credit: 0 }, { account_id: 'b', account_name: 'Bank', debit: 500, credit: 0 }] }));
    const pl = (await loadAccountsFinance({ kind: 'profitLossSides' }, {}, params))!;
    expect(pl.text).toMatchObject({ incomeTotal: '900.00', expenseTotal: '(400.00)', netTotal: '500.00' });
    const tb = (await loadAccountsFinance({ kind: 'trialBalance' }, {}, params))!;
    expect(tb.rows[tb.rows.length - 1]).toMatchObject({ debit: '900.00', credit: '(900.00)', closing: '0.00' });
    expect(buildTrialBalance('trialBalance', [], [], { from: '2026-01-01', to: '2026-12-23' }).rows).toEqual([]);
  });

  it('prints the voucher that settles the open invoice, and nothing when there is none', async () => {
    api.invoice.mockResolvedValue({ party_id: PARTY, invoice_date: '2026-05-01', job_number: 'J1' });
    api.payments.mockResolvedValue({ payments: [{ id: 'new', payment_date: '2026-06-02' }, { id: 'old', payment_date: '2026-06-01' }] });
    api.payment.mockImplementation(async (id: string) => ({ id, payment_number: id, direction: 'RECEIPT', payment_method: 'CASH', status: 'POSTED', party_id: PARTY, party_name: 'A', amount: 150, currency_code: 'AED', allocations: [{ id: '1', invoice_id: id === 'old' ? INVOICE : PARTY, invoice_number: 'I1', amount: 100 }] }));
    const r = (await loadAccountsFinance({ kind: 'receipt', rowsFrom: 'allocations' }, { invoice_id: INVOICE }))!;
    expect(r.text).toMatchObject({ voucherNo: 'old', total: '150.00', againstTotal: '100.00' });
    expect(r.rows.map((x) => x.amount)).toEqual(['100.00', '50.00']);
    api.payments.mockResolvedValue({ payments: [] });
    expect(await loadAccountsFinance({ kind: 'receipt' }, { invoice_id: INVOICE })).toBeUndefined();
  });

  it('never prints the figures of all branches as those of one branch', async () => {
    const branch = { ...params, branch_id: INVOICE };
    for (const kind of ['arAging', 'apAging', 'arOpen', 'statement', 'glReport', 'trialBalance', 'profitLoss', 'bankCashSummary']) await expect(loadAccountsFinance({ kind }, { party_id: PARTY }, branch)).rejects.toThrow('one branch');
    api.payments.mockResolvedValue({ payments: [{ id: 'other', payment_date: '2026-06-02', branch_id: PARTY }, { id: 'mine', payment_date: '2026-06-01', branch_id: INVOICE }] });
    api.payment.mockImplementation(async (id: string) => ({ id, payment_number: id, direction: 'PAYMENT', amount: 1, currency_code: 'AED' }));
    expect((await loadAccountsFinance({ kind: 'payment' }, { party_id: PARTY }, branch))!.text.voucherNo).toBe('mine');
  });

  it('leaves the letter of the Invoices section as approved', async () => {
    api.arOpen.mockResolvedValue({ items: [{ id: '1', invoiceDate: '2020-01-05', balanceDue: 60 }] });
    const r = (await loadAccountsFinance({ kind: 'arOpen', asApproved: true }, { party_id: PARTY }, { to_date: '2019-02-01', branch_id: INVOICE }))!;
    expect(r.rows).toHaveLength(1);
    expect(api.arStatement).not.toHaveBeenCalled();
  });

  it('reads the payables ledger for a supplier', async () => {
    api.party.mockResolvedValue({ name: 'S', party_type: 'SUPPLIER' });
    api.apStatement.mockResolvedValue({ currency_code: 'AED', opening_balance: 10, lines: [{ date: '2026-02-01', credit: 50 }, { date: '2026-03-01', debit: 20 }] });
    const s = (await loadAccountsFinance({ kind: 'statement' }, { party_id: PARTY }, params))!;
    expect(s.rows.map((r) => r.running)).toEqual(['-10.00', '-60.00', '-40.00']);
    expect((await loadAccountsFinance({ kind: 'glReport' }, { party_id: PARTY }, params))!.text.account).toBe('ACCOUNTS PAYABLE - S');
    expect(api.arStatement).not.toHaveBeenCalled();
    api.arOpen.mockResolvedValue({ items: [{ id: '1', invoiceDate: '2020-01-05', balanceDue: 60 }] });
    api.apStatement.mockResolvedValue({ opening_balance: 10, lines: [{ date: '2020-01-05', credit: 50 }] });
    expect((await loadAccountsFinance({ kind: 'apOpen' }, { party_id: PARTY }, { to_date: '2020-02-01' }))!.text.total).toBe('60.00');
  });

  it('limits vouchers to the period and refuses a period that ends before it starts', async () => {
    api.payments.mockResolvedValue({ payments: [{ id: 'late', payment_date: '2026-06-02' }, { id: 'inside', payment_date: '2026-03-01' }] });
    api.payment.mockImplementation(async (id: string) => ({ id, payment_number: id, direction: 'PAYMENT', amount: 1, currency_code: 'AED' }));
    expect((await loadAccountsFinance({ kind: 'payment' }, { party_id: PARTY }, { from_date: '2026-02-01', to_date: '2026-03-31' }))!.text.voucherNo).toBe('inside');
    await expect(loadAccountsFinance({ kind: 'trialBalance' }, {}, { from_date: '2026-05-01', to_date: '2026-04-01' })).rejects.toThrow('after To Date');
  });

  it('prints unpaid invoices of an earlier day only when they add up to the statement of that day', async () => {
    api.arOpen.mockResolvedValue({ items: [{ id: '1', number: 'A', invoiceDate: '2020-01-05', balanceDue: 100 }, { id: '2', number: 'B', invoiceDate: '2020-03-01', balanceDue: 70 }] });
    api.arStatement.mockResolvedValue({ lines: [{ date: '2020-01-05', debit: 100 }] });
    const then = (await loadAccountsFinance({ kind: 'arOpen' }, { party_id: PARTY }, { to_date: '2020-02-01' }))!;
    expect(then.rows.map((r) => r.voucher)).toEqual(['A']);
    api.arStatement.mockResolvedValue({ lines: [{ date: '2020-01-05', debit: 160 }] });
    await expect(loadAccountsFinance({ kind: 'arOpen' }, { party_id: PARTY }, { to_date: '2020-02-01' })).rejects.toThrow('01-FEB-20');
  });

  it('keeps currencies apart in aging, statements and ledgers', () => {
    const line = (currency_code: string, total: number) => ({ party_name: currency_code, currency_code, current: total, days_1_30: 0, days_31_60: 0, days_61_90: 0, days_over_90: 0, total });
    expect(buildAgingSummary([line('AED', 10), line('USD', 20)], new Map(), '2026-12-23', '')).toMatchObject({ sums: {}, rows: [{ comments: 'AED' }, { comments: 'USD' }] });
    const e = (date: string, currency: string, debit: number, credit = 0): LedgerEntry => ({ date, voucher: date, narration: '', party: '', job: '', ref: '', currency, debit, credit });
    const list = [e('2025-12-01', 'USD', 5), e('2026-02-02', 'USD', 20), e('2026-02-01', 'AED', 100), e('2026-02-03', 'AED', 0, 30)];
    const p = { from: '2026-01-01', to: '2026-12-31' };
    const s = buildStatement(list, p, 1, 'A', 'AED');
    expect(s.rows.map((r) => `${r.currency} ${r.running}`)).toEqual(['AED 1.00', 'USD 5.00', 'AED 101.00', 'USD 25.00', 'AED 71.00']);
    expect(s.rows[3]!.os).toBe('');
    const gl = buildLedger('glReport', list, p, 1, 'A', 'AED').rows.filter((r) => r.voucher?.startsWith('Period'));
    expect(gl).toMatchObject([{ voucher: 'Period Total (AED) :', debit: '100.00', credit: '30.00' }, { voucher: 'Period Total (USD) :', fcyDebit: '20.00' }]);
    expect(gl[1]!.debit).toBeUndefined();
  });

  it('reads missing opening balances from cumulative figures, or leaves them blank', async () => {
    api.chart.mockResolvedValue({ accounts: [] });
    const lines = (bank: number, sales: number, old = 0) => ({ lines: [{ account_code: '1', account_name: 'Bank', account_group: 'ASSETS', debit: bank, credit: 0 }, { account_code: '4', account_name: 'Sales', account_group: 'REVENUE', debit: 0, credit: sales }, ...(old ? [{ account_code: '2', account_name: 'Loan', account_group: 'LIABILITIES', debit: 0, credit: old }] : [])] });
    const answer = (until: number) => api.trial.mockImplementation(async (q: { from_date?: string; to_date: string }) => (q.from_date ? lines(50, 50) : q.to_date === '2025-12-31' ? lines(110, 70, 40) : lines(until, 120, 40)));
    answer(160);
    const tb = (await loadAccountsFinance({ kind: 'trialBalance' }, {}, params))!;
    expect(tb.rows.find((r) => r.name?.includes('Bank'))).toMatchObject({ opening: '110.00', debit: '50.00', closing: '160.00' });
    expect(tb.rows.find((r) => r.name?.includes('Loan'))).toMatchObject({ opening: '(40.00)', debit: '0.00', closing: '(40.00)' });
    expect(tb.rows[tb.rows.length - 1]).toMatchObject({ opening: '0.00', closing: '0.00' });
    answer(999);
    const unknown = (await loadAccountsFinance({ kind: 'trialBalance' }, {}, params))!;
    expect(unknown.rows.find((r) => r.name?.includes('Bank'))).toMatchObject({ opening: '', debit: '50.00', closing: '' });
  });

  it('prints the profit of each month across a year end, up to twelve months', async () => {
    api.chart.mockResolvedValue({ accounts: [] });
    api.trial.mockImplementation(async (q: { from_date: string; to_date: string }) => ({ lines: [{ account_code: '4', account_name: 'Sales', account_group: 'REVENUE', debit: 0, credit: q.from_date === '2025-11-15' && q.to_date === '2026-02-10' ? 30 : q.from_date === '2025-11-15' && q.to_date === '2025-11-30' ? 10 : q.from_date === '2026-02-01' && q.to_date === '2026-02-10' ? 20 : 0 }] }));
    const pl = (await loadAccountsFinance({ kind: 'profitLossMonths' }, {}, { from_date: '2025-11-15', to_date: '2026-02-10' }))!;
    expect(pl.text).toMatchObject({ month1: '202511', month4: '202602', month12: '202610' });
    expect(pl.rows[pl.rows.length - 1]).toMatchObject({ b1: '10.00', b2: '', b4: '20.00', b0: '30.00' });
    expect(monthsFrom('2026-01-31')).toHaveLength(12);
    await expect(loadAccountsFinance({ kind: 'profitLossMonths' }, {}, { from_date: '2025-01-01', to_date: '2026-02-10' })).rejects.toThrow('twelve months');
  });

  it('converts a foreign voucher for the local amount column, and leaves it blank without a rate', () => {
    const p = { payment_number: 'P', direction: 'PAYMENT', amount: 100, currency_code: 'USD', exchange_rate: 3.6725, allocations: [{ id: '1', invoice_id: 'i', amount: 40 }] } as never;
    expect(buildPayment(p, 'party', '2026-12-23', new Map(), 'AED')).toMatchObject({ text: { total: '367.25' }, rows: [{ amount: '367.25' }], against: [{ fcy: '40.00', amount: '146.90' }] });
    expect(buildPayment({ ...(p as object), exchange_rate: undefined } as never, 'party', '2026-12-23', new Map(), 'AED')).toMatchObject({ text: { total: '100.00' }, rows: [{ amount: '' }], against: [{ fcy: '40.00', amount: '' }] });
  });

  it('sums bank and cash books per account and currency', async () => {
    api.chart.mockResolvedValue({ accounts: [{ id: 'b', account_name: 'HSBC', is_bank_account: true, currency_code: 'AED' }, { id: 'c', account_name: 'Cash', is_cash_account: true, currency_code: 'AED' }, { id: 's', account_name: 'Sales', currency_code: 'AED' }] });
    api.ledger.mockImplementation(async (id: string) => ({ lines: id === 'b' ? [{ voucher_date: '2026-01-01', description: 'Opening Balance', debit: 999 }, { voucher_date: '2026-02-01', debit: 100 }, { voucher_date: '2026-02-02', credit: 30 }] : [{ voucher_date: '2026-02-01', debit: 5 }, { voucher_date: '2026-02-01', debit: 7, currency_code: 'USD' }] }));
    const r = (await loadAccountsFinance({ kind: 'bankCashSummary' }, {}, params))!;
    expect(r.rows).toEqual([
      { _s: 'group', branch: 'Account: Cash' }, { branch: '', account: 'Cash', currency: 'AED', debit: '5.00', credit: '0.00', amount: '5.00' }, { branch: '', account: 'Cash', currency: 'USD', debit: '7.00', credit: '0.00', amount: '7.00' },
      { _s: 'group', branch: 'Account: HSBC' }, { branch: '', account: 'HSBC', currency: 'AED', debit: '100.00', credit: '30.00', amount: '70.00' }, { _s: 'total', debit: '100.00', credit: '30.00', amount: '70.00' },
    ]);
    expect(api.ledger).toHaveBeenCalledTimes(2);
  });

  it('does not hide a failed request behind a blank report', async () => {
    api.arAging.mockRejectedValue(new Error('403'));
    await expect(loadAccountsFinance({ kind: 'arAging' }, {}, params)).rejects.toThrow('403');
  });
});
