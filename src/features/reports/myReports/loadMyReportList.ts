/** Reads the live records of a MY REPORTS list through the existing list endpoints. */
import { fetchAllMasterRecords, branchLabel, carrierLabel, departmentLabel, vesselLabel } from '@/features/customers/utils/customerMasterLookup';
import { GL_PAYMENT_API } from '@/features/glPayments/api/glPayment.api';
import { INVOICE_API } from '@/features/invoices/api/invoice.api';
import { JOB_API } from '@/features/jobs/api/job.api';
import { MASTER_PATHS } from '@/features/masters/api/masterPaths';
import { masterService } from '@/features/masters/services/master.service';
import { OPERATIONS_API } from '@/features/operations/api/operations.api';
import { organizationService } from '@/features/organization/services/organization.service';
import { partyService } from '@/features/parties/services/party.service';
import { PAYMENT_REQUEST_API } from '@/features/paymentRequests/api/paymentRequest.api';
import { PURCHASE_INVOICE_API } from '@/features/purchaseInvoices/api/purchaseInvoice.api';
import { QUOTATION_API } from '@/features/quotations/api/quotation.api';
import { SHIPMENT_API } from '@/features/shipments/api/shipment.api';
import { userService } from '@/features/users/services/user.service';
import { canListTenantUsers } from '@/features/users/utils/canListTenantUsers';
import { axiosInstance } from '@/lib/axios';
import { isUuid } from '@/lib/isUuid';
import { withGatewayRetry } from '@/lib/wakeApi';
import { useAuthStore } from '@/store/authStore';
import { containersOf, day, fact, pick, printDate, type FactKey, type Raw, type Rec, type Value, type World } from './myReportFacts';
import { myReportListFor, type MyReportListData } from './myReportLayout';
import type { MyReportForm } from './myReportForms';
import { PLAIN_LISTS, ruleFor, type Extra, type Rule } from './myReportRules';

const PAGE = 100;
/** More pages, or more records to read one by one, than a person waits for. */
const MAX_PAGES = 100;
const MAX_READ = 400;
const LOST_AFTER_DAYS = 90;

export const rec = (v: unknown): Raw | undefined => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : undefined);
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
const id = (v: Value) => (typeof v === 'string' && isUuid(v) ? v : undefined);

export async function eachLimited<T>(items: T[], job: (item: T) => Promise<void>, limit = 5): Promise<void> {
  for (let i = 0; i < items.length; i += limit) await Promise.all(items.slice(i, i + limit).map(job));
}
export async function get(url: string, params?: Record<string, string | number>): Promise<unknown> {
  try {
    return (await withGatewayRetry(() => axiosInstance.get(url, { params }))).data;
  } catch (e) {
    const m = rec((e as { response?: { data?: unknown } }).response?.data)?.message;
    throw new Error(Array.isArray(m) ? m.join('; ') : typeof m === 'string' && m ? m : e instanceof Error ? e.message : 'Request failed', { cause: e });
  }
}
/** The rows of a list answer, whatever the envelope. */
export function rowsOf(body: unknown, ...names: string[]): Raw[] {
  let v = body;
  for (let i = 0; i < 4 && !Array.isArray(v); i += 1) {
    const o = rec(v);
    if (!o) return [];
    v = [...names, 'items', 'results', 'rows', 'data'].map((n) => o[n]).find((q) => q && typeof q === 'object');
  }
  return Array.isArray(v) ? (v.filter(rec) as Raw[]) : [];
}
export async function all(url: string, params: Record<string, string | undefined> = {}, ...names: string[]): Promise<Raw[]> {
  const asked = Object.fromEntries(Object.entries(params).filter(([, v]) => v)) as Record<string, string>;
  const out: Raw[] = [];
  const seen = new Set<unknown>();
  for (let page = 1; ; page += 1) {
    if (page > MAX_PAGES) throw new Error(`There are more than ${MAX_PAGES * PAGE} records to go through. Set a shorter period or a branch and generate the list again.`);
    const body = await get(url, { ...asked, page, limit: PAGE });
    const rows = rowsOf(body, ...names);
    const fresh = rows.filter((r) => r.id == null || !seen.has(r.id));
    fresh.forEach((r) => seen.add(r.id));
    out.push(...fresh);
    const meta = rec(rec(body)?.meta) ?? rec(rec(rec(body)?.data)?.meta);
    const pages = Number(meta?.totalPages ?? meta?.total_pages) || (Number(meta?.total) ? Math.ceil(Number(meta!.total) / (Number(meta!.limit) || PAGE)) : 0);
    if (!fresh.length || (pages ? page >= pages : rows.length < PAGE)) return out;
  }
}
export const alive = (r: Raw) => !r.deleted_at && r.is_deleted !== true;
export const cancelled = (r: Raw) => /CANCELLED|VOID/i.test(String(r.status ?? ''));

// ---------- names behind the ids ----------
const PORT_KEYS = ['origin_port', 'dest_port', 'por_port', 'pof_port', 'port_of_loading', 'port_of_discharge'];
const PARTY_KEYS = ['customer', 'client', 'billing_party', 'shipper', 'consignee', 'notify_party', 'delivery_agent', 'carrier_agent', 'agent', 'agent_at_origin', 'origin_agent', 'party'];
const sources = (r: Rec): Raw[] => [r.s, r.j, r.doc, ...['sea_fcl_details', 'sea_lcl_details', 'air_details'].map((d) => rec(r.j?.[d]))].filter((q): q is Raw => Boolean(q));
const idsOf = (recs: Rec[], keys: string[], sent: string[]) => {
  const out = new Set<string>();
  for (const r of recs) for (const o of sources(r)) for (const k of keys) { const v = id(pick(o, `${k}_id`)); if (v && !pick(o, ...sent.map((q) => k + q))) out.add(v); }
  return [...out];
};
export const quiet = async <T>(job: Promise<T>, other: T) => { try { return await job; } catch { return other; } };
const master = async (needed: boolean, path: string, label: (r: never) => string) => new Map(needed ? (await quiet(fetchAllMasterRecords(path), [])).map((r) => [String(r.id), label(r as never)]) : []);

export async function worldFor(recs: Rec[], cols: Set<string>, now: string): Promise<World> {
  const ports: World['ports'] = new Map();
  const parties: World['parties'] = new Map();
  const portIds = idsOf(recs, PORT_KEYS, ['.name', '_name']);
  const partyIds = idsOf(recs, PARTY_KEYS, ['_name', '.name', '.company_name']);
  const putPort = (p: Raw) => { const name = String(pick(p, 'name', 'city') ?? ''); const code = String(pick(p, 'un_locode', 'code', 'port_code', 'iata_code') ?? ''); ports.set(String(p.id), { code, name: name || code }); };
  if (portIds.length > 20) (await quiet(fetchAllMasterRecords(MASTER_PATHS.ports), [])).forEach((p) => putPort(p as Raw));
  await eachLimited(portIds.filter((q) => !ports.has(q)), async (q) => { const p = await quiet(masterService.getById(MASTER_PATHS.ports, q), null); if (p) putPort(p as Raw); });
  if (partyIds.length > 20) {
    for (let page = 1, pages = 1; page <= Math.min(pages, 20) && partyIds.some((q) => !parties.has(q)); page += 1) {
      const res = await quiet(partyService.list({ page, limit: PAGE, order: 'asc' }), null);
      if (!res) break;
      res.parties.forEach((p) => p.name && parties.set(p.id, p.name));
      pages = res.meta?.totalPages ?? 1;
    }
  }
  await eachLimited(partyIds.filter((q) => !parties.has(q)), async (q) => { const p = await quiet(partyService.getById(q), null); if (p?.name) parties.set(q, p.name); });
  const users: World['users'] = new Map();
  const wantUsers = (cols.has('salesperson') && idsOf(recs, ['salesperson'], ['_name', '.full_name', '.first_name', '.name']).length) || (cols.has('createdBy') && recs.some((r) => id(pick(r.doc ?? r.s ?? r.j, 'created_by', 'created_by_id'))));
  if (wantUsers && canListTenantUsers()) {
    const tenantId = useAuthStore.getState().user?.tenantId ?? '';
    for (let page = 1, pages = 1; page <= Math.min(pages, 10); page += 1) {
      const res = await quiet(userService.list({ tenantId, page, limit: PAGE, lifecycle: 'all', order: 'asc' }), null);
      if (!res) break;
      res.users.forEach((u) => users.set(u.id, String(pick(u as unknown as Raw, 'full_name') ?? '') || [u.first_name, u.last_name].filter(Boolean).join(' ') || u.email || ''));
      pages = res.meta.totalPages;
    }
  }
  const has = (k: string, sent: string[]) => idsOf(recs, [k], sent).length > 0;
  const money = recs.length > 0 && ['sale', 'cost', 'local', 'drLocal', 'crLocal'].some((k) => cols.has(k));
  const [base, branches, departments, lines, airlines, vessels, types] = await Promise.all([
    money ? quiet(organizationService.getProfile().then((o) => o.base_currency), '') : '',
    master(cols.has('branch') && has('branch', ['_name', '.name']), MASTER_PATHS.branches, branchLabel),
    master(cols.has('department') && has('department', ['_name', '.name']), MASTER_PATHS.departments, departmentLabel),
    master(cols.has('carrier') && (has('shipping_line', ['_name', '.name']) || has('carrier', ['_name', '.name'])), MASTER_PATHS['shipping-lines'], carrierLabel),
    master(cols.has('carrier') && has('airline', ['_name', '.name']), MASTER_PATHS.airlines, carrierLabel),
    master(['vessel', 'vesselVoyage', 'vesselFlight'].some((k) => cols.has(k)) && has('vessel', ['_name', '.name']), MASTER_PATHS.vessels, vesselLabel),
    cols.has('teus') ? quiet(fetchAllMasterRecords(MASTER_PATHS['container-types']), []) : [],
  ]);
  const teu = new Map<string, number>();
  for (const t of types) { const n = Number(pick(t as Raw, 'teu', 'teus') ?? NaN); if (Number.isFinite(n)) teu.set(String(t.id), n); }
  return { ports, parties, users, branches, departments, carriers: new Map([...lines, ...airlines]), vessels, teu, today: now, base };
}

// ---------- records ----------
type Asked = { from: string; to: string; branch?: string };
const NO_DELIVERY: Raw = { do_status: null, do_number: null, do_date: null, cargo_delivered_date: null };

async function jobsOf(q: Asked, status?: string) {
  return (await all(JOB_API.list, { branch_id: q.branch, status, order: 'desc' }, 'jobs')).filter(alive);
}
async function poolOf(rule: Rule, q: Asked): Promise<Rec[]> {
  const dates = { from_date: q.from, to_date: q.to };
  if (rule.from === 'job') return (await jobsOf(q, rule.status)).map((j) => ({ j }));
  if (rule.from === 'container') return (await jobsOf(q)).filter((j) => !cancelled(j)).map((j) => ({ j }));
  if (rule.from === 'receipt') return rowsOf(await get(GL_PAYMENT_API.list, Object.fromEntries(Object.entries({ direction: 'RECEIPT', ...dates }).filter(([, v]) => v))), 'payments').filter((d) => alive(d) && !cancelled(d)).map((doc) => ({ doc }));
  if (rule.from === 'invoice') return (await all(INVOICE_API.list, dates, 'invoices')).filter(alive).map((doc) => ({ doc }));
  if (rule.from === 'quotation') return (await all(QUOTATION_API.list, { ...dates, branch_id: q.branch, order: 'desc' }, 'quotations')).filter(alive).map((doc) => ({ doc }));
  if (rule.from === 'request') {
    const docs = (await all(PAYMENT_REQUEST_API.list, { branch_id: q.branch }, 'payment_requests', 'paymentRequests')).filter(alive);
    const jobs = docs.some((d) => d.job_id && !pick(d, 'job_number', 'job.job_number')) ? new Map((await jobsOf(q)).map((j) => [String(j.id), j])) : new Map<string, Raw>();
    return docs.map((doc) => ({ doc, j: jobs.get(String(doc.job_id)) }));
  }
  const jobs = await jobsOf(q);
  const byId = new Map(jobs.map((j) => [String(j.id), j]));
  if (rule.from === 'summary') return (await all(OPERATIONS_API.jobListSummary, { ...dates, branch_id: q.branch, date_basis: 'job_date' }, 'jobs')).map((doc) => ({ doc, j: { ...doc, ...byId.get(String(doc.job_id ?? doc.id)) } }));
  const shipments = (await all(SHIPMENT_API.list, {}, 'shipments')).filter((s) => alive(s) && !cancelled(s));
  const byShipment = new Map(jobs.filter((j) => j.shipment_id).map((j) => [String(j.shipment_id), j]));
  return shipments.map((s) => ({ s, j: byId.get(String(pick(s, 'job_id', 'job.id') ?? '')) ?? byShipment.get(String(s.id)) ?? rec(s.job) }));
}

/** Records that come as one list for all jobs. */
async function readLists(recs: Rec[], extras: Extra[], q: Asked): Promise<void> {
  if (extras.includes('delivery')) {
    const rows = await all(OPERATIONS_API.importCargoDelivery, { branch_id: q.branch }, 'jobs');
    const map = new Map(rows.map((d) => [String(d.job_id ?? pick(d, 'job.id') ?? d.id), d]));
    recs.forEach((r) => { if (r.j) r.delivery = map.get(String(r.j.id)) ?? NO_DELIVERY; else r.delivery = NO_DELIVERY; });
  }
  for (const [extra, key, url, name] of [['invoices', 'invoices', INVOICE_API.list, 'invoices'], ['purchases', 'purchases', PURCHASE_INVOICE_API.list, 'purchase_invoices']] as const) {
    if (!extras.includes(extra)) continue;
    const rows = (await all(url, {}, name, 'invoices')).filter((d) => alive(d) && !cancelled(d));
    if (rows.length && rows.every((d) => pick(d, 'job_id', 'job.id') === undefined)) continue;
    const map = new Map<string, string[]>();
    rows.forEach((d) => { const j = String(pick(d, 'job_id', 'job.id') ?? ''); if (j) map.set(j, [...(map.get(j) ?? []), String(pick(d, 'invoice_number') ?? '')]); });
    recs.forEach((r) => { if (r.j) r[key] = map.get(String(r.j.id)) ?? []; });
  }
}
/** Records that have to be asked for job by job or shipment by shipment. */
export async function readEach(recs: Rec[], extras: Extra[], strict: boolean): Promise<void> {
  const list = extras.filter((e) => ['charges', 'milestones', 'documents', 'containers'].includes(e));
  if (!list.length || !recs.length) return;
  const own = (r: Rec, e: Extra): Raw[] | undefined => {
    if (e === 'containers') return containersOf(r);
    const v = e === 'charges' ? r.s?.charges : r.j?.[e];
    return Array.isArray(v) ? (v.filter(rec) as Raw[]) : undefined;
  };
  const jobs: Array<{ r: Rec; e: Extra; url: string }> = [];
  for (const r of recs) for (const e of list) {
    const sent = own(r, e);
    if (sent) { if (e !== 'containers') r[e as 'charges'] = sent; continue; }
    const url = e === 'charges' ? (r.s ? SHIPMENT_API.charges(String(r.s.id)) : '') : r.j?.id ? JOB_API[e as 'milestones' | 'documents' | 'containers'](String(r.j.id)) : '';
    if (url) jobs.push({ r, e, url });
  }
  if (jobs.length > MAX_READ * list.length) throw new Error(`${recs.length} records have to be checked one by one for this list. Set a shorter period or a branch and generate it again.`);
  const cache = new Map<string, Promise<unknown>>();
  await eachLimited(jobs, async ({ r, e, url }) => {
    if (!cache.has(url)) cache.set(url, get(url));
    try {
      const body = await cache.get(url)!;
      const rows = e === 'charges' ? [...rowsOf(body, 'charges'), ...(['sale', 'cost'] as const).flatMap((k) => { const v = rec(rec(body)?.data)?.[k] ?? rec(body)?.[k]; return Array.isArray(v) ? (v.filter(rec) as Raw[]).map((c): Raw => ({ is_cost: k === 'cost', ...c })) : []; })] : rowsOf(body, e);
      if (e === 'containers') r.j = { ...r.j, containers: rows };
      else r[e as 'charges'] = rows;
    } catch (err) { if (strict) throw err; }
  });
}

/** One line per container of the job. */
const perContainer = (recs: Rec[]): Rec[] => recs.flatMap((r) => {
  const boxes = (containersOf(r) ?? []).filter((b) => pick(b, 'container_number'));
  const actual = boxes.filter((b) => String(b.container_kind ?? 'ACTUAL').toUpperCase() !== 'PLANNED');
  return (actual.length ? actual : boxes).map((box) => ({ ...r, box }));
});

/** The last shipment of every client that sent nothing since the given day. */
function lostClients(recs: Rec[], q: Asked, f: (k: FactKey, r: Rec) => Value): Rec[] {
  const end = q.to || today();
  const since = q.from || new Date(Date.parse(`${end}T00:00:00Z`) - LOST_AFTER_DAYS * 86_400_000).toISOString().slice(0, 10);
  const last = new Map<string, { r: Rec; d: string }>();
  for (const r of recs) {
    const who = String(pick(r.s, 'customer_id', 'party_id', 'customer.id') ?? f('client', r) ?? '');
    const d = f('shipmentDate', r);
    if (!who || typeof d !== 'string' || d > end) continue;
    if (!last.has(who) || last.get(who)!.d < d) last.set(who, { r, d });
  }
  return [...last.values()].filter(({ d }) => d < since).map(({ r, d }) => ({ ...r, days: daysBetween(d, end) }));
}

/** Facts that are only known after the job was read further. */
const READ_LATER = new Set<FactKey>(['canDate', 'manifestSent', 'unpackDate', 'loadedDate']);

export async function loadMyReportList(code: string, params: Record<string, string> = {}): Promise<MyReportListData | undefined> {
  const list = myReportListFor(code);
  const rule = ruleFor(code);
  return list && rule ? readList(rule, list.cols.map((c) => c.k), params) : undefined;
}

/** The two families of lists without a reference: job, customer, status and dates. */
export async function loadMyReportPlainList(code: string, params: Record<string, string> = {}, preparedBy = ''): Promise<MyReportForm[]> {
  const pending = /^PENDING_SHIPMENTS/i.test(code.trim());
  const { rows } = await readList(pending ? PLAIN_LISTS.pending : PLAIN_LISTS.jobs, ['jobNo', 'shipmentNo', 'client', 'jobStatus', 'etd', 'eta', 'branch'], params);
  const branch = id(params.branch_id?.trim());
  const shown = (v: string | number | undefined) => { const s = String(v ?? ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? printDate(s, true) : s; };
  return [{
    text: { asOf: printDate(String(day(params.to_date) ?? '') || today(), true), branch: branch ? (await quiet(masterService.getById(MASTER_PATHS.branches, branch).then((b) => branchLabel(b as never)), '')) || shown(rows[0]?.[6]) : 'ALL', preparedBy },
    blocks: {}, tables: { charges: rows.map((r, i) => ({ no: String(i + 1), job: shown(r[0]) || shown(r[1]), client: shown(r[2]), status: shown(r[3]), etd: shown(r[4]), eta: shown(r[5]) })) },
  }];
}

async function readList(rule: Rule, keys: FactKey[], params: Record<string, string>): Promise<MyReportListData> {
  const now = today();
  const q: Asked = { from: String(day(params.from_date) ?? ''), to: String(day(params.to_date) ?? ''), branch: id(params.branch_id?.trim()) };
  if (params.branch_id?.trim() && !q.branch) throw new Error('Branch must be chosen from the list of branches.');
  if (q.from && q.to && q.from > q.to) throw new Error(`From Date (${printDate(q.from)}) is after To Date (${printDate(q.to)}).`);
  const cols = new Set<string>(keys);
  const extras = rule.read ?? [];

  let recs = await poolOf(rule, q);
  if (q.branch) {
    const branchOf = (r: Rec) => pick(r.s, 'branch_id', 'branch.id') ?? pick(r.j, 'branch_id', 'branch.id') ?? pick(r.doc, 'branch_id', 'branch.id');
    // These services were asked for the branch; they may not repeat it on each row.
    const limited = ['job', 'container', 'quotation', 'request', 'summary'].includes(rule.from);
    if (!limited && recs.length && recs.every((r) => branchOf(r) === undefined)) throw new Error('This list cannot be limited to one branch: the service does not say which branch a record belongs to. Clear the Branch field and generate it again.');
    recs = recs.filter((r) => branchOf(r) === q.branch || (limited && branchOf(r) === undefined));
  }
  await readLists(recs, extras, q);
  let world = await worldFor([], cols, now);
  const f = (k: FactKey, r: Rec) => fact(k, r, world);

  // A field that no record of the list carries may still be on the record itself.
  for (const [k, label] of (rule.needs ?? []).filter(([n]) => !READ_LATER.has(n))) {
    if (!recs.length || recs.some((r) => f(k, r) !== undefined)) continue;
    const url = (r: Rec) => (r.s ? `${SHIPMENT_API.list}/${String(r.s.id)}` : `${JOB_API.list}/${String(r.j?.id)}`);
    const own = async (r: Rec) => { const b = rec(await get(url(r))); const d = rec(b?.data) ?? b; if (r.s) r.s = { ...r.s, ...d }; else r.j = { ...r.j, ...d }; };
    await own(recs[0]!);
    if (f(k, recs[0]!) === undefined) throw new Error(`The service does not return the ${label}, so this list cannot be drawn up.`);
    if (recs.length > MAX_READ) throw new Error(`${recs.length} records have to be checked one by one for this list. Set a shorter period or a branch and generate it again.`);
    await eachLimited(recs.slice(1), own);
  }

  const inPeriod = (r: Rec) => {
    if (rule.from === 'summary' || rule.from === 'lost' || (!q.from && !q.to)) return true;
    const d = f(rule.day, r);
    return typeof d === 'string' && (!q.from || d >= q.from) && (!q.to || d <= q.to);
  };
  const later = READ_LATER.has(rule.day);
  if (!later) recs = recs.filter(inPeriod);
  if (rule.first) recs = recs.filter((r) => rule.first!((k) => f(k, r), r));
  if (rule.from === 'container') await readEach(recs, ['containers'], true);
  await readEach(recs, extras, Boolean(rule.needs) || cols.has('sale') || extras.includes('charges'));
  for (const [k, label] of (rule.needs ?? []).filter(([n]) => READ_LATER.has(n))) {
    if (recs.length && recs.every((r) => f(k, r) === undefined)) throw new Error(`The service does not return the ${label}, so this list cannot be drawn up.`);
  }
  if (rule.from === 'container') recs = perContainer(recs);
  world = await worldFor(recs, cols, now);
  if (rule.from === 'lost') recs = lostClients(recs, q, f);
  if (later) recs = recs.filter(inPeriod);
  if (rule.keep) recs = recs.filter((r) => rule.keep!((k) => f(k, r), r, now));

  const period = q.from && q.to ? `${printDate(q.from)} To ${printDate(q.to)}` : q.from ? `From ${printDate(q.from)}` : `Up to ${printDate(q.to || now)}`;
  return { period, rows: recs.map((r) => keys.map((k) => { const v = f(k, r); return v === undefined || v === null || typeof v === 'boolean' ? '' : v; })) };
}
