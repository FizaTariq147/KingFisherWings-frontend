import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ arOpen: vi.fn(), arStatement: vi.fn(), arAging: vi.fn(), chart: vi.fn(), trial: vi.fn(), ledger: vi.fn(), payments: vi.fn(), payment: vi.fn(), vouchers: vi.fn(), voucher: vi.fn(), invoice: vi.fn(), party: vi.fn() }));
vi.mock('@/features/arApAging/services/arApAging.service', () => ({ arApAgingService: { getArOpenItems: api.arOpen, getApOpenItems: api.arOpen, getArStatement: api.arStatement, getArAging: api.arAging, getApAging: api.arAging } }));
vi.mock('@/features/chartOfAccounts/services/chartOfAccount.service', () => ({ chartOfAccountService: { list: api.chart, getTrialBalance: api.trial, getLedger: api.ledger } }));
vi.mock('@/features/glPayments/services/glPayment.service', () => ({ glPaymentService: { list: api.payments, getById: api.payment } }));
vi.mock('@/features/vouchers/services/voucher.service', () => ({ voucherService: { list: api.vouchers, getById: api.voucher } }));
vi.mock('@/features/invoices/services/invoice.service', () => ({ invoiceService: { getById: api.invoice } }));
vi.mock('@/features/parties/services/party.service', () => ({ partyService: { getById: api.party } }));

import { buildOpenItems, buildTrialBalance } from '../finance/buildAccountsFinance';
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
  });

  it('carries movements before the period into the opening balance', async () => {
    api.arStatement.mockResolvedValue({ party_name: 'A', currency_code: 'AED', opening_balance: 10, lines: [{ date: '2025-12-01', debit: 100 }, { date: '2026-02-01', debit: 50, document_number: 'X' }, { date: '2026-03-01', credit: 30 }] });
    api.party.mockResolvedValue({ name: 'A' });
    const s = (await loadAccountsFinance({ kind: 'statement' }, { party_id: PARTY }, params))!;
    expect(s.rows.map((r) => r.running)).toEqual(['110.00', '160.00', '130.00']);
    const gl = (await loadAccountsFinance({ kind: 'glReport' }, { party_id: PARTY }, params))!;
    expect(gl.rows[gl.rows.length - 1]).toMatchObject({ debit: '160.00', credit: '30.00', running: '130.00' });
  });

  it('balances the trial balance and reports profit as income less expense', async () => {
    api.chart.mockResolvedValue({ accounts: [{ id: 'r', account_code: '4', account_type: 'REVENUE', account_group: 'REVENUE', currency_code: 'AED' }, { id: 'c', account_code: '5', account_type: 'COST_OF_SALES', account_group: 'EXPENSES' }, { id: 'b', account_code: '1', account_type: 'CURRENT_ASSET', account_group: 'ASSETS' }] });
    api.trial.mockResolvedValue({ lines: [{ account_id: 'r', account_name: 'Sales', debit: 0, credit: 900 }, { account_id: 'c', account_name: 'Cost', debit: 400, credit: 0 }, { account_id: 'b', account_name: 'Bank', debit: 500, credit: 0 }] });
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

  it('does not hide a failed request behind a blank report', async () => {
    api.arAging.mockRejectedValue(new Error('403'));
    await expect(loadAccountsFinance({ kind: 'arAging' }, {}, params)).rejects.toThrow('403');
  });
});
