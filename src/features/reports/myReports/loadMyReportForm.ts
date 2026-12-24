/** Reads the job or shipment a MY REPORTS form is printed for, and lays its values out for the form. */
import { fetchAllMasterRecords } from '@/features/customers/utils/customerMasterLookup';
import { INVOICE_API } from '@/features/invoices/api/invoice.api';
import { invoiceAmountInWords } from '@/features/invoices/utils/generateInvoicePdf';
import { JOB_API } from '@/features/jobs/api/job.api';
import type { JobCharge } from '@/features/jobs/types/job.types';
import { normalizeJobCharge } from '@/features/jobs/utils/normalizeJob';
import { MASTER_PATHS } from '@/features/masters/api/masterPaths';
import { partyService } from '@/features/parties/services/party.service';
import type { Party } from '@/features/parties/types/party.types';
import { QUOTATION_API } from '@/features/quotations/api/quotation.api';
import { SHIPMENT_API } from '@/features/shipments/api/shipment.api';
import { isUuid } from '@/lib/isUuid';
import type { AccountsRow } from '../accounts/accountsFace.types';
import { alive, all, cancelled, eachLimited, get, quiet, readEach, rec, rowsOf, today, worldFor } from './loadMyReportList';
import { containersOf, day, detail, fact, jobType, pick, printDate, type FactKey, type Raw, type Rec, type Value, type World } from './myReportFacts';
import { formCodeOf, type MyReportForm } from './myReportForms';
import { isMyReportPlain, isMyReportPlainList } from './myReportPlain';

export type FormContext = { job_id?: string | null; shipment_id?: string | null; invoice_id?: string | null; quotation_id?: string | null; party_id?: string | null };
const MAX_SHIPMENTS = 200;
/** Forms about one shipment, forms about a job with all its shipments, and lists of one client's shipments. */
const PER_SHIPMENT = /^(BOOKING_CONFIRMATION|LOADING_CONFIRMATION|PRE_ALERT_TO_CLIENT|PRE_ALERT_REPORT_FORMAT_|DAILY_STATUS)/;
const PER_CLIENT = /^DAILY_STATUS_REPORT_FORMAT_[12]$/;
const WORLD = new Set(['salesperson', 'carrier', 'vesselVoyage', 'department', 'teus', 'local', 'branch']);

const str = (v: Value) => (v == null || typeof v === 'boolean' ? '' : String(v));
const join = (sep: string, ...v: string[]) => v.filter(Boolean).join(sep);
const date = (v: Value) => printDate(str(day(v) ?? ''), true);
/** The references print a date in a narrow column on three lines. */
const stacked = (v: string) => v.replace(/-/g, '-\n');
const figure = (digits: number) => (v: Value | undefined): string => { const n = v == null || v === '' || typeof v === 'boolean' ? NaN : Number(v); return Number.isFinite(n) ? n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : ''; };
const [whole, two, three] = [figure(0), figure(2), figure(3)];
const amount = (v: Value): number | undefined => { const n = v == null || v === '' || typeof v === 'boolean' ? NaN : Number(v); return Number.isFinite(n) ? n : undefined; };
/** A total is printed only when every line that belongs to it has its figure. */
const total = (v: Array<number | undefined>): number | undefined => (v.length && v.every((n) => n !== undefined) ? v.reduce<number>((a, b) => a + b!, 0) : undefined);
/** Pieces, weights and volumes: a shipment without the figure does not hide the total of the others. */
const summed = (v: Array<number | undefined>): number | undefined => { const known = v.filter((n): n is number => n !== undefined); return known.length ? known.reduce((a, b) => a + b, 0) : undefined; };

const ROLES = {
  client: ['customer', 'client', 'billing_party'], shipper: ['shipper'], consignee: ['consignee'], notify: ['notify_party', 'notify_party_1'], agent: ['delivery_agent', 'agent', 'overseas_agent_party'],
  originAgent: ['origin_agent', 'agent_at_origin'], forwarder: ['forwarder', 'carrier_agent'],
} as const;
type Role = keyof typeof ROLES;
type Side = { currency: string; rate?: number; unit?: number; local?: number; party: string; tax?: number };
type Line = { name: string; unit: string; sale?: Side; cost?: Side; by: string; on: string };

async function one(url: string): Promise<Raw> { const b = rec(await get(url)); return rec(b?.data) ?? b ?? {}; }

/** The name, the address as one text, and how to reach the party: the three parts the references print. */
function addressOf(p: Party): string[] {
  const a = p.addresses?.find((q) => q.is_default) ?? p.addresses?.[0];
  const c = p.contacts?.find((q) => q.is_primary) ?? p.contacts?.[0];
  const words = a ? [a.address_line1, a.address_line2, a.city, a.state, a.postal_code, a.country_code] : [p.address, p.city, p.country_code];
  const [phone, email] = [p.phone || c?.phone || c?.mobile, p.email || c?.email].map((v) => v?.trim());
  return [p.name || p.short_name || '', [...new Set(words.map((v) => String(v ?? '').trim()).filter(Boolean))].join(', '), join(' ', phone ? `PHONE: ${phone}` : '', email ? `EMAIL: ${email}` : '')].map((v) => v.trim()).filter(Boolean);
}

/** Everything read for the form, with the few questions the layouts ask. */
class Source {
  world!: World;
  private parties = new Map<string, string[]>();
  private types = new Map<string, string>();
  async read(recs: Rec[], roles: Role[]): Promise<void> {
    this.world = await worldFor(recs, WORLD, today());
    const ids = new Set(recs.flatMap((r) => roles.map((q) => this.idOf(r, q))).filter((q): q is string => Boolean(q) && !this.parties.has(q!)));
    await eachLimited([...ids], async (q) => { const p = await quiet(partyService.getById(q), null); if (p) this.parties.set(q, addressOf(p)); });
    if (!this.types.size && recs.some((r) => this.boxes(r).some((b) => !pick(b, 'container_type_name', 'container_type.name', 'container_type_code')) || pick(r.s, 'container_type_id'))) {
      (await quiet(fetchAllMasterRecords(MASTER_PATHS['container-types']), [])).forEach((t) => this.types.set(String(t.id), str(pick(t as Raw, 'code', 'iso_code', 'name'))));
    }
  }
  private idOf(r: Rec, role: Role): string | undefined {
    for (const o of [r.s, r.j]) for (const k of ROLES[role]) { const v = pick(o, `${k}_id`, `${k}.id`); if (typeof v === 'string' && isUuid(v)) return v; }
    return undefined;
  }
  f(k: FactKey, r: Rec): string { return str(fact(k, r, this.world)); }
  n(k: FactKey, r: Rec): number | undefined { return amount(fact(k, r, this.world)); }
  d(k: FactKey, r: Rec): string { return date(fact(k, r, this.world)); }
  /** Name and address, as the party is registered; the bare name when only that is known. */
  lines(r: Rec, role: Role): string[] {
    const known = this.parties.get(this.idOf(r, role) ?? '');
    if (known?.length) return known;
    const name = str(pick(r.s, ...ROLES[role].flatMap((k) => [`${k}_name`, `${k}.name`])) ?? pick(r.j, ...ROLES[role].flatMap((k) => [`${k}_name`, `${k}.name`])));
    return name ? [name] : [];
  }
  name(r: Rec, role: Role): string { return this.lines(r, role)[0] ?? ''; }
  /** Actual containers; the planned ones while none is entered. With several shipments on the job, only the shipment's own where the job says so. */
  boxes(r: Rec): Raw[] {
    const every = containersOf(r) ?? [];
    const actual = every.filter((b) => str(pick(b, 'container_number')) && !/PLANNED/i.test(str(pick(b, 'container_kind'))));
    const list = actual.length ? actual : every;
    const own = r.s ? list.filter((b) => pick(b, 'shipment_id') === r.s!.id) : [];
    return own.length ? own : list;
  }
  typeOf(b: Raw | undefined, r?: Rec): string { const o = b ?? r?.s; return str(pick(o, 'container_type_name', 'container_type.name', 'container_type_code', 'container_type.code', 'iso_size')) || this.types.get(str(pick(o, 'container_type_id'))) || ''; }
  numbers(r: Rec): string { return [...new Set(this.boxes(r).map((b) => str(pick(b, 'container_number'))).filter(Boolean))].join(', ') || this.f('containerNo', r); }
}

/** What most forms print about the shipment and its job. */
function common(q: Source, r: Rec): MyReportForm['text'] {
  const { f, d } = { f: (k: FactKey) => q.f(k, r), d: (k: FactKey) => q.d(k, r) };
  const pair = (a: string, b: string) => join(' / ', a, b);
  const hblDate = date(pick(r.s, 'hbl_date', 'hawb_date') ?? undefined);
  const etd = d('etd'); const eta = d('eta');
  const at = (v: string, name: string) => (v ? `${v}${name ? `(${name})` : ''}` : '');
  return {
    shipmentNo: f('shipmentNo'), shipmentNoDate: pair(f('shipmentNo'), f('shipmentNo') && d('shipmentDate')), jobNo: f('jobNo'), jobDate: d('jobDate'), jobNoDate: pair(f('jobNo'), f('jobNo') && d('jobDate')),
    mbl: f('mbl'), mblNoDate: pair(f('mbl'), f('mbl') && d('mblDate')), mblDateNo: pair(f('mbl') && d('mblDate'), f('mbl')), hbl: f('hbl'), hblNoDate: pair(f('hbl'), f('hbl') && hblDate),
    soNo: str(detail(r.s, 'so_number', 'booking_number') ?? detail(r.j, 'so_number', 'booking_number')) || f('hbl'), poNo: str(pick(r.s, 'po_number', 'client_reference_no') ?? pick(r.j, 'client_reference_no')), bookingDate: date(pick(r.s, 'booking_date', 'shipment_date')),
    porName: f('porName'), polName: f('polName'), podName: f('podName'), pofName: f('pofName'), deliveryName: str(pick(r.s, 'place_of_delivery') ?? pick(r.j, 'place_of_delivery')) || f('pofName'),
    etd, eta, etdPort: at(etd, f('polName')), etaPort: at(eta, f('podName')), carrier: f('carrier'), vesselVoyage: pair(f('vessel'), f('voyage')), voyageVessel: pair(f('voyage'), f('vessel')),
    service: f('service'), ppcc: f('freightPay'), freightHbl: f('freightPay'), freightMbl: str(detail(r.j, 'mbl_freight_terms', 'freight_payment_type')).replace(/_/g, ' ').toUpperCase(), terms: f('incoterms'), salesperson: f('salesperson'),
    agentName: q.name(r, 'agent'), shipperName: q.name(r, 'shipper'), consigneeName: q.name(r, 'consignee'), notifyName: q.name(r, 'notify'), remarks: f('remarks'), internalRemarks: str(pick(r.j, 'internal_remarks', 'internal_notes', 'notes')),
    pieces: whole(q.n('pieces', r)), weight: three(q.n('weight', r)), mrn: f('mrn'), rotation: str(detail(r.j, 'rotation_number', 'rotation_no')), containerNos: q.numbers(r),
  };
}
const blocksOf = (q: Source, r: Rec, roles: Role[]) => Object.fromEntries(roles.map((k) => [k, q.lines(r, k)]).filter(([, v]) => v!.length)) as Record<string, string[]>;
const kinds = (q: Source, r: Rec) => { const n = new Map<string, number>(); q.boxes(r).forEach((b) => { const t = q.typeOf(b, r); if (t) n.set(t, (n.get(t) ?? 0) + 1); }); return [...n]; };
const parties = (...of: Array<[string, string[]]>) => of.filter(([, l]) => l.length).map(([k, l]) => `(${k}) ${l.join('\n')}`).join('\n');
const marksOf = (r: Rec) => str(pick(r.s, 'marks_numbers', 'marks'));
const goodsOf = (q: Source, r: Rec) => join('\n', q.f('commodity', r), q.f('freightPay', r) && `FREIGHT ${q.f('freightPay', r).replace(/^FREIGHT /, '')}`);
const loadTotals = (q: Source, list: Rec[]) => ({ pieces: summed(list.map((r) => q.n('pieces', r))), weight: summed(list.map((r) => q.n('weight', r))), volume: summed(list.map((r) => q.n('volume', r))) });

// ---------- charges ----------
const at = (n: number | undefined, x: number | undefined) => (n === undefined || x === undefined ? undefined : n * x);
function chargeLines(rows: Raw[], base: string | undefined, strict = false): Line[] {
  const out: Line[] = [];
  const side = (raw: Raw, c: JobCharge, v: JobCharge['sale'], cost: boolean): Side => {
    const currency = v?.currency || str(pick(raw, 'currency_code', 'currency'));
    const rate = amount(v?.ex_rate ?? undefined) ?? amount(pick(raw, 'exchange_rate', 'ex_rate')) ?? (base && currency === base ? 1 : undefined);
    const qty = v?.qty ?? c.quantity ?? 1;
    const unit = v?.amount_per_qty ?? (v ? undefined : c.unit_price);
    const fcy = v?.fcy_amount ?? at(unit, qty);
    const party = (cost ? v?.vendor_name : v?.bill_to_name) || str(pick(raw, 'party_name', 'party.name'));
    return { currency, rate, unit, local: v?.local_amount ?? at(fcy, rate), party, tax: v?.tax_amount ?? amount(pick(raw, 'tax_amount')) };
  };
  rows.forEach((raw, i) => {
    const c = normalizeJobCharge({ id: String(raw.id ?? i), ...raw });
    if (!c) return;
    const name = (c.charge_code_name || (c.description === '—' ? '' : c.description)).toUpperCase();
    const sale = c.sale?.amount !== undefined || c.sale?.local_amount !== undefined ? side(raw, c, c.sale, false) : undefined;
    const cost = c.cost?.amount !== undefined || c.cost?.local_amount !== undefined ? side(raw, c, c.cost, true) : undefined;
    const by = str(pick(raw, 'updated_by_name', 'updated_by.email', 'updated_by.full_name', 'updated_by_user.email', 'created_by_name', 'created_by.email', 'created_by.full_name'));
    const line: Line = { name, unit: str(c.unit ?? pick(raw, 'unit_name', 'uom')).replace(/_/g, ' '), by, on: date(pick(raw, 'updated_at', 'created_at')), sale, cost };
    if (!sale && !cost) {
      if (c.is_cost) line.cost = side(raw, c, undefined, true); else line.sale = side(raw, c, undefined, false);
      // The cost of a charge is printed beside its sale.
      const other = out.find((q) => q.name === name && !(c.is_cost ? q.cost : q.sale));
      if (other && !strict) { if (c.is_cost) other.cost = line.cost; else other.sale = line.sale; return; }
    }
    out.push(line);
  });
  return out;
}

// ---------- forms ----------
type Build = (q: Source, r: Rec, house: Rec[]) => MyReportForm;
/** A job with very many containers is summed up per type, so that the form keeps to its page. */
const MOST_BOXES = 25;

const booking = (digits: 2 | 3): Build => (q, r) => {
  const w = figure(digits);
  const boxes = q.boxes(r);
  const single = boxes.length <= 1;
  const list: Array<Raw | undefined> = boxes.length ? boxes : [undefined];
  const ready = date(detail(r.j, 'cargo_ready_date', 'cargo_ready_from') ?? pick(r.s, 'cargo_ready_date'));
  const some = [q.f('commodity', r), q.f('pieces', r), q.f('weight', r)].some(Boolean) || boxes.length > 0;
  const rows = list.map((b, i): AccountsRow => {
    const v = (k: FactKey, ...keys: string[]) => amount(pick(b, ...keys)) ?? (single ? q.n(k, r) : undefined);
    const pcs = v('pieces', 'packages'); const kg = v('weight', 'gross_weight'); const net = amount(pick(b, 'net_weight')); const vol = amount(pick(b, 'volume_weight'));
    return digits === 2
      ? { container: str(pick(b, 'container_number')), type: q.typeOf(b, r), ready, description: i ? '' : goodsOf(q, r), b1: whole(pcs), b2: w(kg), b3: w(v('volume', 'cbm')) }
      : { container: str(pick(b, 'container_number')), type: q.typeOf(b, r), description: i ? '' : goodsOf(q, r), b1: pcs === undefined ? '' : `${whole(pcs)}\nPACKAGES`, b2: kg === undefined ? '' : `${w(kg)}\nKGS`, b3: w(v('volume', 'cbm')), b4: w(vol ?? (single ? amount(pick(r.s, 'chargeable_weight')) : undefined)), b5: w(net) };
  });
  return { text: common(q, r), blocks: { ...blocksOf(q, r, ['shipper', 'consignee', 'originAgent', 'agent']), ...(q.f('commodity', r) ? { commodityBlock: goodsOf(q, r).split('\n') } : {}) }, tables: { charges: some ? rows : [] } };
};
const loadPlan: Build = (q, r, house) => {
  const t = loadTotals(q, house);
  return {
    text: common(q, r), blocks: {}, sums: { b1: whole(t.pieces), b2: three(t.weight), b3: three(t.volume) },
    tables: { charges: house.map((h) => ({ bl: q.f('hbl', h), origin: q.f('pol', h), dest: q.f('pof', h), shipper: parties(['SH', q.lines(h, 'shipper')], ['NT', q.lines(h, 'notify')]), consignee: q.lines(h, 'consignee').join('\n'), commodity: goodsOf(q, h), marks: marksOf(h), b1: whole(q.n('pieces', h)), b2: three(q.n('weight', h)), b3: three(q.n('volume', h)), remarks: str(pick(h.s, 'remarks')) })) },
  };
};
const outturn: Build = (q, r, house) => {
  const t = loadTotals(q, house);
  const seals = [...new Set(q.boxes({ j: r.j }).map((b) => str(pick(b, 'seal_number', 'actual_seal'))).filter(Boolean))].join(', ');
  const titles = [...new Set(q.boxes({ j: r.j }).map((b) => join(' / ', str(pick(b, 'container_number')), q.typeOf(b))).filter(Boolean))].join(', ');
  return {
    text: { ...common(q, r), unpackDate: q.d('unpackDate', r), containerTitle: titles || q.numbers(r), sealNo: seals, clerk: '' }, blocks: {}, sums: { b1: whole(t.pieces), b2: three(t.weight), b3: three(t.volume) },
    // The service holds no received quantities: those columns stay open for the warehouse.
    tables: { charges: house.map((h) => ({ bl: q.f('hbl', h), commodity: goodsOf(q, h), marks: marksOf(h), b1: whole(q.n('pieces', h)), b2: three(q.n('weight', h)), b3: three(q.n('volume', h)) })) },
  };
};
const unloadPlan: Build = (q, r, house) => {
  const t = loadTotals(q, house);
  return {
    text: { ...common(q, r), containerType: kinds(q, { j: r.j }).map(([k, n]) => (n > 1 ? `${n} X ${k}` : k)).join(', ') }, blocks: {}, sums: { b1: whole(t.pieces), b2: two(t.weight), b3: three(t.volume) },
    tables: { charges: house.map((h) => ({ bl: q.f('hbl', h), consignee: [...q.lines(h, 'consignee'), goodsOf(q, h), marksOf(h)].filter(Boolean).join('\n'), b1: whole(q.n('pieces', h)), b2: two(q.n('weight', h)), b3: three(q.n('volume', h)) })) },
  };
};
const manifest: Build = (q, r, house) => {
  const t = loadTotals(q, house);
  const base = q.world.base ?? '';
  const fees = house.map((h) => {
    const lines = chargeLines(h.charges ?? [], base, true).filter((l) => l.sale);
    const net = total(lines.map((l) => l.sale!.local));
    const tax = summed(lines.map((l) => at(l.sale!.tax, l.sale!.rate)));
    return { lines, net, tax, all: net === undefined ? undefined : net + (tax ?? 0) };
  });
  const charged = fees.filter((q0) => q0.lines.length);
  const sum = total(charged.map((q0) => q0.all));
  return {
    text: { ...common(q, r), currencyCode: base, total: two(sum), totalWords: sum !== undefined && base ? invoiceAmountInWords(sum, base) : '', remarks: str(pick(r.j, 'customer_remarks', 'remarks')) },
    blocks: blocksOf(q, r, ['consignee', 'originAgent', 'agent']), sums: { b1: whole(t.pieces), b2: two(t.volume), b3: two(t.weight) },
    tables: {
      cargo: boxLines(q, { j: r.j }).map(({ b, type, n }) => ({ container: b ? str(pick(b, 'container_number')) : `${n} CONTAINERS`, type, seal: str(pick(b, 'seal_number', 'actual_seal')) })),
      charges: house.map((h, i) => ({
        bl: q.f('hbl', h), origin: q.f('pol', h), dest: q.f('pof', h), parties: parties(['SH', q.lines(h, 'shipper')], ['CO', q.lines(h, 'consignee')], ['NT', q.lines(h, 'notify')]), b1: whole(q.n('pieces', h)), b2: two(q.n('volume', h)), b3: two(q.n('weight', h)),
        fees: [fees[i]!.all === undefined ? '' : `Total Charges: ${two(fees[i]!.all)}${fees[i]!.tax ? ` (${two(fees[i]!.net)} + VAT ${two(fees[i]!.tax)})` : ''}`, ...fees[i]!.lines.map((l) => `${l.name} : ${two(l.sale!.local)}`)].filter(Boolean).join('\n'), remarks: str(pick(h.s, 'remarks')),
      })),
    },
  };
};
/** Containers one by one, or one line per type when there are very many. */
function boxLines(q: Source, r: Rec): Array<{ b?: Raw; type: string; n: number; list: Raw[] }> {
  const boxes = q.boxes(r);
  if (boxes.length <= MOST_BOXES) return boxes.map((b) => ({ b, type: q.typeOf(b, r), n: 1, list: [b] }));
  const groups = new Map<string, Raw[]>();
  boxes.forEach((b) => { const t = q.typeOf(b, r); groups.set(t, [...(groups.get(t) ?? []), b]); });
  return [...groups].map(([type, list]) => ({ type, n: list.length, list }));
}
const jobCard: Build = (q, r) => {
  const base = q.world.base;
  const lines = chargeLines(r.charges ?? [], base);
  const names = [...new Set(lines.map((l) => l.name))];
  const of = (list: Line[], k: 'sale' | 'cost') => { const v = list.map((l) => l[k]).filter((s): s is Side => Boolean(s)); return v.length ? total(v.map((s) => s.local)) : 0; };
  const gp = (a?: number, b?: number) => (a === undefined || b === undefined ? undefined : a - b);
  const org = (k: 'sale' | 'cost') => { const m = new Map<string, Array<number | undefined>>(); lines.forEach((l) => { const s = l[k]; if (s) m.set(s.party, [...(m.get(s.party) ?? []), s.local]); }); return [...m].map(([name, v]) => ({ name, sum: total(v) })); };
  const [revenue, expense] = [org('sale'), org('cost')];
  const [sale, cost] = [of(lines, 'sale'), of(lines, 'cost')];
  const rate = (s?: Side) => (s?.rate === undefined ? '' : s.rate.toFixed(6));
  const single = q.boxes(r).length === 1;
  return {
    text: { ...common(q, r), remarks: str(pick(r.j, 'customer_remarks', 'remarks')) }, blocks: blocksOf(q, r, ['client', 'shipper', 'consignee', 'forwarder']), sums: lines.length ? { b1: two(sale), b2: two(cost), b3: two(gp(sale, cost)) } : undefined,
    tables: {
      cargo: boxLines(q, r).map(({ b, type, n, list }) => {
        const v = (k: string) => summed(list.map((x) => amount(pick(x, k))));
        return { container: b ? str(pick(b, 'container_number')) : `${n} CONTAINERS`, type, description: q.f('commodity', r).split('\n').join(' '), b1: whole(v('packages') ?? (single ? q.n('pieces', r) : undefined)), b2: three(v('gross_weight') ?? (single ? q.n('weight', r) : undefined)), b3: three(v('cbm') ?? (single ? q.n('volume', r) : undefined)), b4: three(v('volume_weight')), b5: three(v('net_weight')) };
      }),
      tax: names.map((name) => { const own = lines.filter((l) => l.name === name); const [a, b] = [of(own, 'sale'), of(own, 'cost')]; return { charge: name, b1: two(a), b2: two(b), b3: two(gp(a, b)) }; }),
      charges: lines.map((l) => ({ charge: l.name, unit: l.unit, cur: l.sale?.currency ?? '', b1: rate(l.sale), b2: two(l.sale?.unit), b3: two(l.sale?.local), cur2: l.cost?.currency ?? '', b4: rate(l.cost), b5: two(l.cost?.unit), b6: two(l.cost?.local), updatedBy: l.by, updatedOn: l.on })),
      os: Array.from({ length: Math.max(revenue.length, expense.length) }, (_, i) => ({ org: revenue[i]?.name ?? '', b1: revenue[i] ? two(revenue[i]!.sum) : '', org2: expense[i]?.name ?? '', b2: expense[i] ? two(expense[i]!.sum) : '' })),
    },
  };
};
const rowsIn = (o: Raw | undefined, ...keys: string[]): Raw[] => { for (const k of keys) { const v = o?.[k]; if (Array.isArray(v) && v.length) return v.filter(rec) as Raw[]; } return []; };
const loading: Build = (q, r) => {
  const legs = [...rowsIn(r.s, 'legs', 'routing_legs')]; if (!legs.length) legs.push(...rowsIn(r.j, 'routing_legs', 'legs'));
  const mode = /AIR/.test(jobType(r)) ? 'AIR' : /ROAD|LAND|TRUCK/.test(jobType(r)) ? 'ROAD' : 'SEA';
  const portOf = (o: Raw, k: string) => str(pick(o, `${k}_name`, `${k}.name`, `${k}_code`)) || q.world.ports.get(str(pick(o, `${k}_id`)))?.name || '';
  const main: AccountsRow = { line: '10', mode, pol: q.f('polName', r), etd: q.d('etd', r), atd: q.d('atd', r), pod: q.f('podName', r), eta: q.d('eta', r), ata: q.d('ata', r), vessel: q.f('vessel', r) };
  const customs = rowsIn(r.j, 'customs_refs', 'customsRefs', 'customs_references');
  const boxes = q.boxes(r);
  const single = boxes.length === 1;
  return {
    text: common(q, r), blocks: blocksOf(q, r, ['shipper', 'consignee']),
    tables: {
      cargo: legs.length
        ? legs.map((l, i) => ({ line: str(pick(l, 'line_no')) || String((amount(pick(l, 'leg_sequence')) ?? i + 1) * 10), mode: str(pick(l, 'transport_mode')).toUpperCase() || mode, pol: portOf(l, 'origin_port') || portOf(l, 'port'), etd: date(pick(l, 'etd')), atd: date(pick(l, 'atd')), pod: portOf(l, 'dest_port'), eta: date(pick(l, 'eta')), ata: date(pick(l, 'ata')), vessel: str(pick(l, 'vessel_name', 'airline_name', 'flight_number')), status: str(pick(l, 'status', 'flight_status')).replace(/_/g, ' '), remarks: str(pick(l, 'remarks')) }))
        : main.pol || main.pod || main.vessel ? [main] : [],
      charges: boxes.map((b, i) => {
        const on = stacked(q.d('loadedDate', { ...r, box: b }));
        return { container: str(pick(b, 'container_number')), type: q.typeOf(b, r), seal: str(pick(b, 'actual_seal')) || str(pick(b, 'seal_number')), seal2: str(pick(b, 'seal_number')), loaded: on, description: i ? '' : goodsOf(q, r), loaded2: on, b1: whole(amount(pick(b, 'packages')) ?? (single ? q.n('pieces', r) : undefined)), b2: three(amount(pick(b, 'gross_weight')) ?? (single ? q.n('weight', r) : undefined)), b3: three(amount(pick(b, 'cbm')) ?? (single ? q.n('volume', r) : undefined)) };
      }),
      tax: customs.filter((c) => pick(c, 'sb_number')).map((c) => ({ sbNo: str(pick(c, 'sb_number')), sbDate: date(pick(c, 'sb_date', 'date')) })),
    },
  };
};
const preAlertAir: Build = (q, r, house) => {
  const t = loadTotals(q, house);
  const chargeable = (h: Rec) => amount(detail(h.s, 'chargeable_weight') ?? detail(h.j, 'chargeable_weight'));
  const master: Rec = r.j ? { j: r.j } : r;
  const own = (k: FactKey, sum?: number) => sum ?? q.n(k, master);
  return {
    text: { ...common(q, r), remarks: str(pick(r.j, 'customer_remarks', 'remarks') ?? pick(r.s, 'remarks')) }, blocks: blocksOf(q, r, ['agent', 'shipper', 'consignee', 'notify']), sums: { b1: whole(t.pieces), b2: three(t.volume), b3: two(t.weight) },
    tables: {
      cargo: house.length ? [{ goods: q.f('commodity', house.length === 1 ? house[0]! : master) || q.f('commodity', house[0]!), b1: whole(own('pieces', t.pieces)), b2: two(own('weight', t.weight)), b3: two(summed(house.map(chargeable)) ?? chargeable(master)) }] : [],
      charges: house.map((h) => ({ hbl: q.f('hbl', h), origin: q.f('pol', h), dest: q.f('pod', h), parties: parties(['SH', q.lines(h, 'shipper')], ['CO', q.lines(h, 'consignee')]), ppcc: q.f('freightPay', h), marks: marksOf(h), commodity: q.f('commodity', h), b1: whole(q.n('pieces', h)), b2: three(q.n('volume', h)), b3: two(q.n('weight', h)) })),
    },
  };
};
const preAlertClient: Build = (q, r) => ({ text: common(q, r), blocks: blocksOf(q, r, ['client', 'shipper', 'consignee', 'notify']), tables: {} });
const departure: Build = (q, r) => {
  const teu = (b: Raw) => q.world.teu.get(str(pick(b, 'container_type_id')));
  const boxes = q.boxes(r);
  const summary = kinds(q, r).map(([k, n]) => { const t = total(boxes.filter((b) => q.typeOf(b, r) === k).map(teu)); return `${n} X ${k}${t === undefined ? '' : ` (TEU : ${t})`}`; }).join(', ');
  const via = q.f('routing', r);
  return {
    text: { ...common(q, r), tdrNo: q.f('hbl', r) || q.f('mbl', r), boxSummary: summary }, blocks: {},
    tables: { charges: boxes.map((b, i) => ({ sn: String(i + 1), container: str(pick(b, 'container_number')), type: q.typeOf(b, r), load: q.f('service', r), pol: q.f('polName', r), tpod: via === 'DIRECT' || !via ? '' : `VIA ${via}`, fpod: q.f('pofName', r), commodity: q.f('commodity', r), operator: q.f('carrier', r), remarks: q.f('remarks', r) })) },
  };
};
const transhipment: Build = (q, r, house) => {
  const port = q.f('pod', { j: r.j });
  // Goods that go on from the port of the job, or that name a port of transhipment.
  const list = house.filter((h) => str(detail(h.s, 'transhipment_port', 'transhipment_port_id')) || (port && q.f('pof', h) && q.f('pof', h) !== port));
  const t = loadTotals(q, list);
  return {
    text: common(q, r), blocks: {}, sums: { b1: whole(t.pieces), b2: two(t.weight), b3: three(t.volume) },
    tables: { charges: list.map((h) => ({ container: q.numbers(h), doNo: str(pick(h.s, 'do_number', 'delivery_order_number')), hbl: q.f('hbl', h), b1: whole(q.n('pieces', h)), b2: two(q.n('weight', h)), b3: three(q.n('volume', h)), dest: join(' - ', q.f('pof', h), q.f('pofName', h)), remarks: str(pick(h.s, 'remarks')), blStatus: q.f('blStatus', h), ppcc: q.f('freightPay', h), vessel: q.f('vessel', h), etd: stacked(q.d('etd', h)), eta: stacked(q.d('eta', h)), agent: q.name(h, 'agent') })) },
  };
};
const dailyStatus: Build = (q, r, house) => {
  const count = (h: Rec, size: '2' | '4') => {
    const boxes = q.boxes(h);
    const types = boxes.length ? boxes.map((b) => q.typeOf(b, h)) : Array.from({ length: amount(detail(h.s, 'container_count')) ?? 0 }, () => q.typeOf(undefined, h));
    return types.length && types.every((t) => t.trim()) ? types.filter((t) => t.trim().startsWith(size)).length : undefined;
  };
  return {
    text: { client: q.name(r, 'client') }, blocks: {},
    tables: {
      charges: house.map((h) => ({
        hbl: q.f('hbl', h), ref: q.f('customerRef', h), shipper: q.name(h, 'shipper'), consignee: q.name(h, 'consignee'), job: q.f('jobNo', h), department: q.f('department', h), vessel: q.f('vesselVoyage', h), etd: stacked(q.d('etd', h)), eta: stacked(q.d('eta', h)), final: q.f('pofName', h), mbl: q.f('mbl', h), pol: q.f('polName', h), pod: q.f('podName', h),
        marks: marksOf(h), mode: q.f('service', h), b1: whole(count(h, '2')), b2: whole(count(h, '4')), b3: whole(q.n('pieces', h)), b4: three(q.n('weight', h)), b5: three(q.n('volume', h)), remarks: str(pick(h.s, 'remarks') ?? pick(h.j, 'customer_remarks')),
      })),
    },
  };
};
const BUILD: Record<string, { build: Build; roles: Role[] }> = {
  BOOKING_CONFIRMATION_REPORT_FORMAT_1_BOOKING_CONFIRMATION: { build: booking(2), roles: ['agent', 'shipper', 'consignee', 'notify'] },
  BOOKING_CONFIRMATION_REPORT_FORMAT_2_BOOKING_CONFIRMATION: { build: booking(3), roles: ['agent', 'shipper', 'consignee', 'originAgent'] },
  CONTAINER_LOAD_PLAN_REPORT_20FORMAT: { build: loadPlan, roles: ['shipper', 'consignee', 'notify'] },
  CONTAINER_LOAD_PLAN_REPORT_FORMAT: { build: loadPlan, roles: ['shipper', 'consignee', 'notify'] },
  CONTAINER_OUTTURN_REPORT_FORMAT: { build: outturn, roles: [] },
  CONTAINER_UNLOAD_PLAN_REPORT_FORMAT: { build: unloadPlan, roles: ['consignee'] },
  DAILY_STATUS_REPORT_FORMAT_1: { build: dailyStatus, roles: ['client', 'shipper', 'consignee'] },
  DAILY_STATUS_REPORT_FORMAT_2: { build: dailyStatus, roles: ['client', 'shipper', 'consignee'] },
  FREIGHT_MANIFEST_FOR_GROUPAGE_IMPORTS_LCL_REPORT_20FORMAT: { build: manifest, roles: ['shipper', 'consignee', 'notify', 'agent', 'originAgent'] },
  JOB_CARD_REPORT_FORMAT: { build: jobCard, roles: ['client', 'shipper', 'consignee', 'forwarder'] },
  LOADING_CONFIRMATION_REPORT_FORMAT: { build: loading, roles: ['shipper', 'consignee'] },
  PRE_ALERT_AIR_REPORT_FORMAT: { build: preAlertAir, roles: ['agent', 'shipper', 'consignee', 'notify'] },
  PRE_ALERT_TO_CLIENT_REPORT_FORMAT: { build: preAlertClient, roles: ['client', 'shipper', 'consignee', 'notify'] },
  TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_REF: { build: departure, roles: ['agent'] },
  TRANSSHIPMENT_LIST_REPORT_FORMAT: { build: transhipment, roles: ['agent'] },
};
export const MY_REPORT_FORM_CODES = Object.keys(BUILD);
/** Entries without a reference: the values of one shipment and its containers. */
const plain: Build = (q, r) => {
  const text = common(q, r);
  const volume = three(q.n('volume', r));
  return {
    text: { ...text, jobShipment: join(' / ', text.jobNo!, text.shipmentNo!), weightUnit: text.weight ? `${text.weight} KGS` : '', volumeUnit: volume ? `${volume} CBM` : '', clientName: q.name(r, 'client'), goods: q.f('commodity', r) },
    blocks: blocksOf(q, r, ['client', 'shipper', 'consignee', 'notify']),
    tables: { charges: q.boxes(r).map((b) => ({ container: str(pick(b, 'container_number')), type: q.typeOf(b, r), seal: str(pick(b, 'seal_number', 'actual_seal')), pcs: whole(amount(pick(b, 'packages'))), weight: three(amount(pick(b, 'gross_weight'))), volume: three(amount(pick(b, 'cbm', 'volume_cbm'))) })) },
  };
};
const specFor = (kind: string) => BUILD[kind] ?? (isMyReportPlain(kind) && !isMyReportPlainList(kind) ? { build: plain, roles: ['client', 'shipper', 'consignee', 'notify'] as Role[] } : undefined);

// ---------- records ----------
const uuidOf = (v: unknown) => (typeof v === 'string' && isUuid(v.trim()) ? v.trim() : undefined);
const asJob = (r: Rec) => uuidOf(pick(r.s, 'job_id', 'job.id'));

async function shipmentsOfJob(j: Raw): Promise<Raw[]> {
  const rows = rowsOf(await get(JOB_API.shipments(String(j.id))), 'shipments').filter((s) => alive(s) && !cancelled(s));
  const ids = [...new Set([...rows.map((s) => uuidOf(pick(s, 'shipment_id', 'id'))), ...(rows.length ? [] : [uuidOf(j.shipment_id)])].filter((q): q is string => Boolean(q)))];
  if (ids.length > MAX_SHIPMENTS) throw new Error(`The job has ${ids.length} shipments. This form takes at most ${MAX_SHIPMENTS}.`);
  const full = new Map<string, Raw>();
  // The list may be short on detail; the shipment itself has all of it.
  await eachLimited(ids, async (q) => { full.set(q, { ...rows.find((s) => (pick(s, 'shipment_id', 'id')) === q), ...(await one(`${SHIPMENT_API.list}/${q}`)), id: q }); });
  return ids.map((q) => full.get(q)!);
}
async function clientShipments(client: string, params: Record<string, string>): Promise<Rec[]> {
  const [from, to] = [str(day(params.from_date)), str(day(params.to_date))];
  if (from && to && from > to) throw new Error(`From Date (${printDate(from)}) is after To Date (${printDate(to)}).`);
  const list = (await all(SHIPMENT_API.list, { customer_id: client }, 'shipments')).filter((s) => {
    const who = pick(s, 'customer_id', 'customer.id', 'party_id');
    const on = str(day(pick(s, 'shipment_date', 'booking_date', 'created_at')));
    return alive(s) && !cancelled(s) && (who == null || who === client) && (!from || on >= from) && (!to || on <= to);
  });
  if (list.length > 400) throw new Error(`The client has ${list.length} shipments. Set a shorter period and generate the report again.`);
  const recs: Rec[] = list.map((s) => ({ s }));
  const jobs = new Map<string, Raw>();
  await eachLimited([...new Set(recs.map(asJob).filter((q): q is string => Boolean(q)))], async (q) => { jobs.set(q, await quiet(one(JOB_API.byId(q)), {})); });
  recs.forEach((r) => { r.j = jobs.get(asJob(r) ?? '') ?? rec(r.s?.job); });
  await readEach(recs.filter((r) => r.j?.id), ['containers'], false);
  return recs;
}

/** `undefined` when no record is open: the form is then printed blank. */
export async function loadMyReportForm(code: string, ctx: FormContext = {}, params: Record<string, string> = {}): Promise<MyReportForm[] | undefined> {
  const kind = formCodeOf(code);
  const spec = specFor(kind);
  if (!spec) return undefined;
  let [job, shipment] = [uuidOf(ctx.job_id), uuidOf(ctx.shipment_id)];
  if (!job && !shipment) {
    const doc = uuidOf(ctx.invoice_id) ? await one(`${INVOICE_API.list}/${uuidOf(ctx.invoice_id)}`) : uuidOf(ctx.quotation_id) ? await one(`${QUOTATION_API.list}/${uuidOf(ctx.quotation_id)}`) : undefined;
    job = uuidOf(pick(doc, 'job_id', 'job.id', 'converted_job_id'));
    shipment = uuidOf(pick(doc, 'shipment_id', 'shipment.id'));
  }
  const source = new Source();
  if (!job && !shipment && !(PER_CLIENT.test(kind) && uuidOf(ctx.party_id))) return undefined;
  const s = shipment ? { ...(await one(`${SHIPMENT_API.list}/${shipment}`)), id: shipment } as Raw : undefined;
  job ??= asJob({ s });
  const j = job ? { ...(await one(JOB_API.byId(job))), id: job } as Raw : undefined;

  if (PER_CLIENT.test(kind)) {
    const client = uuidOf(ctx.party_id) ?? uuidOf(pick(s, 'customer_id', 'customer.id')) ?? uuidOf(pick(j, 'client_id', 'client.id', 'billing_party_id', 'customer_id'));
    if (!client) throw new Error('The open record names no client, so there is no client to report on.');
    const recs = await clientShipments(client, params);
    const who: Rec = { s: { customer_id: client } };
    await source.read([who, ...recs], spec.roles);
    return [spec.build(source, who, recs)];
  }

  let house: Rec[] = [];
  const all4 = !PER_SHIPMENT.test(kind);
  if (j && (all4 || !s)) house = (await shipmentsOfJob(j)).map((q) => ({ s: q, j }));
  if (s && !house.some((h) => h.s!.id === s.id)) house = [{ s, j }, ...house];
  const own = house.find((h) => h.s!.id === (s?.id ?? j?.shipment_id)) ?? house[0];
  const main: Rec = own ?? { j };
  const jobRec: Rec = { ...main };
  if (j) await readEach([jobRec], ['containers', 'milestones'], false);
  const read = (r: Rec): Rec => ({ ...r, j: jobRec.j, milestones: jobRec.milestones });
  house = house.map(read);
  if (/^FREIGHT_MANIFEST/.test(kind)) await readEach(house, ['charges'], true);
  if (/^JOB_CARD/.test(kind)) jobRec.charges = j ? rowsOf(await get(JOB_API.charges(String(j.id))), 'charges', 'lines') : rowsOf(await get(SHIPMENT_API.charges(String(s!.id))), 'charges');
  await source.read([jobRec, ...house], spec.roles);
  if (!all4) return (s ? [read(main)] : house.length ? house : [jobRec]).map((r) => spec.build(source, r, [r]));
  return [spec.build(source, jobRec, house.length ? house : [jobRec])];
}
