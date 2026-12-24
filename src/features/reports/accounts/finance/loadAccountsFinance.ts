/** Loads live records for the Accounts finance faces through the existing finance services. */
import { arApAgingService } from '@/features/arApAging/services/arApAging.service';
import type { OpenItemLine } from '@/features/arApAging/types/arApAging.types';
import { chartOfAccountService } from '@/features/chartOfAccounts/services/chartOfAccount.service';
import type { ChartOfAccount } from '@/features/chartOfAccounts/types/chartOfAccount.types';
import { glPaymentService } from '@/features/glPayments/services/glPayment.service';
import type { GlPayment } from '@/features/glPayments/types/glPayment.types';
import { invoiceService } from '@/features/invoices/services/invoice.service';
import { JOB_TYPE_LABELS } from '@/features/jobs/constants/job.constants';
import { jobService } from '@/features/jobs/services/job.service';
import { operationsService } from '@/features/operations/services/operations.service';
import { isApPartyType } from '@/features/parties/constants/party.constants';
import { partyService } from '@/features/parties/services/party.service';
import { voucherService } from '@/features/vouchers/services/voucher.service';
import type { Voucher } from '@/features/vouchers/types/voucher.types';
import { isUuid } from '@/lib/isUuid';
import kinds from '../accountsFinanceKinds.json';
import {
  buildAgingSummary, buildBankCashSummary, buildJobNotInvoiced, buildJournal, buildLedger, buildOpenItems, buildPayment, buildProfitLoss, buildStatement, buildTrialBalance, isoDay, ledgerAccounts, monthsFrom, statementClosing, statementEntries,
  printDay, withOpenings, type AccountsFinanceData, type JobFacts, type LedgerAccount, type LedgerEntry, type Period,
} from './buildAccountsFinance';

export type FinanceContext = { party_id?: string; invoice_id?: string; job_id?: string };
type Kind = { kind: string; rowsFrom?: 'party' | 'allocations'; paren?: boolean; /** the form has a local amount column */ local?: boolean; /** listed under Invoices: reads its data as it was approved */ asApproved?: boolean };

export const financeKindFor = (face?: string): Kind | undefined => (face ? (kinds as Record<string, Kind>)[face] : undefined);

/** Invoice faces that also list the customer's unpaid invoices: 'all' includes the invoice being printed. */
const OUTSTANDING: Record<string, 'all' | 'others'> = {
  SIMPLE_INVOICE_INDIA_WITH_OS_RPM_REF_767: 'others', SIMPLE_INVOICE_WITH_OS_RPM_REF_76: 'others', SIMPLE_INVOICEVAT_RPM_REF_673: 'all',
};
export const outstandingFor = (face?: string) => (face ? OUTSTANDING[face] : undefined);

const id = (v?: string) => (v && isUuid(v.trim()) ? v.trim() : undefined);
const local = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayBefore = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const yearBefore = (day: string) => `${Number(day.slice(0, 4)) - 1}${day.slice(4).replace('-02-29', '-02-28')}`;
/** Runs `job` for each item, a few at a time, so a long list does not flood the API. */
async function eachLimited<T, R>(items: T[], job: (item: T) => Promise<R>, limit = 5): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += limit) out.push(...(await Promise.all(items.slice(i, i + limit).map(job))));
  return out;
}
const newest = <T extends { deleted_at?: string | null; status?: string }>(list: T[], day: (t: T) => string | undefined): T | undefined =>
  list.filter((t) => !t.deleted_at && t.status !== 'CANCELLED').sort((a, b) => isoDay(day(b)).localeCompare(isoDay(day(a))))[0];

async function partyOf(ctx: FinanceContext): Promise<string | undefined> {
  if (id(ctx.party_id)) return id(ctx.party_id);
  return id(ctx.invoice_id) ? id((await invoiceService.getById(id(ctx.invoice_id)!)).party_id ?? undefined) : undefined;
}

export async function loadOutstanding(mode: 'all' | 'others', ctx: FinanceContext): Promise<Pick<AccountsFinanceData, 'rows' | 'aging'> | undefined> {
  const party = await partyOf(ctx);
  if (!party) return undefined;
  const open = await arApAgingService.getArOpenItems({ party_id: party });
  const items = mode === 'all' ? open.items : open.items.filter((i) => i.id !== ctx.invoice_id);
  const { rows, aging, text } = buildOpenItems(items, local(new Date()), open.currencyCode ?? '');
  return { rows, aging: aging && { ...aging, currency: text.currencyCode ?? '' } };
}

/** A branch or a period typed in the form also limits which voucher is picked. */
const asked = (params: Record<string, string>, day: (t: never) => string | undefined) => (t: { branch_id?: string }) => {
  const d = isoDay(day(t as never));
  const [from, to, branch] = [isoDay(params.from_date), isoDay(params.to_date), params.branch_id?.trim()];
  return (!branch || t.branch_id === branch) && (!from || d >= from) && (!to || d <= to);
};

async function findJournal(ctx: FinanceContext, params: Record<string, string>): Promise<Voucher | undefined> {
  let voucherId = id(params.voucher_id);
  if (!voucherId) {
    const party = await partyOf(ctx);
    if (!party && !id(ctx.job_id)) return undefined;
    const vouchers = (await voucherService.list({ party_id: party, job_id: id(ctx.job_id) })).vouchers.filter(asked(params, (v: Voucher) => v.voucher_date));
    const own = id(ctx.invoice_id) ? vouchers.filter((v) => v.invoice_id === ctx.invoice_id) : vouchers;
    voucherId = (newest(own.filter((v) => v.voucher_type === 'JOURNAL'), (v) => v.voucher_date) ?? newest(own, (v) => v.voucher_date))?.id;
  }
  return voucherId ? voucherService.getById(voucherId) : undefined;
}

async function findPayment(direction: 'RECEIPT' | 'PAYMENT', ctx: FinanceContext, params: Record<string, string>): Promise<GlPayment | undefined> {
  if (id(params.payment_id)) return glPaymentService.getById(id(params.payment_id)!);
  const party = await partyOf(ctx);
  if (!party) return undefined;
  const payments = (await glPaymentService.list({ direction, party_id: party })).payments.filter(asked(params, (p: GlPayment) => p.payment_date));
  if (!id(ctx.invoice_id)) { const p = newest(payments, (q) => q.payment_date); return p && glPaymentService.getById(p.id); }
  // Only a voucher that settles the open invoice belongs to it.
  const recent = payments.filter((p) => !p.deleted_at && p.status !== 'CANCELLED').sort((a, b) => isoDay(b.payment_date).localeCompare(isoDay(a.payment_date))).slice(0, 20);
  return (await eachLimited(recent, (p) => glPaymentService.getById(p.id))).find((p) => p.allocations?.some((a) => a.invoice_id === ctx.invoice_id));
}

const trialBalance = async (p: { from?: string; to: string }, chart: ChartOfAccount[]): Promise<LedgerAccount[]> => ledgerAccounts((await chartOfAccountService.getTrialBalance({ from_date: p.from, to_date: p.to, hide_zero: true })).lines, chart);
const chartCurrency = (chart: ChartOfAccount[]): string => {
  const count = new Map<string, number>();
  for (const a of chart) if (a.currency_code) count.set(a.currency_code, (count.get(a.currency_code) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
};

/** Every page of the "job not invoiced" service, completed from the job records where the service leaves a column out. */
export async function loadJobNotInvoiced(params: Record<string, string> = {}): Promise<AccountsFinanceData> {
  const from = isoDay(params.from_date) || undefined;
  const to = isoDay(params.to_date) || local(new Date());
  const items: Record<string, unknown>[] = [];
  for (let page = 1, pages = 1; page <= pages; page += 1) {
    const res = await operationsService.listJobNotInvoicedDo({ page, limit: 100, from_date: from, to_date: to, branch_id: id(params.branch_id), date_basis: 'job_date' });
    items.push(...res.items);
    pages = res.items.length ? (res.meta?.totalPages ?? 1) : 0;
  }
  const lacking = items.filter((r) => !(r.client_name && r.department_name && r.origin_port_code && r.dest_port_code));
  const ids = [...new Set(lacking.map((r) => String(r.job_id ?? r.id ?? '')).filter((q) => id(q)))];
  const jobs = new Map<string, JobFacts>();
  await eachLimited(ids, async (jobId) => {
    try {
      const j = await jobService.getById(jobId);
      jobs.set(jobId, { client: j.client_name || j.billing_party_name, date: j.job_date, shipment: j.shipment_number, department: j.department_name || JOB_TYPE_LABELS[j.job_type], pol: j.origin_port_code, pod: j.dest_port_code });
    } catch { /* the service's own columns are printed without the job's */ }
  });
  return buildJobNotInvoiced(items, jobs, `${from ? `${printDay(from)} To` : 'Up to'} ${printDay(to)}`);
}

/** The accounting service has no branch filter for these reports: figures of all branches are not printed as those of one. */
const refuseBranch = (params: Record<string, string>) => {
  if (params.branch_id?.trim()) throw new Error('This report cannot be limited to one branch: the accounting service returns figures for all branches together. Clear the Branch field and generate it again.');
};

/**
 * One statement as ledger lines. A payables opening balance is the amount owed, whatever its sign
 * (normalizeStatementReport reads it the same way), so it stands on the credit side.
 */
async function statementOf(ar: boolean, party: string, asOf: string, fallback?: { name?: string; currency?: string }) {
  const st = await (ar ? arApAgingService.getArStatement(party, { as_of: asOf }) : arApAgingService.getApStatement(party, { as_of: asOf }));
  const name = st.party_name || fallback?.name || '';
  const currency = st.currency_code || fallback?.currency || '';
  // An opening balance that the service also lists as a line is not counted twice.
  const listed = st.lines.some((l) => /opening/i.test(`${l.type ?? ''} ${l.description ?? ''}`));
  const opening = listed ? 0 : (st.opening_balance ?? 0);
  return { name, currency, entries: statementEntries(st.lines, name, currency), opening: ar ? opening : -Math.abs(opening) };
}

/** Unpaid invoices are known as they stand today. For an earlier day they are used only when they add up to the statement of that day. */
async function openItemsAsOf(side: 'arOpen' | 'apOpen', party: string, to: string, today: string) {
  const ar = side === 'arOpen';
  const open = await (ar ? arApAgingService.getArOpenItems({ party_id: party }) : arApAgingService.getApOpenItems({ party_id: party }));
  const items = open.items.filter((i) => !i.invoiceDate || isoDay(i.invoiceDate) <= to);
  if (to >= today) return { items, currency: open.currencyCode ?? '' };
  const st = await statementOf(ar, party, to);
  const closing = statementClosing(st.entries, { from: '0001-01-01', to }, st.opening, st.currency);
  const total = items.reduce((n, i) => n + (i.balanceDue ?? 0), 0);
  if (closing == null || Math.abs(Math.abs(closing) - Math.abs(total)) > 0.011) {
    throw new Error(`The unpaid invoices of ${printDay(to)} cannot be shown: payments were recorded since then and the accounting service only gives today's balances. Leave To Date empty to print the balances of today, or use the Statement of Accounts for that date.`);
  }
  return { items, currency: open.currencyCode ?? '' };
}

/** Bank and cash accounts with their movements in the period. */
async function loadBankCash(p: Period): Promise<AccountsFinanceData> {
  const { accounts } = await chartOfAccountService.list({ is_postable: true });
  const books = accounts.filter((a) => (a.is_bank_account || a.is_cash_account) && !a.is_header).sort((a, b) => a.account_name.localeCompare(b.account_name));
  return buildBankCashSummary(await eachLimited(books, async (a) => {
    const { lines } = await chartOfAccountService.getLedger(a.id, { from_date: p.from, to_date: p.to });
    const text = (v: unknown) => (typeof v === 'string' ? v : '');
    return {
      name: a.account_name, currency: a.currency_code ?? '',
      // Balances carried forward are not movements of the period.
      entries: lines.filter((l) => !/^opening/i.test(l.description ?? '')).map((l) => ({ date: isoDay(l.voucher_date), voucher: l.voucher_number ?? '', narration: '', party: '', job: '', ref: '', branch: text(l.branch_name), currency: text(l.currency_code), debit: l.debit ?? 0, credit: l.credit ?? 0 })),
    };
  }), p);
}

export async function loadAccountsFinance({ kind, rowsFrom = 'party', paren, local: hasLocal, asApproved }: Kind, ctx: FinanceContext, params: Record<string, string> = {}): Promise<AccountsFinanceData | undefined> {
  const today = local(new Date());
  const to = isoDay(params.to_date) || isoDay(params.as_of) || today;
  if (kind === 'jobNotInvoiced') return loadJobNotInvoiced(params);
  const p: Period = { from: isoDay(params.from_date) || `${to.slice(0, 4)}-01-01`, to };
  if (asApproved && kind === 'arOpen') {
    const party = await partyOf(ctx);
    if (!party) return undefined;
    const open = await arApAgingService.getArOpenItems({ party_id: party });
    return buildOpenItems(open.items, to, open.currencyCode ?? '', paren);
  }
  if (p.from > p.to) throw new Error(`From Date (${printDay(p.from)}) is after To Date (${printDay(p.to)}).`);
  if (!['journal', 'payment', 'receipt'].includes(kind)) refuseBranch(params);
  if (kind === 'bankCashSummary') return loadBankCash(p);

  if (kind === 'arAging' || kind === 'apAging') {
    const ar = kind === 'arAging';
    const party = id(ctx.party_id);
    const report = await (ar ? arApAgingService.getArAging({ as_of: to, party_id: party }) : arApAgingService.getApAging({ as_of: to, party_id: party }));
    const late = report.lines.filter((l) => l.days_over_90 && id(l.party_id));
    const items = new Map<string, OpenItemLine[]>();
    await eachLimited(late, async (l) => {
      try { items.set(l.party_id!, (await (ar ? arApAgingService.getArOpenItems({ party_id: l.party_id! }) : arApAgingService.getApOpenItems({ party_id: l.party_id! }))).items); } catch { /* the undivided figure is printed instead */ }
    });
    return buildAgingSummary(report.lines, items, to, ar ? 'ACCOUNTS RECEIVABLE' : 'ACCOUNTS PAYABLE');
  }

  if (kind === 'arOpen' || kind === 'apOpen') {
    const party = await partyOf(ctx);
    if (!party) return undefined;
    const open = await openItemsAsOf(kind, party, to, today);
    return buildOpenItems(open.items, to, open.currency, paren, true);
  }

  if (kind === 'statement' || kind.startsWith('gl')) {
    const party = await partyOf(ctx);
    if (party) {
      const master = await partyService.getById(party);
      const ar = !isApPartyType(master.party_type);
      const { name, currency, entries, opening } = await statementOf(ar, party, p.to, { name: master.name, currency: master.currency_code });
      return kind === 'statement' ? buildStatement(entries, p, opening, name, currency) : buildLedger(kind as 'glReport', entries, p, opening, `ACCOUNTS ${ar ? 'RECEIVABLE' : 'PAYABLE'} - ${name}`, currency);
    }
    if (kind === 'statement') return undefined;
    const { accounts } = await chartOfAccountService.list({ is_postable: true });
    const account = accounts.find((a) => a.id === params.account_id) ?? accounts.find((a) => a.account_sub_type === 'TRADE_RECEIVABLE' && !a.is_header);
    if (!account) return undefined;
    // Read from the beginning so the opening balance is the real one.
    const { lines } = await chartOfAccountService.getLedger(account.id, { to_date: p.to });
    const currency = account.currency_code ?? '';
    const entries: LedgerEntry[] = lines.map((l) => ({ date: isoDay(l.voucher_date), voucher: l.voucher_number ?? '', narration: l.description ?? '', party: typeof l.party_name === 'string' ? l.party_name : '', job: typeof l.job_number === 'string' ? l.job_number : '', ref: typeof l.reference_number === 'string' ? l.reference_number : '', currency: typeof l.currency_code === 'string' ? l.currency_code : currency, debit: l.debit ?? 0, credit: l.credit ?? 0 }));
    const opening = (account.opening_balance ?? 0) * (account.opening_balance_type === 'CREDIT' ? -1 : 1);
    const listed = lines.some((l) => /opening/i.test(l.description ?? ''));
    return buildLedger(kind as 'glReport', entries, p, listed ? 0 : opening, `${account.account_code} - ${account.account_name}`, currency);
  }

  if (kind === 'journal') {
    const voucher = await findJournal(ctx, params);
    if (!voucher) return undefined;
    const named = voucher.lines?.every((l) => l.account_name);
    const chart = named ? [] : (await chartOfAccountService.list()).accounts;
    return buildJournal(voucher, new Map(chart.map((a) => [a.id, a])));
  }

  if (kind === 'payment' || kind === 'receipt') {
    const payment = await findPayment(kind === 'payment' ? 'PAYMENT' : 'RECEIPT', ctx, params);
    if (!payment) return undefined;
    const ids = [...new Set((payment.allocations ?? []).map((a) => a.invoice_id).filter((q) => id(q)))];
    const found = await eachLimited(ids, async (invoiceId) => {
      try {
        const inv = await invoiceService.getById(invoiceId);
        return [invoiceId, { date: inv.invoice_date ?? undefined, job: inv.job_number ?? undefined, description: inv.job_number ? `JOB NO. ${inv.job_number}` : undefined }] as const;
      } catch { return [invoiceId, {}] as const; }
    });
    const base = hasLocal ? chartCurrency((await chartOfAccountService.list()).accounts) : '';
    return buildPayment(payment, rowsFrom, today, new Map(found), base);
  }

  const { accounts: chart } = await chartOfAccountService.list();
  if (kind.startsWith('trialBalance')) {
    const [year, month] = await Promise.all([trialBalance(p, chart), kind === 'trialBalanceMonth' ? trialBalance({ from: `${p.to.slice(0, 7)}-01`, to: p.to }, chart) : Promise.resolve([])]);
    // The service may leave the opening balances out: they are then read from two cumulative trial balances.
    const lacking = year.some((a) => a.opening == null);
    const [before, until] = lacking ? await Promise.all([trialBalance({ to: dayBefore(p.from) }, chart), trialBalance({ to: p.to }, chart)]) : [[], []];
    return buildTrialBalance(kind as 'trialBalance', lacking ? withOpenings(year, before, until) : year, month, p);
  }
  if (kind.startsWith('profitLoss')) {
    const previous: Period = { from: yearBefore(p.from), to: yearBefore(p.to) };
    const months = monthsFrom(p.from);
    if (kind === 'profitLossMonths' && p.to.slice(0, 7) > months[11]!) throw new Error('This report prints twelve months. Choose a From Date and a To Date that are at most twelve months apart.');
    const monthly = kind !== 'profitLossMonths' ? [] : await eachLimited(months, async (mm) => {
      const from = `${mm}-01` < p.from ? p.from : `${mm}-01`;
      const last = `${mm}-${String(new Date(Number(mm.slice(0, 4)), Number(mm.slice(5)), 0).getDate()).padStart(2, '0')}`;
      const until = last > p.to ? p.to : last;
      return from > until ? [] : trialBalance({ from, to: until }, chart);
    }, 4);
    const [now, before] = await Promise.all([trialBalance(p, chart), kind === 'profitLoss' ? trialBalance(previous, chart) : Promise.resolve([])]);
    return buildProfitLoss(kind as 'profitLoss', now, before, monthly, p, previous, chartCurrency(chart));
  }
  return undefined;
}
