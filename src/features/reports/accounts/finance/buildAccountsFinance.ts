/**
 * Turns finance service results into printable rows. Pure functions: every figure comes from the
 * records passed in, and totals are the sum of the rows printed.
 */
import type { AgingLine, OpenItemLine, StatementLine } from '@/features/arApAging/types/arApAging.types';
import type { ChartOfAccount, TrialBalanceLine } from '@/features/chartOfAccounts/types/chartOfAccount.types';
import type { GlPayment } from '@/features/glPayments/types/glPayment.types';
import type { Voucher } from '@/features/vouchers/types/voucher.types';
import { invoiceAmountInWords } from '@/features/invoices/utils/generateInvoicePdf';
import type { AccountsRow } from '../accountsFace.types';

export type AccountsFinanceData = { text: Record<string, string>; rows: AccountsRow[]; sums?: AccountsRow; aging?: AccountsRow; against?: AccountsRow[] };
export type Period = { from: string; to: string };

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const sum = (all: number[]) => r2(all.reduce((a, b) => a + b, 0));
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
export const isoDay = (v: unknown) => /^\d{4}-\d{2}-\d{2}/.exec(str(v))?.[0] ?? '';
/** The finance references print two-digit years (28-JAN-19). */
export const printDay = (v: unknown, long = false) => {
  const d = isoDay(v);
  return d ? `${d.slice(8, 10)}-${MONTHS[Number(d.slice(5, 7)) - 1]}-${d.slice(long ? 0 : 2, 4)}` : str(v);
};
const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
/** Negative amounts print as (1,000.00) or -1,000.00, as in the reference of each format. */
export const amountText = (n: number | null | undefined, paren = false) => {
  if (n == null || !Number.isFinite(n)) return '';
  const v = r2(n);
  const t = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return v < 0 ? (paren ? `(${t})` : `-${t}`) : t;
};
const words = (n: number, currency: string) => (currency ? invoiceAmountInWords(n, currency) : '');
const periodText = (p: Period) => ({ fromDate: printDay(p.from), toDate: printDay(p.to), period: `${printDay(p.from)} To ${printDay(p.to)}`, branch: 'ALL' });

// ---------- aging summary ----------
/** Day limits of the printed buckets 0-30 … 151 and above. */
const bucketOf = (days: number, limits: number[]) => { const i = limits.findIndex((l) => days <= l); return i < 0 ? limits.length : i; };
const over90 = (items: OpenItemLine[], asOf: string, basis: 'dueDate' | 'invoiceDate') => {
  const out = [0, 0, 0];
  for (const it of items) {
    const day = isoDay(it[basis]) || isoDay(it.invoiceDate);
    const days = day ? daysBetween(day, asOf) : 0;
    if (days > 90) out[bucketOf(days, [120, 150])]! += it.balanceDue ?? 0;
  }
  return out.map(r2);
};
export function buildAgingSummary(lines: AgingLine[], openItems: Map<string, OpenItemLine[]>, asOf: string, account: string): AccountsFinanceData {
  const totals = Array.from({ length: 7 }, () => 0);
  const rows = lines.map((l) => {
    const first = r2(l.current + l.days_1_30);
    let late: number[] = [];
    let comments = str(l.comments);
    if (l.days_over_90) {
      const items = openItems.get(l.party_id ?? '') ?? [];
      // The service gives one figure over 90 days. It is split only when the open items add up to it.
      const split = (['dueDate', 'invoiceDate'] as const).map((b) => over90(items, asOf, b)).find((q) => Math.abs(sum(q) - l.days_over_90) < 0.011);
      if (split) late = split; else comments = [comments, `Over 90 days: ${amountText(l.days_over_90, true)}`].filter(Boolean).join(' ');
    }
    const b = [first, l.days_31_60, l.days_61_90, ...(late.length ? late : [0, 0, 0])];
    [l.total, ...b].forEach((n, i) => { totals[i] = r2(totals[i]! + n); });
    return {
      party: str(l.party_name) || str(l.party_code), salesperson: str(l.salesperson_name), os: amountText(l.total, true), comments, creditDays: str(l.credit_days), creditAmount: typeof l.credit_limit === 'number' ? amountText(l.credit_limit) : '',
      ...Object.fromEntries(b.map((n, i) => [`b${i + 1}`, n ? amountText(n, true) : ''])),
    } as AccountsRow;
  });
  return { text: { toDate: printDay(asOf), branch: 'ALL', account }, rows, sums: { os: amountText(totals[0], true), ...Object.fromEntries(totals.slice(1).map((n, i) => [`b${i + 1}`, n ? amountText(n, true) : ''])) } };
}

// ---------- outstanding letters and statements ----------
export function buildOpenItems(items: OpenItemLine[], asOf: string, currency: string, paren = false): AccountsFinanceData {
  const open = items.filter((i) => i.balanceDue).sort((a, b) => isoDay(a.invoiceDate).localeCompare(isoDay(b.invoiceDate)));
  const currencies = [...new Set(open.map((i) => str(i.currencyCode) || currency).filter(Boolean))];
  const single = currencies.length <= 1;
  let running = 0;
  const age = Array.from({ length: 7 }, () => 0);
  const rows = open.map((i) => {
    const os = i.balanceDue ?? 0;
    const day = isoDay(i.invoiceDate);
    const days = day ? daysBetween(day, asOf) : undefined;
    const raw = i.raw ?? {};
    const job = raw.job as Record<string, unknown> | undefined;
    const pick = (...keys: string[]) => { for (const k of keys) { const v = str(raw[k]) || str(job?.[k]); if (v) return v; } return ''; };
    running = r2(running + os);
    if (days != null) age[bucketOf(days, [30, 60, 90, 120, 150, 180])]! += os;
    const row: AccountsRow = {
      date: printDay(i.invoiceDate), voucher: str(i.number), currency: str(i.currencyCode) || currency, branch: pick('branch_name', 'branch_code'), refNo: pick('lpo_number', 'reference_number', 'reference'), refDate: printDay(pick('reference_date')),
      narration: [pick('remarks', 'notes', 'narration'), pick('job_number') && `JOB NO. ${pick('job_number')}`].filter(Boolean).join(' / ') || (single ? '' : str(i.currencyCode)),
      amount: amountText(i.totalAmount, paren), os: amountText(os, paren), running: single ? amountText(running, paren) : '', days: days == null ? '' : String(days), unmatched: os < 0 ? amountText(-os) : amountText(0),
      pol: pick('origin_port_name', 'origin_port_code', 'pol'), master: pick('mbl_number', 'mbl_no', 'mawb_number', 'mawb_no'), house: pick('hbl_number', 'hbl_no', 'hawb_number', 'hawb_no'),
    };
    if (days != null) row[`b${bucketOf(days, [30, 60, 90, 120, 150]) + 1}`] = amountText(os, paren);
    return row;
  });
  const code = currencies[0] ?? currency;
  // Amounts in different currencies are never added together.
  return {
    text: { toDate: printDay(asOf), branch: 'ALL', currencyCode: single ? code : '', total: single ? amountText(running, paren) : '', totalWords: single && open.length ? words(running, code) : '' },
    rows, aging: single && open.length ? { os: amountText(running, paren), ...Object.fromEntries(age.map((n, i) => [`b${i + 1}`, n ? amountText(n, paren) : ''])) } : undefined,
  };
}

// ---------- ledgers ----------
export type LedgerEntry = { date: string; voucher: string; narration: string; party: string; job: string; ref: string; currency: string; debit: number; credit: number };
export const statementEntries = (lines: StatementLine[], party: string, currency: string): LedgerEntry[] => lines.map((l) => ({
  date: isoDay(l.date), voucher: str(l.document_number) || str(l.reference), narration: str(l.description) || str(l.type), party, job: str(l.job_number), ref: str(l.document_number) ? str(l.reference) : '', currency: str(l.currency_code) || currency, debit: l.debit ?? 0, credit: l.credit ?? 0,
}));
/** Movements before the period become the opening balance. */
const openLedger = (entries: LedgerEntry[], p: Period, opening: number) => {
  const before = entries.filter((e) => e.date && e.date < p.from);
  const inside = entries.filter((e) => (!e.date || e.date >= p.from) && (!e.date || e.date <= p.to));
  const debit = r2(sum(before.map((e) => e.debit)) + Math.max(0, opening));
  const credit = r2(sum(before.map((e) => e.credit)) + Math.max(0, -opening));
  return { inside, debit, credit, balance: r2(debit - credit) };
};
const dayBefore = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

export function buildStatement(entries: LedgerEntry[], p: Period, opening: number, party: string, currency: string): AccountsFinanceData {
  const o = openLedger(entries, p, opening);
  let running = o.balance;
  const rows: AccountsRow[] = [{ date: printDay(dayBefore(p.from)), glDate: printDay(dayBefore(p.from)), narration: 'Opening Balance', currency, fcy: amountText(o.balance), os: amountText(o.balance), running: amountText(o.balance) }];
  for (const e of o.inside) {
    const net = r2(e.debit - e.credit);
    running = r2(running + net);
    rows.push({ voucher: e.voucher, date: printDay(e.date), glDate: printDay(e.date), cheque: e.ref, shipment: '', job: e.job, narration: e.narration, currency: e.currency, fcy: amountText(net), os: amountText(net), running: amountText(running) });
  }
  return { text: { ...periodText(p), party }, rows };
}

export function buildLedger(kind: 'glListing' | 'glCurrency' | 'glReport', entries: LedgerEntry[], p: Period, opening: number, account: string, currency: string): AccountsFinanceData {
  const o = openLedger(entries, p, opening);
  const paren = kind === 'glReport';
  const twice = (n: number | string) => { const t = typeof n === 'string' ? n : amountText(n, paren); return kind === 'glCurrency' ? `${t}\n${t}` : t; };
  let running = o.balance;
  const rows: AccountsRow[] = [{ date: printDay(dayBefore(p.from)), narration: 'OPENING BALANCE', debit: twice(o.debit), credit: twice(o.credit), running: twice(o.balance) }];
  const total = (label: string, list: LedgerEntry[], style: string, extra: { debit: number; credit: number } = { debit: 0, credit: 0 }): AccountsRow => {
    const debit = r2(sum(list.map((e) => e.debit)) + extra.debit);
    const credit = r2(sum(list.map((e) => e.credit)) + extra.credit);
    return { _s: style, [kind === 'glCurrency' ? 'date' : 'voucher']: label, debit: twice(debit), credit: twice(credit), running: style === 'grandTotal' ? twice(r2(debit - credit)) : '' };
  };
  const months = [...new Set(o.inside.map((e) => e.date.slice(0, 7)))];
  for (const month of months) {
    const inMonth = o.inside.filter((e) => e.date.slice(0, 7) === month);
    const currencies = [...new Set(inMonth.map((e) => e.currency || currency))];
    for (const cur of kind === 'glListing' ? [''] : currencies) {
      const list = cur ? inMonth.filter((e) => (e.currency || currency) === cur) : inMonth;
      for (const e of list) {
        const net = r2(e.debit - e.credit);
        running = r2(running + net);
        rows.push({
          date: printDay(e.date), voucher: e.voucher, narration: e.narration, party: e.party, job: e.job, refNo: e.ref, refDate: '', currency: e.currency || currency, orgAmount: amountText(Math.abs(net)),
          debit: kind === 'glReport' && !e.debit ? '' : twice(e.debit), credit: kind === 'glReport' && !e.credit ? '' : twice(e.credit), running: kind === 'glListing' ? amountText(net) : twice(running),
        });
      }
      if (cur) rows.push(total(kind === 'glReport' ? 'Currency Total :' : 'Currency Total', list, 'currencyTotal'));
    }
    if (kind !== 'glListing') rows.push(total(kind === 'glReport' ? 'Monthly Total :' : 'Monthly Total', inMonth, 'currencyTotal'));
  }
  if (kind !== 'glListing') rows.push(total(kind === 'glReport' ? 'Grand Total :' : 'Grand Total', o.inside, 'grandTotal', o));
  return { text: { ...periodText(p), account }, rows };
}

// ---------- vouchers ----------
export function buildJournal(v: Voucher, accountNames: Map<string, ChartOfAccount> = new Map()): AccountsFinanceData {
  const currency = str(v.currency_code);
  const lines = v.lines ?? [];
  const rows = lines.map((l) => {
    const acc = accountNames.get(l.account_id);
    const amount = l.debit_amount || l.credit_amount;
    const cur = str(l.currency_code) || currency;
    const rate = l.exchange_rate || v.exchange_rate || 1;
    // Debit and credit are booked in the voucher currency; a line in another currency also shows its own amount.
    const foreign = cur !== currency && rate !== 1;
    return {
      account: [str(l.account_code) || acc?.account_code, str(l.account_name) || acc?.account_name].filter(Boolean).join('-'), narration: str(l.narration), currency: cur,
      fcy: amountText(foreign ? amount / rate : amount), exRate: (foreign ? rate : 1).toFixed(5), debit: l.debit_amount ? amountText(l.debit_amount) : '', credit: l.credit_amount ? amountText(l.credit_amount) : '',
    } as AccountsRow;
  });
  return {
    text: { voucherNo: str(v.voucher_number), date: printDay(v.voucher_date), dateStatus: [printDay(v.voucher_date), v.status && `(${v.status})`].filter(Boolean).join(' '), party: str(v.party_name), narration: str(v.narration), remarks: str(v.reference_number), currencyCode: currency, branch: '' },
    rows, sums: { debit: amountText(sum(lines.map((l) => l.debit_amount || 0))), credit: amountText(sum(lines.map((l) => l.credit_amount || 0))) },
  };
}

export function buildPayment(p: GlPayment, rowsFrom: 'party' | 'allocations', today: string, invoices: Map<string, { date?: string; job?: string; description?: string }> = new Map()): AccountsFinanceData {
  const currency = str(p.currency_code);
  const all = p.allocations ?? [];
  const method = str(p.payment_method).replace(/_/g, ' ');
  const chequeRef = [str(p.cheque_number) || str(p.reference_number), printDay(p.cheque_date)].filter(Boolean).join(' / ');
  const against = all.map((a) => {
    const inv = invoices.get(a.invoice_id);
    return { voucher: str(a.invoice_number), date: printDay(inv?.date), ref: '', description: inv?.description ?? '', drcr: p.direction === 'RECEIPT' ? 'Cr' : 'Dr', currency, fcy: amountText(a.amount), amount: amountText(a.amount) } as AccountsRow;
  });
  const allocated = sum(all.map((a) => a.amount));
  const main: AccountsRow[] = rowsFrom === 'allocations' && all.length
    ? all.map((a) => ({ description: `Against ${str(a.invoice_number) || 'invoice'}`, job: invoices.get(a.invoice_id)?.job ?? '', amount: amountText(a.amount) }))
    : [{ description: str(p.party_name) || str(p.gl_account_name), job: '', amount: amountText(p.amount) }];
  // Whatever is not allocated still belongs to the voucher total.
  if (rowsFrom === 'allocations' && all.length && Math.abs(p.amount - allocated) > 0.004) main.push({ description: 'On account', job: '', amount: amountText(r2(p.amount - allocated)) });
  main.forEach((r, i) => { r.index = String((i + 1) * 10); });
  const jobs = [...new Set([...invoices.values()].map((i) => i.job).filter(Boolean))].join(', ');
  const vi = (iso: string) => (iso ? `Ngày ${iso.slice(8, 10)} tháng ${iso.slice(5, 7)} năm ${iso.slice(0, 4)}` : '');
  return {
    text: {
      voucherNo: str(p.voucher_number) || str(p.payment_number), voucherTitle: p.payment_method === 'CASH' ? 'CASH PAYMENT' : 'BANK PAYMENT', date: printDay(p.payment_date), dateStatus: [printDay(p.payment_date), p.status && `(${p.status})`].filter(Boolean).join(' '),
      party: str(p.party_name), client: '', bankAccount: str(p.bank_account_name) || str(p.gl_account_name), method, methodRef: [method, chequeRef && `Ref : ${chequeRef}`].filter(Boolean).join(' '), referenceNo: str(p.reference_number) || str(p.cheque_number), jobNumber: jobs, shipmentNumber: '',
      narration: str(p.narration), remarks: '', currencyCode: currency, total: amountText(p.amount), totalWords: words(p.amount, currency), againstTotal: all.length ? amountText(allocated) : '', dateVi: vi(isoDay(p.payment_date)), todayVi: vi(today), today: printDay(today, true), dateLong: printDay(p.payment_date, true),
    },
    rows: main, against,
  };
}

// ---------- trial balance, profit and loss ----------
export type LedgerAccount = { code: string; name: string; group: string; type: string; opening: number; debit: number; credit: number };
const TYPE_LABEL: Record<string, string> = {
  CURRENT_ASSET: 'CURRENT ASSET', FIXED_ASSET: 'FIXED ASSET', CURRENT_LIABILITY: 'CURRENT LIABILITIES', LONG_TERM_LIABILITY: 'LONG TERM LIABILITIES', EQUITY: 'EQUITY',
  REVENUE: 'DIRECT INCOME', OTHER_INCOME: 'INDIRECT INCOME', COST_OF_SALES: 'DIRECT EXPENSES', EXPENSE: 'INDIRECT EXPENSES', OTHER_EXPENSE: 'OTHER EXPENSES',
};
const GROUP_LABEL: Record<string, string> = { ASSETS: 'ASSET', LIABILITIES: 'LIABILITY', EQUITY: 'EQUITY', REVENUE: 'INCOME', EXPENSES: 'EXPENSE' };
const GROUPS = Object.keys(GROUP_LABEL);
const INCOME = ['REVENUE', 'OTHER_INCOME'];
const EXPENSE = ['COST_OF_SALES', 'EXPENSE', 'OTHER_EXPENSE'];

export function ledgerAccounts(lines: TrialBalanceLine[], chart: ChartOfAccount[]): LedgerAccount[] {
  const byId = new Map(chart.map((a) => [a.id, a]));
  const byCode = new Map(chart.map((a) => [a.account_code, a]));
  return lines.filter((l) => { const a = byId.get(l.account_id ?? '') ?? byCode.get(l.account_code ?? ''); return !a?.is_header && l.is_header !== true; }).map((l) => {
    const a = byId.get(l.account_id ?? '') ?? byCode.get(l.account_code ?? '');
    const group = str(l.account_group).toUpperCase() || a?.account_group || '';
    const type = a?.account_type || str(l.account_type) || ({ ASSETS: 'CURRENT_ASSET', LIABILITIES: 'CURRENT_LIABILITY', EQUITY: 'EQUITY', REVENUE: 'REVENUE', EXPENSES: 'EXPENSE' } as Record<string, string>)[group] || '';
    return { code: str(l.account_code) || a?.account_code || '', name: str(l.account_name) || a?.account_name || '', group, type, opening: r2((Number(l.opening_debit) || 0) - (Number(l.opening_credit) || 0)), debit: l.debit ?? 0, credit: l.credit ?? 0 };
  });
}
const label = (a: LedgerAccount) => [a.code, a.name].filter(Boolean).join(' - ');
const closing = (a: LedgerAccount) => r2(a.opening + a.debit - a.credit);
const typesIn = (list: LedgerAccount[]) => [...Object.keys(TYPE_LABEL), ...new Set(list.map((a) => a.type).filter((t) => !TYPE_LABEL[t]))].filter((t) => list.some((a) => a.type === t));

export function buildTrialBalance(kind: 'trialBalance' | 'trialBalanceMonth' | 'trialBalanceBranch', year: LedgerAccount[], month: LedgerAccount[], p: Period): AccountsFinanceData {
  const m = (n: number) => amountText(n, true);
  const rows: AccountsRow[] = [];
  const monthOf = new Map(month.map((a) => [a.code || a.name, r2(a.debit - a.credit)]));
  const cells = (list: LedgerAccount[]): AccountsRow => {
    const debit = sum(list.map((a) => a.debit)); const credit = sum(list.map((a) => a.credit)); const end = sum(list.map(closing));
    if (kind === 'trialBalanceMonth') return { debit: m(sum(list.map((a) => monthOf.get(a.code || a.name) ?? 0))), credit: m(end) };
    return { opening: m(sum(list.map((a) => a.opening))), debit: m(debit), credit: m(kind === 'trialBalance' ? -credit : credit), closing: m(end) };
  };
  const groups = [...GROUPS, ...new Set(year.map((a) => a.group).filter((g) => !GROUPS.includes(g)))].filter((g) => year.some((a) => a.group === g));
  if (kind === 'trialBalanceMonth') rows.push({ _s: 'type', name: 'GROUP' });
  if (kind === 'trialBalanceBranch') rows.push({ _s: 'type', name: 'Branch : ALL' });
  for (const g of groups) {
    const inGroup = year.filter((a) => a.group === g);
    const title = GROUP_LABEL[g] ?? (g || 'OTHER');
    if (kind === 'trialBalanceBranch') {
      rows.push({ _s: 'group', name: title });
      for (const a of [...inGroup].sort((x, y) => x.name.localeCompare(y.name))) rows.push({ _s: 'item', name: a.name, ...cells([a]) });
      rows.push({ _s: 'total', name: `${title} TOTAL :`, ...cells(inGroup) });
      continue;
    }
    if (kind === 'trialBalance') rows.push({ _s: 'type', name: title });
    for (const t of typesIn(inGroup)) {
      const list = inGroup.filter((a) => a.type === t);
      const name = TYPE_LABEL[t] ?? (t || 'OTHER');
      rows.push({ _s: 'group', name });
      for (const a of list) rows.push({ _s: 'item', name: label(a), ...cells([a]) });
      rows.push({ _s: 'total', name: kind === 'trialBalance' ? 'TOTAL :' : `TOTAL ${name}`, ...cells(list) });
    }
    if (kind === 'trialBalance') rows.push({ _s: 'typeTotal', name: `${title} TOTAL :`, ...cells(inGroup) });
  }
  if (year.length) rows.push({ _s: 'typeTotal', name: kind === 'trialBalance' ? 'GRAND TOTAL :' : kind === 'trialBalanceMonth' ? 'TOTAL GROUP' : 'BRANCH TOTAL :', ...cells(year) });
  return { text: periodText(p), rows };
}

/** Income is credit less debit, so expenses are negative and the total is the profit. */
const result = (a: LedgerAccount) => r2(a.credit - a.debit);
export function buildProfitLoss(kind: 'profitLoss' | 'profitLossSides' | 'profitLossMonths', now: LedgerAccount[], before: LedgerAccount[], months: LedgerAccount[][], p: Period, previous: Period, currency: string): AccountsFinanceData {
  const m = (n: number) => amountText(n, true);
  const types = [...INCOME, ...EXPENSE];
  const every = [...now, ...before, ...months.flat()].filter((a) => types.includes(a.type));
  const accounts = [...new Map(every.map((a) => [a.code || a.name, a])).values()];
  const value = (list: LedgerAccount[], keys: string[]) => sum(list.filter((a) => keys.includes(a.code || a.name)).map(result));
  const cells = (keys: string[]): AccountsRow => {
    if (kind === 'profitLoss') return { debit: before.length ? m(value(before, keys)) : '', credit: m(value(now, keys)) };
    const each = months.map((q) => value(q, keys));
    return { ...Object.fromEntries(each.map((n, i) => [`b${i + 1}`, n ? m(n) : ''])), b0: m(value(now, keys)) };
  };
  const keyOf = (list: LedgerAccount[]) => list.map((a) => a.code || a.name);
  const income = m(value(now, keyOf(accounts.filter((a) => INCOME.includes(a.type)))));
  const expense = m(value(now, keyOf(accounts.filter((a) => EXPENSE.includes(a.type)))));
  const text: Record<string, string> = { ...periodText(p), previousPeriod: before.length ? `${printDay(previous.from)} To ${printDay(previous.to)}` : 'To', currencyCode: currency, incomeTotal: income, expenseTotal: expense, netTotal: m(value(now, keyOf(accounts))) };
  for (let i = 0; i < 12; i += 1) text[`month${i + 1}`] = `${p.from.slice(0, 4)}${String(i + 1).padStart(2, '0')}`;
  if (kind === 'profitLossSides') {
    const side = (keys: string[], col: 'income' | 'expense') => keys.flatMap((t) => {
      const list = accounts.filter((a) => a.type === t);
      if (!list.length) return [];
      const s = col === 'income' ? '' : '2';
      return [{ [`_s${s}`]: `group${s}`, [`name${s}`]: TYPE_LABEL[t]! }, ...list.map((a) => ({ [`_s${s}`]: `item${s}`, [`name${s}`]: a.name, [col]: m(value(now, keyOf([a]))) })), { [`_s${s}`]: `total${s}`, [`name${s}`]: `${TYPE_LABEL[t]} TOTAL :`, [col]: m(value(now, keyOf(list))) }] as AccountsRow[];
    });
    const left = side(INCOME, 'income'); const right = side(EXPENSE, 'expense');
    return { text, rows: Array.from({ length: Math.max(left.length, right.length) }, (_, i) => ({ ...left[i], ...right[i] }) as AccountsRow) };
  }
  const rows: AccountsRow[] = accounts.length ? [{ _s: 'type', name: 'PROFIT AND LOSS' }] : [];
  for (const t of types) {
    const list = accounts.filter((a) => a.type === t);
    if (!list.length) continue;
    rows.push({ _s: 'group', name: TYPE_LABEL[t]! }, ...list.map((a) => ({ _s: 'item', name: a.name, ...cells(keyOf([a])) }) as AccountsRow), { _s: 'total', name: `${TYPE_LABEL[t]} TOTAL`, ...cells(keyOf(list)) });
  }
  if (accounts.length) rows.push({ _s: 'grand', name: 'PROFIT AND LOSS TOTAL', ...cells(keyOf(accounts)) });
  return { text, rows };
}

// ---------- jobs not invoiced ----------
/** What a job record adds to a row of the "job not invoiced" service. */
export type JobFacts = { client?: string; date?: string; shipment?: string; department?: string; pol?: string; pod?: string };
const first = (row: Record<string, unknown>, keys: string[]) => keys.map((k) => row[k]).find((v) => v != null && v !== '' && !(Array.isArray(v) && !v.length));
const listed = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean).join(', ') : str(v));
const figure = (v: unknown) => { const n = typeof v === 'string' ? Number(v.replace(/,/g, '')) : v; return typeof n === 'number' && Number.isFinite(n) ? n : undefined; };
/** A figure the service does not send stays blank: a missing cost is not a cost of zero. */
export function buildJobNotInvoiced(items: Record<string, unknown>[], jobs: Map<string, JobFacts>, period: string): AccountsFinanceData {
  const code = (r: Record<string, unknown>) => str(first(r, ['currency_code', 'currency']));
  const currencies = [...new Set(items.map(code).filter(Boolean))];
  const single = currencies.length === 1 && items.every(code);
  const money = (r: Record<string, unknown>, keys: string[]) => {
    const t = amountText(figure(first(r, keys)));
    return t && !single && code(r) ? `${code(r)} ${t}` : t;
  };
  const rows = items.map((r) => {
    const j = jobs.get(str(first(r, ['job_id', 'id']))) ?? {};
    const pick = (keys: string[], other?: string) => listed(first(r, keys)) || other || '';
    return {
      party: pick(['client_name', 'customer_name', 'party_name', 'billing_party_name'], j.client), job: pick(['job_number', 'job_no']), date: printDay(first(r, ['job_date', 'date']) ?? j.date),
      shipment: pick(['shipment_numbers', 'shipment_number'], j.shipment), department: pick(['department_name', 'department'], j.department),
      pol: pick(['origin_port_name', 'pol_name', 'origin_port_code'], j.pol), pod: pick(['dest_port_name', 'pod_name', 'dest_port_code'], j.pod),
      sale: money(r, ['uninvoiced_sale', 'uninvoiced_amount']), cost: money(r, ['cost', 'total_cost']),
    };
  });
  return { text: { period, amountCurrency: single ? ` (${currencies[0]})` : '' }, rows };
}
