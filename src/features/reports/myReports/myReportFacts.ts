/**
 * What a MY REPORTS list may print, read from the job, shipment and finance records as the API sends them.
 * A fact is `undefined` when the API never sent the field and `null` when it was sent empty. A list
 * that asks "is X missing?" may only rely on `null`.
 */
import { JOB_TYPE_LABELS } from '@/features/jobs/constants/job.constants';
import { normalizeShipmentCharge } from '@/features/shipments/utils/normalizeShipmentCharges';
import { isUuid } from '@/lib/isUuid';

export type Raw = Record<string, unknown>;
export type Value = string | number | boolean | null | undefined;
export type Names = Map<string, string>;
export type Port = { code: string; name: string };
/** Names of the records that are only referred to by id. */
export type World = { ports: Map<string, Port>; parties: Names; users: Names; branches: Names; departments: Names; carriers: Names; vessels: Names; teu: Map<string, number>; today: string; /** the organisation's own currency */ base?: string };
/** One line of a list: the shipment, its job, and what had to be read separately. */
export type Rec = { s?: Raw; j?: Raw; box?: Raw; doc?: Raw; delivery?: Raw; charges?: Raw[]; milestones?: Raw[]; documents?: Raw[]; invoices?: string[]; purchases?: string[]; days?: number };

const rec = (v: unknown): Raw | undefined => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : undefined);
const at = (r: Raw | undefined, path: string): unknown => path.split('.').reduce<unknown>((v, k) => (v == null ? v : rec(v)?.[k]), r);

/** First filled path; `null` when a path was sent empty, `undefined` when none was sent. */
export function pick(r: Raw | undefined, ...paths: string[]): Value {
  let empty: null | undefined;
  for (const p of paths) {
    const v = at(r, p);
    if (v === null || (typeof v === 'string' && !v.trim())) empty = null;
    else if (typeof v === 'string') return v.trim();
    else if (typeof v === 'number' || typeof v === 'boolean') return v;
  }
  return empty;
}
const either = (...v: Value[]): Value => v.find((q) => q != null) ?? (v.some((q) => q === null) ? null : undefined);
const num = (v: Value): Value => { if (v == null || typeof v === 'boolean') return v == null ? v : undefined; const n = Number(typeof v === 'string' ? v.replace(/,/g, '') : v); return Number.isFinite(n) ? n : undefined; };
const text = (v: Value) => (v == null ? '' : String(v));
export const day = (v: Value): Value => { const d = /^\d{4}-\d{2}-\d{2}/.exec(text(v))?.[0]; return d ?? (v == null ? v : undefined); };
const DETAIL = ['sea_fcl_details', 'sea_lcl_details', 'air_details', 'courier_details', 'road_freight_details'];
export const detail = (r: Raw | undefined, ...keys: string[]) => pick(r, ...keys, ...DETAIL.flatMap((d) => keys.map((k) => `${d}.${k}`)));
const readable = (v: Value): Value => (typeof v === 'string' && isUuid(v) ? undefined : v);

/** A name sent with the record, else the name its id stands for. */
const named = (r: Raw | undefined, key: string, names: Names, ...more: string[]): Value => {
  const own = readable(pick(r, `${key}_name`, `${key}.name`, `${key}.company_name`, `${key}.full_name`, ...more));
  if (own) return own;
  const people = [pick(r, `${key}.first_name`), pick(r, `${key}.last_name`)].filter(Boolean).join(' ');
  if (people) return people;
  const ref = pick(r, `${key}_id`, `${key}.id`);
  return ref == null ? either(ref, own) : (names.get(String(ref)) ?? undefined);
};
const port = (r: Raw | undefined, keys: string[], w: World): Port | null | undefined => {
  let seen: null | undefined;
  for (const k of keys) {
    const id = pick(r, `${k}_id`);
    const known = id ? w.ports.get(String(id)) : undefined;
    const code = pick(r, `${k}_code`, `${k}.code`, `${k}.un_locode`, `${k}.iata_code`);
    const name = pick(r, `${k}_name`, `${k}.name`);
    if (code || name || known) return { code: text(code) || known?.code || '', name: text(name) || known?.name || text(code) };
    if (id === null) seen = null;
  }
  return seen;
};
const PORTS = { pol: ['origin_port', 'port_of_loading'], pod: ['dest_port', 'port_of_discharge'], por: ['por_port'], pof: ['pof_port'] };
const place = (r: Rec, k: keyof typeof PORTS, w: World) => port(r.s, PORTS[k], w) ?? port(r.j, PORTS[k], w) ?? (k === 'por' ? port(r.s ?? r.j, PORTS.pol, w) : k === 'pof' ? port(r.s ?? r.j, PORTS.pod, w) : undefined);

export const jobType = (r: Rec): string => text(either(pick(r.s, 'job_type', 'service_type'), pick(r.j, 'job_type'), pick(r.doc, 'job_type'))).toUpperCase();
export const isExport = (r: Rec) => /EXPORT/.test(jobType(r));
export const isImport = (r: Rec) => /IMPORT/.test(jobType(r));

/** Milestone or generated document whose name matches, with the day it was completed. */
const happened = (r: Rec, step: RegExp, paper?: RegExp): Value => {
  const done = r.milestones?.find((m) => step.test(text(pick(m, 'milestone_key', 'milestone_code', 'code', 'key', 'milestone.code', 'milestone', 'name'))) && (pick(m, 'actual_date', 'completed_at') || pick(m, 'is_completed') === true));
  if (done) return day(pick(done, 'actual_date', 'completed_at', 'updated_at')) ?? true;
  const doc = paper && r.documents?.find((d) => paper.test(text(pick(d, 'document_type', 'type'))) && !/FAILED|CANCELLED|VOID/i.test(text(pick(d, 'status'))));
  if (doc) return day(pick(doc, 'sent_at', 'issued_at', 'created_at', 'generated_at')) ?? true;
  return r.milestones || (paper && r.documents) ? null : undefined;
};

/** Charges in the company's own currency. Lines without a rate cannot be added to lines of another currency. */
/** Rate to the own currency; undefined when it is needed but was not sent. */
const rateOf = (o: Raw | undefined, currency: unknown, w: World): number | undefined => {
  const x = num(pick(o, 'exchange_rate', 'ex_rate'));
  return typeof x === 'number' && x > 0 ? x : w.base && currency === w.base ? 1 : undefined;
};
const charged = (r: Rec, cost: boolean, w?: World): Value => {
  if (!r.charges) return undefined;
  const lines = r.charges.map((c, i) => ({ c, n: normalizeShipmentCharge(c, i) })).filter((q) => q.n && Boolean(q.n.is_cost) === cost);
  if (!lines.length) return null;
  const rates = lines.map(({ c, n }) => (w ? rateOf(c, n!.currency_code, w) : 1));
  const own = lines.map(({ n }) => (cost ? n!.cost_amount : n!.sale_amount) ?? n!.line_total ?? n!.unit_price * (n!.quantity ?? 1));
  const mixed = new Set(lines.map(({ n }) => n!.currency_code)).size > 1;
  if ((mixed && !w) || rates.some((q) => q === undefined)) return undefined;
  return own.reduce((t, v, i) => t + v * rates[i]!, 0);
};
export const chargeCount = (r: Rec, cost: boolean): number | undefined => r.charges && r.charges.filter((c, i) => Boolean(normalizeShipmentCharge(c, i)?.is_cost) === cost).length;

const boxes = (r: Rec): Raw[] | undefined => { const v = r.j?.containers ?? r.j?.actual_containers ?? r.s?.containers; return Array.isArray(v) ? (v.filter(rec) as Raw[]) : undefined; };
export const containersOf = boxes;
const boxNumbers = (r: Rec): Value => {
  if (r.box) return pick(r.box, 'container_number');
  const list = [...new Set((boxes(r) ?? []).map((b) => text(pick(b, 'container_number'))).filter(Boolean))];
  return list.length ? list.join(', ') : either(pick(r.s, 'container_numbers', 'container_number'), pick(r.j, 'primary_container_number', 'container_number'));
};
const sold = (r: Rec) => num(pick(r.doc, 'total_amount', 'amount', 'grand_total'));
const inOwn = (r: Rec, w: World): Value => {
  const [a, x] = [sold(r), rateOf(r.doc, pick(r.doc, 'currency_code'), w)];
  return typeof a === 'number' && x !== undefined ? a * x : undefined;
};
const cased = (v: Value): Value => (typeof v === 'string' ? v.replace(/_/g, ' ').toUpperCase() : v);
const shipOrJob = (...keys: string[]) => (r: Rec) => either(detail(r.s, ...keys), detail(r.j, ...keys));
const partyFact = (...keys: string[]) => (r: Rec, w: World) => either(...keys.flatMap((k) => [named(r.s, k, w.parties), named(r.j, k, w.parties)]));
const summary = (...keys: string[]) => (r: Rec) => num(pick(r.doc, ...keys));
const minus = (a: Value, b: Value): Value => (typeof a === 'number' && typeof b === 'number' ? a - b : undefined);
const share = (gp: Value, of: Value): Value => (typeof gp === 'number' && typeof of === 'number' && of ? (gp / of) * 100 : undefined);
const PR = summary('provisional_revenue', 'pr', 'estimated_revenue', 'provisional_sale');
const PC = summary('provisional_cost', 'pc', 'estimated_cost');
const AR = summary('actual_revenue', 'ar', 'revenue', 'total_revenue', 'sale_total', 'sale');
const AC = summary('actual_cost', 'ac', 'cost', 'total_cost', 'cost_total');

const F = {
  shipmentNo: (r: Rec) => either(pick(r.s, 'shipment_number', 'shipment_no'), pick(r.j, 'shipment_number', 'shipment.shipment_number'), pick(r.doc, 'shipment_number', 'shipment.shipment_number')),
  jobNo: (r: Rec) => either(pick(r.j, 'job_number', 'job_no'), pick(r.s, 'job_number', 'job.job_number'), pick(r.doc, 'job_number', 'job.job_number', 'converted_job_number')),
  subJobNo: (r: Rec) => pick(r.doc, 'subjob_number', 'sub_job_number', 'sub_job_no', 'subjob_no'),
  department: (r: Rec, w: World) => either(named(r.s, 'department', w.departments), named(r.j, 'department', w.departments), named(r.doc, 'department', w.departments)) || JOB_TYPE_LABELS[jobType(r) as keyof typeof JOB_TYPE_LABELS]?.toUpperCase() || cased(jobType(r)),
  por: (r: Rec, w: World) => (r.doc && !r.j ? port(r.doc, PORTS.pol, w)?.code : place(r, 'por', w)?.code), porName: (r: Rec, w: World) => place(r, 'por', w)?.name,
  pol: (r: Rec, w: World) => place(r, 'pol', w)?.code, polName: (r: Rec, w: World) => place(r, 'pol', w)?.name,
  pod: (r: Rec, w: World) => (r.doc && !r.j ? port(r.doc, PORTS.pod, w)?.code : place(r, 'pod', w)?.code), podName: (r: Rec, w: World) => place(r, 'pod', w)?.name,
  pof: (r: Rec, w: World) => place(r, 'pof', w)?.code, pofName: (r: Rec, w: World) => place(r, 'pof', w)?.name || either(pick(r.s, 'place_of_delivery'), pick(r.j, 'place_of_delivery')),
  pieces: (r: Rec) => num(either(pick(r.box, 'packages'), r.box ? undefined : shipOrJob('pieces')(r))),
  weight: (r: Rec) => num(either(pick(r.box, 'gross_weight'), r.box ? undefined : shipOrJob('gross_weight')(r))),
  volume: (r: Rec) => num(either(pick(r.box, 'cbm', 'volume_cbm'), r.box ? undefined : shipOrJob('volume_cbm')(r))),
  etd: (r: Rec) => day(shipOrJob('etd', 'flight_date')(r)), eta: (r: Rec) => day(shipOrJob('eta')(r)), atd: (r: Rec) => day(shipOrJob('atd', 'sailed_at')(r)), ata: (r: Rec) => day(shipOrJob('ata', 'actual_eta')(r)),
  salesperson: (r: Rec, w: World) => either(named(r.s, 'salesperson', w.users), named(r.j, 'salesperson', w.users)),
  client: (r: Rec, w: World) => either(partyFact('customer', 'client', 'billing_party')(r, w), pick(r.s, 'party_name'), named(r.doc, 'customer', w.parties), pick(r.doc, 'client_name')),
  agent: partyFact('delivery_agent', 'agent', 'overseas_agent_party'), originAgent: partyFact('origin_agent', 'agent_at_origin'), carrierAgent: partyFact('carrier_agent'),
  shipper: partyFact('shipper'), consignee: partyFact('consignee'), notify1: partyFact('notify_party', 'notify_party_1'), notify2: partyFact('notify_party_2'),
  shipmentDate: (r: Rec) => day(either(pick(r.s, 'shipment_date', 'booking_date', 'created_at'), pick(r.doc, 'shipment_date', 'booking_date'))),
  jobDate: (r: Rec) => day(pick(r.j, 'job_date', 'created_at')), jobStatus: (r: Rec) => cased(pick(r.j, 'status_label', 'status')), state: (r: Rec) => cased(pick(r.j, 'status')), closedAt: (r: Rec) => day(pick(r.j, 'closed_at')),
  canDate: (r: Rec) => happened(r, /^(CARGO_)?(ARRIVAL_NOTICE|CAN)(_SENT|_ISSUED)?$/i, /^(CAN|ARRIVAL_NOTICE|CARGO_ARRIVAL_NOTICE)$/i),
  manifestSent: (r: Rec) => happened(r, /MANIFEST.*(SENT|ISSUED)|PRE_ALERT_SENT/i, /MANIFEST$/i),
  unpackDate: (r: Rec) => either(day(pick(r.box, 'unpacked_at', 'unpack_date', 'destuffed_at')), happened(r, /DEVANN|UNPACK|DE_?STUFF/i)),
  loadedDate: (r: Rec) => either(day(pick(r.box, 'loaded_at', 'loading_date')), day(detail(r.j, 'stuffing_date')) || undefined, happened(r, /(?<!DE_?)STUFFING_COMPLETED|CONTAINER_LOADED|^LOADED/i)),
  doDate: (r: Rec) => day(either(pick(r.delivery, 'do_date', 'do_issued_at', 'do_issued_date'), pick(r.j, 'do_date', 'do_issued_at'))), doNo: (r: Rec) => either(pick(r.delivery, 'do_number', 'do_no'), pick(r.j, 'do_number')),
  doStatus: (r: Rec) => cased(either(pick(r.delivery, 'do_status'), pick(r.j, 'do_status'))), delivered: (r: Rec) => day(either(pick(r.delivery, 'cargo_delivered_date', 'delivered_at'), pick(r.j, 'cargo_delivered_date'))),
  doNoDate: (r: Rec): Value => [text(F.doNo(r)), printDate(text(F.doDate(r)), true)].filter(Boolean).join(' / '),
  onboard: (r: Rec) => day(either(pick(r.s, 'onboard_date', 'on_board_date'), pick(r.j, 'load_onboard_date', 'onboard_date'))),
  containerNo: boxNumbers, containerNos: boxNumbers,
  teus: (r: Rec, w: World): Value => { const list = boxes(r); const sizes = list?.length ? list.map((b) => w.teu.get(text(pick(b, 'container_type_id')))) : [w.teu.get(text(shipOrJob('container_type_id')(r)))].map((t) => (t == null ? t : t * Number(shipOrJob('container_count')(r) ?? 1))); return sizes.some((t) => t == null) ? undefined : sizes.reduce<number>((a, b) => a + b!, 0); },
  carrier: (r: Rec, w: World) => either(named(r.s, 'carrier', w.carriers), ...['shipping_line', 'airline'].map((k) => either(named(r.j, k, w.carriers), ...DETAIL.map((d) => named(rec(r.j?.[d]), k, w.carriers))))),
  hbl: (r: Rec) => shipOrJob('hbl_number', 'hawb_number')(r), mbl: (r: Rec) => shipOrJob('mbl_number', 'mawb_number')(r), mblDate: (r: Rec) => day(shipOrJob('mbl_date', 'mawb_date')(r)),
  blStatus: (r: Rec) => cased(pick(r.s, 'bl_status')),
  exim: (r: Rec) => (isExport(r) ? 'EXPORT' : isImport(r) ? 'IMPORT' : 'CROSS TRADE'),
  typeCode: (r: Rec) => { const m = /^(?:SEA_)?(FCL|LCL|AIR)_(E|I)/.exec(jobType(r)); return m ? `${m[1]}${m[2]}` : cased(jobType(r)); },
  service: (r: Rec) => /FCL|LCL|AIR/.exec(jobType(r))?.[0] ?? cased(jobType(r)),
  sale: (r: Rec, w: World) => charged(r, false, w), cost: (r: Rec, w: World) => charged(r, true, w),
  createdBy: (r: Rec, w: World) => { const o = r.doc ?? r.s ?? r.j; const v = pick(o, 'created_by_email', 'created_by_name', 'creator.email', 'creator.full_name', 'created_by_user.email', 'createdBy.email', 'created_by.email', 'created_by', 'created_by_id'); return typeof v === 'string' && isUuid(v) ? w.users.get(v) : v; },
  createdDate: (r: Rec) => day(pick(r.s, 'created_at')),
  invoiceNos: (r: Rec) => r.invoices?.join(', '),
  vesselName: (r: Rec, w: World) => either(shipOrJob('vessel_name', 'vessel.name')(r), ...DETAIL.map((d) => w.vessels.get(text(pick(r.j, `${d}.vessel_id`))))),
  vessel: (r: Rec, w: World): Value => either(F.vesselName(r, w), shipOrJob('airline_name')(r)),
  voyage: (r: Rec) => shipOrJob('voyage_number', 'flight_number')(r),
  vesselVoyage: (r: Rec, w: World): Value => [text(F.vessel(r, w)), text(F.voyage(r))].filter(Boolean).join('/'),
  vesselFlight: (r: Rec, w: World): Value => F.vesselVoyage(r, w),
  portCutoff: (r: Rec) => day(shipOrJob('cy_cutoff', 'port_cutoff', 'cargo_cutoff')(r)), remarks: (r: Rec) => either(pick(r.s, 'remarks'), pick(r.j, 'customer_remarks', 'remarks'), pick(r.s, 'notes')),
  customerRef: (r: Rec) => either(pick(r.s, 'client_reference_no', 'po_number'), pick(r.j, 'client_reference_no')),
  tsVessel: (r: Rec) => leg(r, 'vessel_name', 'flight_number'), tsEtd: (r: Rec) => day(leg(r, 'etd')), tsEta: (r: Rec) => day(leg(r, 'eta')), targetSailing: (r: Rec) => day(shipOrJob('target_sailing_date', 'target_sailing')(r)),
  gateIn: (r: Rec) => day((boxes(r) ?? []).map((b) => pick(b, 'gate_in_at')).find(Boolean)), amsCutoff: (r: Rec) => day(shipOrJob('ams_cutoff_date', 'ams_cutoff')(r)), acdDate: (r: Rec) => day(shipOrJob('acd_received_date')(r)), isfDate: (r: Rec) => day(shipOrJob('isf_sent_date')(r)),
  preAlert: (r: Rec) => { const v = happened(r, /PRE_?ALERT/i, /^PRE_?ALERT$/i); return v ? 'SENT' : v === null ? 'PENDING' : undefined; },
  commodity: (r: Rec) => shipOrJob('commodity_description', 'commodity')(r), incoterms: (r: Rec) => shipOrJob('incoterms', 'incoterm')(r), routing: (r: Rec) => { const p = shipOrJob('transhipment_port')(r); return p === null ? 'DIRECT' : p; },
  freightPay: (r: Rec) => cased(shipOrJob('freight_payment_type', 'freight_terms', 'freight_type')(r)), crossTrade: (r: Rec) => { const v = pick(r.s, 'is_cross_trade'); return typeof v === 'boolean' ? (v ? 'Y' : 'N') : undefined; },
  branch: (r: Rec, w: World) => either(named(r.doc, 'branch', w.branches), named(r.j, 'branch', w.branches), named(r.s, 'branch', w.branches)), division: (r: Rec) => pick(r.doc, 'division_name', 'division'),
  mrn: (r: Rec) => detail(r.j, 'customs_entry_number'), dangerous: (r: Rec) => either(pick(r.s, 'is_dg'), pick(r.j, 'is_dg')),
  hasAgent: (r: Rec) => either(pick(r.s, 'delivery_agent_id', 'delivery_agent.name', 'delivery_agent_name', 'agent_id'), pick(r.j, 'agent_id', 'agent.name', 'agent_name')),
  hasSalesperson: (r: Rec) => either(pick(r.s, 'salesperson_id', 'salesperson_name', 'salesperson.id'), pick(r.j, 'salesperson_id', 'salesperson_name', 'salesperson.id')),
  // Seen from the invoices themselves; the flag of the job is used when they cannot be matched to jobs.
  hasInvoice: (r: Rec) => (r.j ? either(r.invoices?.length ? true : undefined, pick(r.j, 'has_sale_invoice'), r.invoices ? false : undefined) : null), hasPurchase: (r: Rec) => (r.j ? either(r.purchases?.length ? true : undefined, pick(r.j, 'has_purchase_invoice'), r.purchases ? false : undefined) : null),
  jobLink: (r: Rec) => either(pick(r.s, 'job_id', 'job.id', 'job_number'), r.j ? true : undefined),
  // Receipts, invoices, quotations and payment requests.
  voucherNo: (r: Rec) => pick(r.doc, 'payment_number', 'invoice_number', 'voucher_number'), voucherDate: (r: Rec) => day(pick(r.doc, 'payment_date', 'invoice_date')), glDate: (r: Rec) => day(pick(r.doc, 'gl_date', 'posted_at', 'payment_date', 'invoice_date')),
  voucherType: (r: Rec) => (pick(r.doc, 'request_number') !== undefined ? 'PAYMENT REQUEST' : pick(r.doc, 'direction') ? 'RECEIPTVOUCHER' : cased(either(pick(r.doc, 'invoice_type'), 'INVOICE'))),
  status: (r: Rec) => cased(pick(r.doc, 'status_label', 'status')), book: (r: Rec) => cased(pick(r.doc, 'payment_method', 'book_name', 'book')), chequeNo: (r: Rec) => pick(r.doc, 'cheque_number'),
  fcy: (r: Rec) => (r.doc ? sold(r) : charged(r, true)), local: (r: Rec, w: World) => (r.doc ? inOwn(r, w) : charged(r, true, w)),
  quotationNo: (r: Rec) => either(pick(r.doc, 'quotation_number', 'quote_no'), pick(r.j, 'quotation_number', 'quotation.quotation_number'), pick(r.s, 'quotation_number', 'quotation.quotation_number')), quoteDate: (r: Rec) => day(pick(r.doc, 'quotation_date', 'created_at')), validFrom: (r: Rec) => day(pick(r.doc, 'valid_from')), validTo: (r: Rec) => day(pick(r.doc, 'valid_until', 'valid_to')),
  requestNo: (r: Rec) => pick(r.doc, 'request_number', 'payment_request_number'), requestDate: (r: Rec) => day(pick(r.doc, 'request_date', 'created_at')), paymentVoucherNo: (r: Rec) => pick(r.doc, 'payment_voucher_number', 'voucher_number', 'payment_number', 'payment.payment_number'),
  party: (r: Rec, w: World) => named(r.doc, 'party', w.parties), controllingBranch: (r: Rec) => pick(r.doc, 'controlling_branch_name', 'controlling_branch.name'), report: (r: Rec) => pick(r.doc, 'report'), currency: (r: Rec) => pick(r.doc, 'currency_code'),
  fcyDr: (r: Rec) => num(pick(r.doc, 'amount')), fcyCr: (r: Rec) => num(pick(r.doc, 'amount')), drLocal: (r: Rec, w: World) => num(pick(r.doc, 'local_amount', 'amount_local', 'base_amount')) ?? inOwn(r, w), crLocal: (r: Rec, w: World) => num(pick(r.doc, 'local_amount', 'amount_local', 'base_amount')) ?? inOwn(r, w),
  glPeriod: (r: Rec) => pick(r.doc, 'gl_period', 'period'), coa: (r: Rec) => pick(r.doc, 'account_name', 'gl_account_name', 'gl_account.account_name'), refNo: (r: Rec) => pick(r.doc, 'reference_number'), refDate: (r: Rec) => day(pick(r.doc, 'reference_date')), narration: (r: Rec) => pick(r.doc, 'narration', 'remarks'),
  days: (r: Rec) => r.days,
  // Job list summary: figures of the summary service.
  pr: PR, pc: PC, pgp: (r: Rec): Value => either(summary('provisional_gp', 'p_gp', 'estimated_gp')(r), minus(PR(r), PC(r))), pgpPct: (r: Rec): Value => share(F.pgp(r), PR(r)), ar: AR, ac: AC, agp: (r: Rec): Value => either(summary('actual_gp', 'a_gp', 'gp', 'gross_profit', 'total_gp')(r), minus(AR(r), AC(r))), agpPct: (r: Rec): Value => share(F.agp(r), AR(r)), gpDiff: (r: Rec): Value => minus(F.pgp(r), F.agp(r)),
  prBl: summary('pr_bl_charges'), pcBl: summary('pc_bl_charges'), prCustoms: summary('pr_customs_charges'), pcCustoms: summary('pc_customs_charges'),
} satisfies Record<string, (r: Rec, w: World) => Value>;
/** The second leg of a transhipped shipment. */
function leg(r: Rec, ...keys: string[]): Value { const legs = r.s?.legs ?? r.s?.routing_legs; return Array.isArray(legs) ? (legs.length > 1 ? pick(rec(legs[1]), ...keys) : null) : undefined; }

export type FactKey = keyof typeof F;
export const fact = (k: FactKey, r: Rec, w: World): Value => (F[k] as (r: Rec, w: World) => Value)(r, w);

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 9-Jan-19, the date style of the reference sheets. */
export function printDate(v: string, upper = false): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  return m ? (upper ? `${m[3]}-${MON[+m[2] - 1]!.toUpperCase()}-${m[1]!.slice(2)}` : `${+m[3]!}-${MON[+m[2]! - 1]}-${m[1]!.slice(2)}`) : v;
}
