/** The eight invoice situations, and three of their own, for ledgers, aging, vouchers and statements, built through the live-data functions. */
import type { AgingLine, OpenItemLine, StatementLine } from '@/features/arApAging/types/arApAging.types';
import type { GlPayment } from '@/features/glPayments/types/glPayment.types';
import type { Voucher } from '@/features/vouchers/types/voucher.types';
import {
  buildAgingSummary, buildBankCashSummary, buildJournal, buildLedger, buildOpenItems, buildPayment, buildProfitLoss, buildStatement, buildTrialBalance, statementEntries,
  type AccountsFinanceData, type LedgerAccount, type Period,
} from '../finance/buildAccountsFinance';
import { ACCOUNTS_CASES, type AccountsCase } from './accountsCases';

export type FinanceKind = { kind: string; rowsFrom?: 'party' | 'allocations'; paren?: boolean };
const TODAY = '2026-12-23';
const PERIOD: Period = { from: '2026-01-01', to: TODAY };
const zl = (i: number) => `ZL${String(i + 1).padStart(2, '0')}`;
const day = (i: number) => `2026-${String(1 + (i % 11)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`;
const LONG = 'Sample Global Industrial Machinery Manufacturing and Trading Company Private Limited';

type Setup = { name: string; n: number; amount: number; currency: string; long?: boolean; sparse?: boolean; credits?: boolean; /** every second line is in USD */ mixed?: boolean };
const SETUPS: Setup[] = [
  { name: 'normal', n: 3, amount: 1250.5, currency: 'AED' },
  { name: 'long names', n: 3, amount: 1250.5, currency: 'AED', long: true },
  { name: 'many lines', n: 14, amount: 1250.5, currency: 'AED' },
  { name: 'large amounts', n: 2, amount: 98_765_432.1, currency: 'AED' },
  { name: 'other currency', n: 3, amount: 480, currency: 'USD' },
  { name: 'credit balances', n: 4, amount: 730, currency: 'AED', credits: true },
  { name: 'missing optional fields', n: 1, amount: 100, currency: 'AED', sparse: true },
  { name: 'multi-page', n: 70, amount: 1250.5, currency: 'AED' },
  { name: 'zero balances', n: 3, amount: 0, currency: 'AED' },
  { name: 'several currencies', n: 6, amount: 1250.5, currency: 'AED', mixed: true },
  { name: 'no records', n: 0, amount: 0, currency: 'AED' },
];

function build({ kind, rowsFrom = 'party', paren }: FinanceKind, s: Setup): AccountsFinanceData {
  const party = s.long ? LONG : 'Sample Trading';
  const each = <T>(f: (i: number, amount: number) => T) => Array.from({ length: s.n }, (_, i) => f(i, s.credits && i % 2 ? -s.amount / 2 : s.amount));
  const money = (i: number) => (s.mixed && i % 2 ? 'USD' : s.currency);
  const note = s.sparse ? undefined : s.long ? 'Ocean freight, destination handling, customs documentation and delivery to the consignee warehouse' : 'Ocean freight';

  if (kind === 'arAging' || kind === 'apAging') {
    const lines = each((i, a): AgingLine => ({ party_id: `p${i}`, party_name: `${zl(i)} ${party}`, currency_code: money(i), current: a, days_1_30: a, days_31_60: 0, days_61_90: a, days_over_90: i === 0 ? s.amount * 2 : 0, total: a * 3 + (i === 0 ? s.amount * 2 : 0) }));
    const items: OpenItemLine[] = [{ id: '1', dueDate: '2026-09-10', balanceDue: s.amount }, { id: '2', dueDate: '2026-01-10', balanceDue: s.amount }];
    return buildAgingSummary(lines, new Map([['p0', items]]), TODAY, kind === 'arAging' ? 'ACCOUNTS RECEIVABLE' : 'ACCOUNTS PAYABLE');
  }
  if (kind === 'arOpen' || kind === 'apOpen') {
    return buildOpenItems(each((i, a): OpenItemLine => ({ id: String(i), number: `${zl(i)}/INV/26/00029`, invoiceDate: day(i), currencyCode: money(i), totalAmount: a, balanceDue: a, raw: s.sparse ? undefined : { remarks: note, job_number: 'JOB/FE/11/26/00029', reference_number: 'PO 987890', reference_date: day(i), mbl_number: 'MBL128932', hbl_number: 'HBL98630', origin_port_name: s.long ? 'Jebel Ali Free Zone Terminal 2' : 'Jebel Ali' } })), TODAY, s.currency, paren, true);
  }
  if (kind === 'statement' || kind.startsWith('gl')) {
    const lines = each((i, a): StatementLine => ({ document_number: `${zl(i)}/INV/26/29`, date: day(i), currency_code: money(i), description: note, job_number: s.sparse ? undefined : 'JOB/FE/11/26/00029', debit: a > 0 ? a : 0, credit: a < 0 ? -a : 0 }));
    const entries = statementEntries(lines, party, s.currency);
    return kind === 'statement' ? buildStatement(entries, PERIOD, 500, party, s.currency) : buildLedger(kind as 'glReport', entries, PERIOD, 500, `ACCOUNTS RECEIVABLE - ${party}`, s.currency);
  }
  if (kind === 'bankCashSummary') {
    return buildBankCashSummary(each((i, a) => ({ name: `${zl(i)} ${s.long ? 'Sample International Commercial Bank current account for overseas agents' : 'Sample Bank'}`, currency: money(i), entries: [a, -a / 2].map((n) => ({ date: day(i), voucher: '', narration: '', party: '', job: '', ref: '', branch: s.sparse ? '' : 'DUBAI', currency: '', debit: n > 0 ? n : 0, credit: n < 0 ? -n : 0 })) })), PERIOD);
  }
  if (kind === 'journal') {
    const n = Math.ceil(s.n / 2) * 2;
    const lines = Array.from({ length: n }, (_, i) => ({ id: String(i), account_id: String(i), account_code: String(1000 + i), account_name: s.long ? 'Accounts receivable for overseas freight customers' : 'Accounts receivable', debit_amount: i % 2 ? 0 : s.amount, credit_amount: i % 2 ? s.amount : 0, narration: `${zl(i)} ${note ?? ''}` }));
    return buildJournal({ id: '1', voucher_number: 'JV/26/00012', voucher_type: 'JOURNAL', status: 'POSTED', currency_code: s.currency, voucher_date: TODAY, party_name: party, narration: note, reference_number: s.sparse ? undefined : 'PO 987890', lines } as Voucher);
  }
  if (kind === 'payment' || kind === 'receipt') {
    const total = s.amount * s.n;
    const allocations = each((i) => ({ id: String(i), invoice_id: String(i), invoice_number: `${zl(i)}/INV/26/29`, amount: s.amount }));
    return buildPayment({ id: '1', payment_number: 'PV/26/00012', direction: kind === 'payment' ? 'PAYMENT' : 'RECEIPT', payment_method: 'CHEQUE', status: 'POSTED', party_id: 'p', party_name: party, amount: total, currency_code: s.currency, payment_date: TODAY, bank_account_name: s.sparse ? undefined : 'Sample Bank Current Account', narration: note, cheque_number: s.sparse ? undefined : '000123', cheque_date: s.sparse ? undefined : TODAY, allocations } as GlPayment, rowsFrom, TODAY, new Map(s.sparse ? [] : allocations.map((a) => [a.invoice_id, { date: TODAY, job: 'JOB/26/29', description: 'JOB NO. JOB/26/29' }])));
  }
  const types = [['ASSETS', 'CURRENT_ASSET'], ['LIABILITIES', 'CURRENT_LIABILITY'], ['REVENUE', 'REVENUE'], ['EXPENSES', 'COST_OF_SALES'], ['EXPENSES', 'EXPENSE']] as const;
  const pl = kind.startsWith('profitLoss');
  const accounts = each((i, a): LedgerAccount => {
    const [group, type] = (pl ? types.slice(2) : types)[i % (pl ? 3 : 5)]!;
    const debit = group === 'ASSETS' || group === 'EXPENSES';
    return { code: String(1000 + i), name: `${zl(i)} ${s.long ? 'Provision for overseas agency commission and freight rebates receivable' : 'Freight account'}`, group, type, opening: s.sparse ? 0 : 200, debit: debit ? a : 0, credit: debit ? 0 : a };
  });
  if (pl) return buildProfitLoss(kind as 'profitLoss', accounts, s.sparse ? [] : accounts, Array.from({ length: 12 }, (_, i) => (i === 0 ? accounts : [])), PERIOD, { from: '2025-01-01', to: '2025-12-23' }, s.currency);
  return buildTrialBalance(kind as 'trialBalance', accounts, accounts, PERIOD);
}

const LISTS_PARTY = /^(arOpen|apOpen|statement|gl|payment|receipt|journal)/;
/** Rows that must be found on the page; vouchers printed as one party line list their invoices only in the "against" table. */
const listed = (face: string, k: FinanceKind, s: Setup) => {
  if (k.kind === 'journal') return Math.ceil(s.n / 2) * 2;
  // A settled invoice is not outstanding.
  if (/Open$/.test(k.kind) && !s.amount) return 0;
  if (k.kind === 'payment' && k.rowsFrom === 'party') return /FORMAT_3$/.test(face) ? s.n : 0;
  if (k.kind === 'receipt') return /FORMAT_2$/.test(face) ? s.n : 0;
  return s.n;
};
export function financeCases(face: string, k: FinanceKind): AccountsCase[] {
  return SETUPS.map((s, i) => {
    const lines = listed(face, k, s);
    const party = s.long ? LONG : 'Sample Trading';
    const amount = Math.abs(s.credits && k.kind !== 'journal' ? s.amount / 2 : s.amount).toLocaleString('en-US', { minimumFractionDigits: 2 });
    return {
      name: s.name, customer: LISTS_PARTY.test(k.kind) ? party : '', lines, total: !s.n || (!s.amount && !lines) ? '' : k.kind === 'payment' || k.kind === 'receipt' ? (s.amount * s.n).toLocaleString('en-US', { minimumFractionDigits: 2 }) : amount,
      multiPage: s.n > 60 && lines > 60 && k.kind !== 'journal', data: { ...ACCOUNTS_CASES[i % ACCOUNTS_CASES.length]!.data, billToLines: [party, 'House 33, Street 06, Sample City'], currencyCode: s.currency, finance: build(k, s) },
    };
  });
}
