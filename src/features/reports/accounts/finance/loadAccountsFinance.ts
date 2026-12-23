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
import { partyService } from '@/features/parties/services/party.service';
import { voucherService } from '@/features/vouchers/services/voucher.service';
import type { Voucher } from '@/features/vouchers/types/voucher.types';
import { isUuid } from '@/lib/isUuid';
import kinds from '../accountsFinanceKinds.json';
import {
  buildAgingSummary, buildJobNotInvoiced, buildJournal, buildLedger, buildOpenItems, buildPayment, buildProfitLoss, buildStatement, buildTrialBalance, isoDay, ledgerAccounts, statementEntries,
  printDay, type AccountsFinanceData, type JobFacts, type LedgerAccount, type LedgerEntry, type Period,
} from './buildAccountsFinance';

export type FinanceContext = { party_id?: string; invoice_id?: string; job_id?: string };
type Kind = { kind: string; rowsFrom?: 'party' | 'allocations'; paren?: boolean };

export const financeKindFor = (face?: string): Kind | undefined => (face ? (kinds as Record<string, Kind>)[face] : undefined);

/** Invoice faces that also list the customer's unpaid invoices: 'all' includes the invoice being printed. */
const OUTSTANDING: Record<string, 'all' | 'others'> = {
  SIMPLE_INVOICE_INDIA_WITH_OS_RPM_REF_767: 'others', SIMPLE_INVOICE_WITH_OS_RPM_REF_76: 'others', SIMPLE_INVOICEVAT_RPM_REF_673: 'all',
};
export const outstandingFor = (face?: string) => (face ? OUTSTANDING[face] : undefined);

const id = (v?: string) => (v && isUuid(v.trim()) ? v.trim() : undefined);
const local = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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

async function findJournal(ctx: FinanceContext, params: Record<string, string>): Promise<Voucher | undefined> {
  let voucherId = id(params.voucher_id);
  if (!voucherId) {
    const party = await partyOf(ctx);
    if (!party && !id(ctx.job_id)) return undefined;
    const { vouchers } = await voucherService.list({ party_id: party, job_id: id(ctx.job_id) });
    const own = id(ctx.invoice_id) ? vouchers.filter((v) => v.invoice_id === ctx.invoice_id) : vouchers;
    voucherId = (newest(own.filter((v) => v.voucher_type === 'JOURNAL'), (v) => v.voucher_date) ?? newest(own, (v) => v.voucher_date))?.id;
  }
  return voucherId ? voucherService.getById(voucherId) : undefined;
}

async function findPayment(direction: 'RECEIPT' | 'PAYMENT', ctx: FinanceContext, params: Record<string, string>): Promise<GlPayment | undefined> {
  if (id(params.payment_id)) return glPaymentService.getById(id(params.payment_id)!);
  const party = await partyOf(ctx);
  if (!party) return undefined;
  const { payments } = await glPaymentService.list({ direction, party_id: party });
  if (!id(ctx.invoice_id)) { const p = newest(payments, (q) => q.payment_date); return p && glPaymentService.getById(p.id); }
  // Only a voucher that settles the open invoice belongs to it.
  const recent = payments.filter((p) => !p.deleted_at && p.status !== 'CANCELLED').sort((a, b) => isoDay(b.payment_date).localeCompare(isoDay(a.payment_date))).slice(0, 20);
  return (await eachLimited(recent, (p) => glPaymentService.getById(p.id))).find((p) => p.allocations?.some((a) => a.invoice_id === ctx.invoice_id));
}

const trialBalance = async (p: Period, chart: ChartOfAccount[]): Promise<LedgerAccount[]> => ledgerAccounts((await chartOfAccountService.getTrialBalance({ from_date: p.from, to_date: p.to, hide_zero: true })).lines, chart);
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

export async function loadAccountsFinance({ kind, rowsFrom = 'party', paren }: Kind, ctx: FinanceContext, params: Record<string, string> = {}): Promise<AccountsFinanceData | undefined> {
  const today = local(new Date());
  const to = isoDay(params.to_date) || isoDay(params.as_of) || today;
  if (kind === 'jobNotInvoiced') return loadJobNotInvoiced(params);
  const p: Period = { from: isoDay(params.from_date) || `${to.slice(0, 4)}-01-01`, to };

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
    const open = await (kind === 'arOpen' ? arApAgingService.getArOpenItems({ party_id: party }) : arApAgingService.getApOpenItems({ party_id: party }));
    return buildOpenItems(open.items, to, open.currencyCode ?? '', paren);
  }

  if (kind === 'statement' || kind.startsWith('gl')) {
    const party = await partyOf(ctx);
    if (party) {
      const [st, master] = await Promise.all([arApAgingService.getArStatement(party, { as_of: p.to }), partyService.getById(party)]);
      const name = st.party_name || master.name || '';
      const currency = st.currency_code || master.currency_code || '';
      const entries = statementEntries(st.lines, name, currency);
      // An opening balance that the service also lists as a line is not counted twice.
      const listed = st.lines.some((l) => /opening/i.test(`${l.type ?? ''} ${l.description ?? ''}`));
      const opening = listed ? 0 : (st.opening_balance ?? 0);
      return kind === 'statement' ? buildStatement(entries, p, opening, name, currency) : buildLedger(kind as 'glReport', entries, p, opening, `ACCOUNTS RECEIVABLE - ${name}`, currency);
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
    return buildPayment(payment, rowsFrom, today, new Map(found));
  }

  const { accounts: chart } = await chartOfAccountService.list();
  if (kind.startsWith('trialBalance')) {
    const [year, month] = await Promise.all([trialBalance(p, chart), kind === 'trialBalanceMonth' ? trialBalance({ from: `${p.to.slice(0, 7)}-01`, to: p.to }, chart) : Promise.resolve([])]);
    return buildTrialBalance(kind as 'trialBalance', year, month, p);
  }
  if (kind.startsWith('profitLoss')) {
    const previous: Period = { from: yearBefore(p.from), to: yearBefore(p.to) };
    const y = p.from.slice(0, 4);
    const monthly = kind !== 'profitLossMonths' ? [] : await eachLimited(Array.from({ length: 12 }, (_, i) => i + 1), async (m) => {
      const mm = `${y}-${String(m).padStart(2, '0')}`;
      const from = `${mm}-01` < p.from ? p.from : `${mm}-01`;
      const last = `${mm}-${String(new Date(Number(y), m, 0).getDate()).padStart(2, '0')}`;
      const until = last > p.to ? p.to : last;
      return from > until ? [] : trialBalance({ from, to: until }, chart);
    }, 4);
    const [now, before] = await Promise.all([trialBalance(p, chart), kind === 'profitLoss' ? trialBalance(previous, chart) : Promise.resolve([])]);
    return buildProfitLoss(kind as 'profitLoss', now, before, monthly, p, previous, chartCurrency(chart));
  }
  return undefined;
}
