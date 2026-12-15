import type {
  Job,
  JobActions,
  JobCharge,
  JobDetailTab,
  JobListParams,
  JobMilestone,
  JobNote,
  JobPnl,
  JobReopenRequest,
  JobStatusOption,
  ContainerStatusCatalogOption,
  JobAirWaybill,
  AirUldRequest,
  DeliveryAcknowledgement,
  JobAcknowledgementContainerEntry,
  JobAcknowledgementView,
} from '../types/job.types';
import type { JobStatus } from '../constants/job.constants';
import { canonicalizeJobType } from './canonicalizeJobType';
import {
  normalizeJobContainers,
  pickJobContainerDisplay,
} from './normalizeJobContainers';

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function str(value: unknown, fallback = ''): string {
  if (value == null) return fallback;
  return String(value).trim();
}

function num(value: unknown): number | undefined {
  if (value == null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function bool(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === 1 || value === '1') return true;
  if (value === 'false' || value === 0 || value === '0') return false;
  return fallback;
}

function pickString(record: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const v = record[key];
    // Skip objects/arrays — callers must unwrap nested records explicitly.
    if (v == null || typeof v === 'object') continue;
    const s = String(v).trim();
    if (!s || s === 'undefined' || s === 'null') continue;
    return s;
  }
  return '';
}

function pickPortCode(value: unknown): string {
  const nested = asRecord(value);
  if (!nested) return '';
  return pickString(nested, 'code', 'port_code', 'portCode', 'iata_code', 'un_locode', 'unLocode', 'unlocode');
}

/** Prefer human-readable port/airport name when nested objects are present. */
function pickPortDisplay(value: unknown): string {
  const nested = asRecord(value);
  if (!nested) return '';
  const name = pickString(nested, 'name', 'port_name', 'portName', 'label', 'city');
  const code = pickPortCode(value);
  if (name && code && !name.toUpperCase().includes(code.toUpperCase())) return `${code} - ${name}`;
  return name || code;
}

export function unwrapEntity(raw: unknown): unknown {
  const envelope = asRecord(raw);
  if (envelope && 'data' in envelope) return envelope.data;
  return raw;
}

const LIST_ARRAY_KEYS = [
  'items',
  'results',
  'jobs',
  'rows',
  'records',
  'content',
  'list',
  'data',
  'house_jobs',
  'houseJobs',
  'houses',
  'milestones',
  'shipments',
  'linked_shipments',
  'uld_requests',
  'requests',
  'vouchers',
] as const;

function firstArrayField(obj: Record<string, unknown> | null | undefined): unknown[] | undefined {
  if (!obj) return undefined;
  for (const key of LIST_ARRAY_KEYS) {
    const value = obj[key];
    if (Array.isArray(value)) return value;
  }
  return undefined;
}

function looksLikeJobRow(value: unknown): boolean {
  const r = asRecord(value);
  if (!r) return false;
  return Boolean(
    r.id ||
      r.job_id ||
      r.jobId ||
      r.job_number ||
      r.jobNumber ||
      r.job_type ||
      r.jobType,
  );
}

/** Deep-scan payload for the largest array of job-like objects. */
function deepFindJobArray(raw: unknown, depth = 0): unknown[] | undefined {
  if (depth > 8 || raw == null) return undefined;
  if (Array.isArray(raw)) {
    if (raw.length > 0 && raw.every(looksLikeJobRow)) return raw;
    // Some APIs nest one level: [ { job: {...} } ]
    return undefined;
  }
  const obj = asRecord(raw);
  if (!obj) return undefined;
  let best: unknown[] | undefined;
  for (const value of Object.values(obj)) {
    const found = deepFindJobArray(value, depth + 1);
    if (found && (!best || found.length > best.length)) best = found;
  }
  return best;
}

/**
 * Extract list rows from varied BE envelopes.
 * Important: do not return [] just because `data` is an object without a known
 * list key — also check top-level / nested `jobs`, `rows`, `result`, etc.
 * Staff Active shipments showed 0 while dashboard-counts job_count was 14 when
 * the list payload used a shape we previously ignored.
 */
export function unwrapList(raw: unknown): { items: unknown[]; meta?: unknown } {
  if (Array.isArray(raw)) return { items: raw };
  const envelope = asRecord(raw);
  if (!envelope) return { items: [] };

  const metaCandidates: unknown[] = [];
  const arrayCandidates: unknown[][] = [];

  const consider = (obj: Record<string, unknown> | null | undefined) => {
    if (!obj) return;
    if (obj.meta != null) metaCandidates.push(obj.meta);
    if (obj.pagination != null) metaCandidates.push(obj.pagination);
    const arr = firstArrayField(obj);
    if (arr) arrayCandidates.push(arr);
  };

  consider(envelope);

  const data = envelope.data;
  if (Array.isArray(data)) {
    return {
      items: data,
      meta: envelope.meta ?? metaCandidates[0],
    };
  }

  const nested = asRecord(data);
  consider(nested);
  if (nested) {
    consider(asRecord(nested.data));
    consider(asRecord(nested.result));
    consider(asRecord(nested.payload));
    consider(asRecord(nested.response));
  }
  consider(asRecord(envelope.result));
  consider(asRecord(envelope.payload));

  let items =
    arrayCandidates.find((arr) => arr.length > 0) ?? arrayCandidates[0] ?? [];

  // Final fallback: walk the whole payload for job-like rows (staff list shapes).
  if (!items.length) {
    const deep = deepFindJobArray(raw);
    if (deep?.length) items = deep;
  }

  return {
    items,
    meta: metaCandidates[0] ?? envelope.meta,
  };
}

export function normalizeAirUldRequest(raw: unknown): AirUldRequest | null {
  const record = asRecord(unwrapEntity(raw)) ?? asRecord(raw);
  if (!record) return null;
  const id = pickString(record, 'id', 'request_id');
  if (!id) return null;
  const pallet = asRecord(record.air_pallet_type) ?? asRecord(record.pallet_type);
  return {
    id,
    job_id: pickString(record, 'job_id') || undefined,
    air_pallet_type_id: pickString(record, 'air_pallet_type_id', 'pallet_type_id') || undefined,
    air_pallet_type_code:
      pickString(record, 'air_pallet_type_code', 'pallet_type_code', 'code') ||
      pickString(pallet ?? {}, 'code', 'name') ||
      undefined,
    quantity: num(record.quantity ?? record.uld_count),
    status: pickString(record, 'status') || undefined,
    uld_number: pickString(record, 'uld_number', 'uld_code', 'container_number') || undefined,
    issued_at: pickString(record, 'issued_at') || undefined,
    allocated_at: pickString(record, 'allocated_at') || undefined,
    notes: pickString(record, 'notes') || undefined,
    created_at: pickString(record, 'created_at') || undefined,
    updated_at: pickString(record, 'updated_at') || undefined,
  };
}

export function normalizePaginationMeta(
  raw: unknown,
  fallbackTotal: number,
  params: JobListParams,
): {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  visible_job_types?: string[] | null;
} {
  const record = asRecord(raw);
  const page = Number(record?.page ?? params.page ?? 1) || 1;
  const limit = Number(record?.limit ?? params.limit ?? 20) || 20;
  const total = Number(record?.total ?? fallbackTotal) || fallbackTotal;
  const totalPages =
    Number(record?.totalPages ?? record?.total_pages) ||
    Math.max(1, Math.ceil(total / Math.max(limit, 1)));

  const meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    visible_job_types?: string[] | null;
  } = { page, limit, total, totalPages };

  // Present when BE returns the DB-resolved staff scope (null = admin).
  if (
    record &&
    Object.prototype.hasOwnProperty.call(record, 'visible_job_types')
  ) {
    const rawVisible = record.visible_job_types;
    if (rawVisible === null) {
      meta.visible_job_types = null;
    } else if (Array.isArray(rawVisible)) {
      meta.visible_job_types = rawVisible
        .map((v) => String(v ?? '').trim())
        .filter(Boolean);
    }
  }

  return meta;
}

function normalizeChargeSide(
  raw: Record<string, unknown> | null,
  side: 'sale' | 'cost',
): JobCharge['sale'] | undefined {
  if (!raw) return undefined;
  const bill =
    pickString(raw, 'bill_to', 'billTo', 'party_id', 'partyId') || undefined;
  const vendor =
    pickString(raw, 'vendor', 'vendor_id', 'vendorId', 'party_id', 'partyId') ||
    undefined;
  const party = asRecord(raw.party ?? raw.bill_to_party ?? raw.vendor_party);
  return {
    bill_to: side === 'sale' ? bill : undefined,
    bill_to_code:
      side === 'sale'
        ? pickString(raw, 'bill_to_code', 'billToCode') ||
          pickString(party ?? {}, 'code') ||
          undefined
        : undefined,
    bill_to_name:
      side === 'sale'
        ? pickString(raw, 'bill_to_name', 'billToName', 'party_name', 'partyName') ||
          pickString(party ?? {}, 'name') ||
          undefined
        : undefined,
    vendor: side === 'cost' ? vendor : undefined,
    vendor_code:
      side === 'cost'
        ? pickString(raw, 'vendor_code', 'vendorCode') ||
          pickString(party ?? {}, 'code') ||
          undefined
        : undefined,
    vendor_name:
      side === 'cost'
        ? pickString(raw, 'vendor_name', 'vendorName', 'party_name', 'partyName') ||
          pickString(party ?? {}, 'name') ||
          undefined
        : undefined,
    amount: num(raw.amount ?? raw.local_amount ?? raw.localAmount),
    qty: num(raw.qty ?? raw.quantity),
    amount_per_qty: num(
      raw.amount_per_qty ?? raw.amountPerQty ?? raw.unit_price ?? raw.unitPrice,
    ),
    currency:
      pickString(raw, 'currency', 'currency_code', 'currencyCode').toUpperCase() ||
      undefined,
    ex_rate: num(raw.ex_rate ?? raw.exRate ?? raw.exchange_rate ?? raw.exchangeRate),
    fcy_amount: num(raw.fcy_amount ?? raw.fcyAmount),
    local_amount: num(raw.local_amount ?? raw.localAmount ?? raw.amount),
    tax_amount: num(raw.tax_amount ?? raw.taxAmount),
    tax_group_code:
      pickString(raw, 'tax_group_code', 'taxGroupCode') || undefined,
    tax_rate_id: pickString(raw, 'tax_rate_id', 'taxRateId') || undefined,
    taxable_amount: num(raw.taxable_amount ?? raw.taxableAmount),
    dr_cr: pickString(raw, 'dr_cr', 'drCr') || undefined,
    remarks: pickString(raw, 'remarks') || undefined,
    gross_profit: num(raw.gross_profit ?? raw.grossProfit),
    editable:
      raw.editable === undefined && raw.Editable === undefined
        ? undefined
        : bool(raw.editable ?? raw.Editable, true),
    attachment_count:
      num(raw.attachment_count ?? raw.attachmentCount ?? raw.attachments_count) ??
      (Array.isArray(raw.attachments) ? raw.attachments.length : undefined),
    voucher_no:
      pickString(raw, 'voucher_no', 'voucherNo', 'voucher_number') || undefined,
    payment_status:
      pickString(
        raw,
        'payment_status',
        'paymentStatus',
        'paid_status',
        'paidStatus',
        'ar_status',
        'ap_status',
      ) || undefined,
    paid_amount: num(
      raw.paid_amount ?? raw.paidAmount ?? raw.amount_paid ?? raw.amountPaid,
    ),
    outstanding_amount: num(
      raw.outstanding_amount ??
        raw.outstandingAmount ??
        raw.balance_due ??
        raw.balanceDue ??
        raw.remaining_amount ??
        raw.remainingAmount,
    ),
    marked_paid:
      raw.marked_paid === undefined && raw.markedPaid === undefined
        ? undefined
        : bool(raw.marked_paid ?? raw.markedPaid),
  };
}

/** Prefer per-side counts; never mirror line attachment_count onto both sale and cost. */
function resolveSideAttachmentCount(
  sideView: JobCharge['sale'] | undefined,
  rootSideCount: number | undefined,
): number | undefined {
  return sideView?.attachment_count ?? rootSideCount;
}

function sideAttachCountFromRecord(
  side: Record<string, unknown> | null,
  root: Record<string, unknown>,
  prefixes: string[],
): number | undefined {
  const fromSide = side
    ? num(
        side.attachment_count ??
          side.attachmentCount ??
          side.attachments_count ??
          side.attachmentsCount,
      ) ?? (Array.isArray(side.attachments) ? side.attachments.length : undefined)
    : undefined;
  if (fromSide != null) return fromSide;
  for (const prefix of prefixes) {
    const n = num(
      root[`${prefix}_attachment_count`] ??
        root[`${prefix}AttachmentCount`] ??
        root[`${prefix}_attachments_count`] ??
        root[`${prefix}AttachmentsCount`],
    );
    if (n != null) return n;
  }
  return undefined;
}

export function normalizeJobCharge(raw: unknown): JobCharge | null {
  const r = asRecord(raw);
  if (!r) return null;
  // Preview rows from get-job-charges may use charge_id / shipment_charge_id
  const id =
    str(r.id) ||
    pickString(r, 'charge_id', 'chargeId', 'shipment_charge_id', 'shipmentChargeId');
  if (!id) return null;
  const party = asRecord(r.party);
  const chargeSec = asRecord(r.charge);
  const sale = asRecord(r.sale);
  const cost = asRecord(r.cost);
  const saleView = normalizeChargeSide(sale, 'sale');
  const costView = normalizeChargeSide(cost, 'cost');
  const saleAttachRoot = sideAttachCountFromRecord(sale, r, ['sale']);
  const costAttachRoot = sideAttachCountFromRecord(cost, r, ['cost']);
  const saleWithAttach: JobCharge['sale'] | undefined = saleView
    ? {
        ...saleView,
        attachment_count: resolveSideAttachmentCount(saleView, saleAttachRoot),
      }
    : saleAttachRoot != null
      ? { attachment_count: saleAttachRoot }
      : undefined;
  const costWithAttach: JobCharge['cost'] | undefined = costView
    ? {
        ...costView,
        attachment_count: resolveSideAttachmentCount(costView, costAttachRoot),
      }
    : costAttachRoot != null
      ? { attachment_count: costAttachRoot }
      : undefined;
  const unitFromSides =
    num(sale?.unit_price ?? sale?.unitPrice ?? sale?.amount) ??
    num(cost?.unit_price ?? cost?.unitPrice ?? cost?.amount);
  const saleAmt =
    num(r.sale_amount ?? r.saleAmount) ??
    saleView?.local_amount ??
    saleView?.amount;
  const costAmt =
    num(r.cost_amount ?? r.costAmount) ??
    costView?.local_amount ??
    costView?.amount;
  return {
    id,
    charge_code_id:
      pickString(r, 'charge_code_id', 'chargeCodeId') ||
      pickString(chargeSec ?? {}, 'charge_code_id', 'chargeCodeId'),
    charge_code:
      pickString(r, 'charge_code', 'chargeCode', 'code') ||
      pickString(chargeSec ?? {}, 'charge_code', 'chargeCode', 'code') ||
      undefined,
    charge_code_name:
      pickString(r, 'charge_code_name', 'chargeCodeName') ||
      pickString(chargeSec ?? {}, 'charge_code_name', 'chargeCodeName', 'name') ||
      undefined,
    description:
      pickString(r, 'description', 'charge', 'charge_name', 'chargeName', 'name') ||
      pickString(chargeSec ?? {}, 'description', 'name', 'charge_name', 'chargeName') ||
      '—',
    quantity:
      num(r.quantity ?? r.qty) ??
      num(chargeSec?.quantity) ??
      num(sale?.quantity) ??
      num(cost?.quantity),
    unit_price:
      num(r.unit_price ?? r.unitPrice ?? r.amount_per_unit ?? r.amountPerUnit) ??
      unitFromSides ??
      0,
    currency_code:
      pickString(r, 'currency_code', 'currencyCode', 'currency').toUpperCase() ||
      pickString(sale ?? {}, 'currency_code', 'currencyCode', 'currency').toUpperCase() ||
      pickString(cost ?? {}, 'currency_code', 'currencyCode', 'currency').toUpperCase() ||
      'AED',
    exchange_rate:
      num(r.exchange_rate ?? r.exchangeRate ?? r.ex_rate ?? r.exRate) ??
      num(sale?.exchange_rate ?? sale?.exchangeRate) ??
      num(cost?.exchange_rate ?? cost?.exchangeRate),
    tax_rate_id: pickString(r, 'tax_rate_id', 'taxRateId') || undefined,
    // Dual-sided lines can carry both sale_amount + cost_amount; don't rely on is_cost alone.
    is_cost:
      bool(r.is_cost ?? r.isCost) === true
        ? true
        : saleAmt == null && costAmt != null
          ? true
          : bool(r.is_cost ?? r.isCost),
    is_billable: bool(r.is_billable ?? r.isBillable, true),
    is_provisional: bool(
      r.is_provisional ?? r.isProvisional ?? chargeSec?.is_provisional,
    ),
    is_reimbursable: bool(
      r.is_reimbursable ?? r.isReimbursable ?? chargeSec?.is_reimbursable,
    ),
    party_id:
      pickString(r, 'party_id', 'partyId') ||
      saleWithAttach?.bill_to ||
      costWithAttach?.vendor ||
      undefined,
    party_name:
      pickString(r, 'party_name', 'partyName') ||
      pickString(party ?? {}, 'name', 'party_name') ||
      saleWithAttach?.bill_to_name ||
      costWithAttach?.vendor_name ||
      undefined,
    line_total:
      num(r.line_total ?? r.lineTotal) ?? saleAmt ?? costAmt,
    sale_amount: saleAmt,
    cost_amount: costAmt,
    line_no: num(r.line_no ?? r.lineNo),
    unit: pickString(r, 'unit') || undefined,
    pp_cc:
      pickString(r, 'pp_cc', 'ppCc', 'freight') ||
      pickString(chargeSec ?? {}, 'pp_cc', 'ppCc') ||
      undefined,
    ofd_type:
      pickString(r, 'ofd_type', 'ofdType') ||
      pickString(chargeSec ?? {}, 'ofd_type', 'ofdType') ||
      undefined,
    remarks:
      pickString(r, 'remarks') ||
      pickString(chargeSec ?? {}, 'remarks') ||
      undefined,
    sale_tax_amount:
      num(r.sale_tax_amount ?? r.saleTaxAmount) ?? saleWithAttach?.tax_amount,
    cost_tax_amount:
      num(r.cost_tax_amount ?? r.costTaxAmount) ?? costWithAttach?.tax_amount,
    sale_dr_cr:
      pickString(r, 'sale_dr_cr', 'saleDrCr') || saleWithAttach?.dr_cr || undefined,
    cost_dr_cr:
      pickString(r, 'cost_dr_cr', 'costDrCr') || costWithAttach?.dr_cr || undefined,
    gross_profit:
      num(r.gross_profit ?? r.grossProfit ?? r.gp) ??
      (saleAmt != null && costAmt != null ? saleAmt - costAmt : undefined),
    prorated_status:
      pickString(r, 'prorated_status', 'proratedStatus', 'prorate_status') || undefined,
    /** Line total only — do not use for both sale/cost paperclip badges. */
    attachment_count: num(r.attachment_count ?? r.attachmentCount) ?? undefined,
    history_count: num(r.history_count ?? r.historyCount) ?? undefined,
    sale_voucher_no:
      pickString(r, 'sale_voucher_no', 'saleVoucherNo') ||
      saleWithAttach?.voucher_no ||
      undefined,
    cost_voucher_no:
      pickString(r, 'cost_voucher_no', 'costVoucherNo') ||
      costWithAttach?.voucher_no ||
      undefined,
    sale: saleWithAttach,
    cost: costWithAttach,
  };
}

export function normalizeJobCharges(raw: unknown): JobCharge[] {
  const { items } = unwrapList(raw);
  if (items.length) {
    return items.map(normalizeJobCharge).filter((c): c is JobCharge => Boolean(c));
  }
  // Costing getTab / charges envelope often uses `charges` / `lines` (not unwrapList keys).
  const root = asRecord(unwrapEntity(raw)) ?? asRecord(raw);
  if (!root) return [];
  for (const key of [
    'charges',
    'lines',
    'items',
    'preview_charges',
    'grid',
    'sale_charges',
    'cost_charges',
  ]) {
    const nested = root[key];
    if (Array.isArray(nested) && nested.length) {
      return nested
        .map(normalizeJobCharge)
        .filter((c): c is JobCharge => Boolean(c));
    }
  }
  return [];
}

function asLineRows(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value
    .map((row) => asRecord(row))
    .filter((row): row is Record<string, unknown> => Boolean(row));
}

/** GET /jobs/:id/pnl — revenue/cost lines + totals (dual-sided costing). */
export function normalizeJobPnl(raw: unknown): JobPnl {
  const r = asRecord(unwrapEntity(raw) ?? raw) ?? {};
  const summary = asRecord(r.summary) ?? asRecord(r.totals) ?? r;
  const revenue = num(
    summary.revenue ??
      summary.total_revenue ??
      summary.totalRevenue ??
      summary.sale_total ??
      summary.saleTotal ??
      r.revenue ??
      r.total_revenue ??
      r.totalRevenue ??
      r.sale_amount ??
      r.saleAmount,
  );
  const cost = num(
    summary.cost ??
      summary.total_cost ??
      summary.totalCost ??
      summary.cost_total ??
      summary.costTotal ??
      r.cost ??
      r.total_cost ??
      r.totalCost ??
      r.cost_amount ??
      r.costAmount,
  );
  const gross_profit =
    num(
      summary.gross_profit ??
        summary.grossProfit ??
        summary.gp ??
        r.gross_profit ??
        r.grossProfit ??
        r.gp,
    ) ?? (revenue != null && cost != null ? revenue - cost : undefined);

  const revenue_lines = asLineRows(
    r.revenue_lines ?? r.revenueLines ?? r.sale_lines ?? r.saleLines,
  );
  const cost_lines = asLineRows(
    r.cost_lines ?? r.costLines ?? r.purchase_lines ?? r.purchaseLines,
  );
  let lines = asLineRows(r.lines ?? r.items ?? r.breakdown);
  if (!lines.length && (revenue_lines.length || cost_lines.length)) {
    lines = [
      ...revenue_lines.map((row) => ({ ...row, side: row.side ?? 'revenue' })),
      ...cost_lines.map((row) => ({ ...row, side: row.side ?? 'cost' })),
    ];
  }

  return {
    revenue,
    cost,
    gross_profit,
    currency_code:
      pickString(
        summary,
        'currency_code',
        'currencyCode',
        'currency',
      ).toUpperCase() ||
      pickString(r, 'currency_code', 'currencyCode', 'currency').toUpperCase() ||
      undefined,
    lines,
    revenue_lines: revenue_lines.length ? revenue_lines : undefined,
    cost_lines: cost_lines.length ? cost_lines : undefined,
  };
}

/** Frontend display heading — drop API slashes/underscores (keep route key unchanged). */
export function formatMilestoneHeading(raw: string): string {
  const s = String(raw ?? '').trim();
  if (!s) return 'Milestone';
  return s
    .replace(/[/\\|]+/g, ' ')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Business key for PATCH /jobs/:id/milestones/:milestoneKey.
 * Prefer code/name from GET list — never UUID, never the literal "undefined".
 */
export function milestoneRouteKey(m: {
  milestone_key?: string | null;
  milestone?: string | null;
  id?: string | null;
}): string {
  const candidates = [m.milestone_key, m.milestone, m.id];
  for (const raw of candidates) {
    const key = String(raw ?? '').trim();
    if (!key || key === 'undefined' || key === 'null' || key === '[object Object]') continue;
    // Backend rejects UUID path keys — skip id-shaped values when a code exists above.
    if (UUID_RE.test(key)) continue;
    return key;
  }
  return '';
}

/** True when a GET row is a real milestone (not a Track & Trace history event). */
export function isMilestoneListRow(raw: unknown): boolean {
  const r = asRecord(raw);
  if (!r) return false;
  if (r.is_custom === true || r.isCustom === true) return true;
  if (typeof r.milestone === 'string' && r.milestone.trim()) return true;
  if (pickString(r, 'milestone_key', 'milestoneKey', 'milestone_code', 'milestoneCode')) {
    return true;
  }
  // Nested milestone definition object
  if (asRecord(r.milestone) || asRecord(r.milestone_def) || asRecord(r.milestoneDef)) {
    return true;
  }
  // Pure track events use event/type without milestone fields — exclude from Actions list.
  if (pickString(r, 'event', 'event_code', 'eventCode') && !pickString(r, 'code', 'key')) {
    return false;
  }
  return Boolean(
    pickString(r, 'code', 'key', 'name', 'label', 'title') &&
      (r.planned_date != null ||
        r.plannedDate != null ||
        r.actual_date != null ||
        r.actualDate != null ||
        typeof r.is_completed === 'boolean' ||
        typeof r.isCompleted === 'boolean'),
  );
}

function milestoneIsCompleted(r: Record<string, unknown>): boolean {
  if (r.is_completed === true || r.isCompleted === true || r.completed === true) return true;
  if (r.is_completed === false || r.isCompleted === false || r.completed === false) {
    return false;
  }
  const actual =
    pickString(r, 'actual_date', 'actualDate', 'completed_at', 'completedAt') || '';
  return Boolean(actual.trim());
}

export function normalizeMilestone(raw: unknown): JobMilestone | null {
  const r = asRecord(raw);
  if (!r) return null;

  const nested =
    asRecord(r.milestone) ||
    asRecord(r.milestone_def) ||
    asRecord(r.milestoneDef) ||
    asRecord(r.milestone_type) ||
    asRecord(r.milestoneType);

  // Prefer explicit code fields (path key), then human name/label.
  // Do NOT treat track `event` / `type` as milestone codes — that hid customs
  // and marked history rows as completed in the Actions list.
  const code =
    pickString(
      r,
      'milestone_key',
      'milestoneKey',
      'milestone_code',
      'milestoneCode',
      'code',
      'key',
    ) ||
    (nested
      ? pickString(
          nested,
          'milestone_key',
          'milestoneKey',
          'milestone_code',
          'milestoneCode',
          'code',
          'key',
          'name',
        )
      : '');

  const name =
    pickString(
      r,
      'milestone_name',
      'milestoneName',
      'name',
      'label',
      'title',
      'display_name',
      'displayName',
    ) ||
    (nested ? pickString(nested, 'name', 'label', 'title', 'display_name', 'displayName') : '');

  // If `milestone` was a plain string it wins as code fallback (and display when no label).
  const milestoneScalar =
    typeof r.milestone === 'string' || typeof r.milestone === 'number'
      ? String(r.milestone).trim()
      : '';

  const milestone_key = code || milestoneScalar || '';
  const milestone = name || milestoneScalar || milestone_key;
  if (!milestone && !milestone_key) return null;

  const id = str(r.id) || milestone_key || milestone;
  const actual_date =
    pickString(r, 'actual_date', 'actualDate') || undefined;
  const completed_at =
    pickString(r, 'completed_at', 'completedAt') || undefined;
  return {
    id,
    milestone: milestone || milestone_key,
    milestone_key: milestone_key || milestone || undefined,
    planned_date: pickString(r, 'planned_date', 'plannedDate') || undefined,
    actual_date,
    completed_at,
    description:
      pickString(
        r,
        'description',
        'milestone_description',
        'milestoneDescription',
        'customer_description',
        'customerDescription',
        'notes',
        'remark',
        'remarks',
      ) || undefined,
    is_completed: milestoneIsCompleted(r),
    notes: pickString(r, 'notes', 'description') || undefined,
  };
}

export function normalizeMilestones(raw: unknown): JobMilestone[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeMilestone).filter((m): m is JobMilestone => Boolean(m));
}

function milestoneCacheKey(m: Pick<JobMilestone, 'id' | 'milestone' | 'milestone_key'>): string {
  return String(m.milestone_key || m.milestone || m.id)
    .trim()
    .toUpperCase();
}

/**
 * Soft-merge milestone lists so custom rows seeded after POST are not wiped when
 * GET omits them (or a remount refetch races the optimistic cache).
 * First list wins on conflicting keys; later lists only fill missing keys.
 */
export function mergeMilestoneLists(
  ...lists: Array<JobMilestone[] | undefined | null>
): JobMilestone[] {
  const byKey = new Map<string, JobMilestone>();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const m of list) {
      const key = milestoneCacheKey(m);
      if (!key) continue;
      const prev = byKey.get(key);
      if (!prev) {
        byKey.set(key, m);
        continue;
      }
      // Same key: keep first identity, fill any empty fields from later copies.
      byKey.set(key, {
        id: prev.id || m.id,
        milestone: prev.milestone || m.milestone,
        milestone_key: prev.milestone_key || m.milestone_key,
        description: prev.description || m.description,
        notes: prev.notes || m.notes,
        planned_date: prev.planned_date || m.planned_date,
        actual_date: prev.actual_date || m.actual_date,
        completed_at: prev.completed_at || m.completed_at,
        is_completed:
          prev.is_completed === false || m.is_completed === false
            ? Boolean(prev.actual_date || prev.completed_at || m.actual_date || m.completed_at)
            : Boolean(
                prev.is_completed ||
                  m.is_completed ||
                  prev.actual_date ||
                  prev.completed_at ||
                  m.actual_date ||
                  m.completed_at,
              ),
      });
    }
  }
  return [...byKey.values()];
}

function normalizeNote(raw: unknown): JobNote | null {
  const r = asRecord(raw);
  if (!r || !r.id) return null;
  return {
    id: str(r.id),
    note: pickString(r, 'note', 'content'),
    created_at: pickString(r, 'created_at', 'createdAt') || undefined,
    updated_at: pickString(r, 'updated_at', 'updatedAt') || undefined,
  };
}

function pickRelationName(value: unknown): string | undefined {
  const nested = asRecord(value);
  if (!nested) return undefined;
  const code = pickString(nested, 'code', 'party_code', 'partyCode');
  const name =
    pickString(nested, 'name', 'full_name', 'fullName', 'company_name', 'companyName', 'party_name', 'partyName', 'display_name', 'displayName') ||
    '';
  if (code && name) return `${code} — ${name}`;
  if (name) return name;
  return code || undefined;
}

function pickJobScheduleDates(
  r: Record<string, unknown>,
  air: Record<string, unknown> | null,
  sea: Record<string, unknown> | null,
  seaLcl: Record<string, unknown> | null,
): { etd?: string; eta?: string } {
  const etd =
    pickString(r, 'etd', 'ETD') ||
    pickString(sea ?? {}, 'etd') ||
    pickString(seaLcl ?? {}, 'etd') ||
    pickString(air ?? {}, 'flight_date', 'flightDate') ||
    '';
  const eta =
    pickString(r, 'eta', 'ETA') ||
    pickString(sea ?? {}, 'eta') ||
    pickString(seaLcl ?? {}, 'eta') ||
    '';
  return {
    etd: etd ? etd.slice(0, 10) : undefined,
    eta: eta ? eta.slice(0, 10) : undefined,
  };
}

export function normalizeJob(raw: unknown): Job | null {
  const r = asRecord(unwrapEntity(raw));
  const jobId =
    (r && (pickString(r, 'id', 'job_id', 'jobId') || str(r.id))) || '';
  if (!r || !jobId) return null;

  const chargesRaw = r.charges ?? r.charge_lines;
  const milestonesRaw = r.milestones;
  const notesRaw = r.notes_list ?? r.job_notes ?? r.notes;
  const houseRaw = r.house_jobs ?? r.houseJobs;

  const charges = Array.isArray(chargesRaw)
    ? chargesRaw.map(normalizeJobCharge).filter((c): c is JobCharge => Boolean(c))
    : undefined;
  const milestones = Array.isArray(milestonesRaw)
    ? milestonesRaw.map(normalizeMilestone).filter((m): m is JobMilestone => Boolean(m))
    : undefined;
  const notesList = Array.isArray(notesRaw)
    ? notesRaw.map(normalizeNote).filter((n): n is JobNote => Boolean(n))
    : undefined;
  const houseJobs = Array.isArray(houseRaw)
    ? houseRaw.map(normalizeJob).filter((j): j is Job => Boolean(j))
    : undefined;

  const containersMerged = (() => {
    const merged = [
      ...normalizeJobContainers(r.containers),
      ...normalizeJobContainers(r.actual_container ?? r.actualContainer ?? r.actual_containers),
      ...normalizeJobContainers(r.planned_container ?? r.plannedContainer ?? r.planned_containers),
    ];
    if (!merged.length) return undefined;
    const seen = new Set<string>();
    return merged.filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  })();
  const containerDisplay = pickJobContainerDisplay(containersMerged);

  const air = asRecord(r.air_details ?? r.airDetails);
  const sea = asRecord(r.sea_fcl_details ?? r.seaFclDetails);
  const seaLcl = asRecord(r.sea_lcl_details ?? r.seaLclDetails);
  const courier = asRecord(r.courier_details ?? r.courierDetails);
  const land = asRecord(r.land_details ?? r.landDetails);
  const road = asRecord(r.road_freight_details ?? r.roadFreightDetails);
  const schedule = pickJobScheduleDates(r, air, sea, seaLcl);

  const jobNumber =
    pickString(r, 'job_number', 'jobNumber', 'job_no', 'jobNo') || undefined;
  let jobType = canonicalizeJobType(pickString(r, 'job_type', 'jobType'), 'AIR_EXPORT');
  // Prefer mid-code from job number when type is missing / wrongly defaulted to AIR_EXPORT.
  // Otherwise staff Active shipments / dept filters drop Sea Export (FE) rows as "air".
  {
    const fromNumber = (() => {
      const n = String(jobNumber ?? '')
        .trim()
        .toUpperCase();
      if (!n) return undefined;
      if (n.includes('/FI/') || n.includes('-FI-')) return 'SEA_FCL_IMPORT' as const;
      if (n.includes('/FE/') || n.includes('-FE-')) return 'SEA_FCL_EXPORT' as const;
      if (n.includes('/LI/') || n.includes('-LI-')) return 'SEA_LCL_IMPORT' as const;
      if (n.includes('/LE/') || n.includes('-LE-')) return 'SEA_LCL_EXPORT' as const;
      if (n.includes('/AE/') || n.includes('-AE-')) return 'AIR_EXPORT' as const;
      if (n.includes('/AI/') || n.includes('-AI-')) return 'AIR_IMPORT' as const;
      if (n.includes('/RF/') || n.includes('-RF-')) return 'ROAD_FREIGHT' as const;
      if (n.includes('/CC/') || n.includes('-CC-')) return 'CUSTOMS_CLEARANCE' as const;
      if (n.includes('/NV/') || n.includes('-NV-')) return 'NVOCC_EXPORT' as const;
      if (n.includes('/CR/') || n.includes('-CR-')) return 'COURIER' as const;
      return undefined;
    })();
    if (fromNumber && (jobType === 'AIR_EXPORT' || !pickString(r, 'job_type', 'jobType'))) {
      jobType = fromNumber;
    } else if (fromNumber && fromNumber !== jobType) {
      jobType = fromNumber;
    }
  }
  // Some convert paths store ROAD under land-ish labels but still attach road_freight_details.
  if (
    road &&
    Object.keys(road).length > 0 &&
    (jobType === 'LAND' || jobType === 'AIR_EXPORT' || jobType === 'SERVICE_JOB')
  ) {
    jobType = 'ROAD_FREIGHT';
  }

  return {
    id: jobId,
    job_number: jobNumber,
    job_type: jobType,
    status: (() => {
      const rawStatus = (pickString(r, 'status') || 'ENQUIRY').trim().toUpperCase().replace(/\s+/g, '_');
      // Common aliases from BE / imports
      if (rawStatus === 'BOOKED' || rawStatus === 'BOOKING') return 'BOOKING_CONFIRMED' as JobStatus;
      if (rawStatus === 'INTRANSIT' || rawStatus === 'IN-TRANSIT') return 'IN_PROGRESS' as JobStatus;
      if (rawStatus === 'DOCS' || rawStatus === 'DOCUMENTATION') return 'DOCS_PENDING' as JobStatus;
      if (rawStatus === 'CUSTOMS' || rawStatus === 'CUSTOMS_HOLD') return 'CUSTOMS_CLEARANCE' as JobStatus;
      if (rawStatus === 'HOLD') return 'ON_HOLD' as JobStatus;
      return rawStatus as JobStatus;
    })(),
    status_code: pickString(r, 'status_code', 'statusCode') || undefined,
    status_label: pickString(r, 'status_label', 'statusLabel') || undefined,
    company_id: pickString(r, 'company_id', 'companyId') || undefined,
    branch_id: pickString(r, 'branch_id', 'branchId') || undefined,
    department_id: pickString(r, 'department_id', 'departmentId') || undefined,
    parent_job_id: pickString(r, 'parent_job_id', 'parentJobId') || undefined,
    quotation_id:
      pickString(r, 'quotation_id', 'quotationId', 'source_quotation_id', 'sourceQuotationId') ||
      pickString(asRecord(r.quotation) ?? {}, 'id') ||
      undefined,
    quotation_number:
      pickString(r, 'quotation_number', 'quotationNumber', 'quote_no', 'quoteNo') ||
      pickString(
        asRecord(r.quotation) ?? {},
        'quotation_number',
        'quotationNumber',
        'quote_no',
        'quoteNo',
        'number',
        'reference',
      ) ||
      undefined,
    shipment_id:
      pickString(r, 'shipment_id', 'shipmentId', 'source_shipment_id', 'sourceShipmentId') ||
      pickString(asRecord(r.shipment) ?? {}, 'id') ||
      undefined,
    shipment_number:
      pickString(r, 'shipment_number', 'shipmentNumber', 'shipment_no', 'shipmentNo') ||
      pickString(
        asRecord(r.shipment) ?? {},
        'shipment_number',
        'shipmentNumber',
        'shipment_no',
        'shipmentNo',
        'number',
        'reference',
      ) ||
      undefined,
    enquiry_id:
      pickString(
        r,
        'enquiry_id',
        'enquiryId',
        'crm_enquiry_id',
        'crmEnquiryId',
        'source_enquiry_id',
        'sourceEnquiryId',
      ) ||
      pickString(asRecord(r.enquiry) ?? {}, 'id') ||
      undefined,
    enquiry_number:
      pickString(r, 'enquiry_number', 'enquiryNumber', 'enquiry_no', 'enquiryNo') ||
      pickString(
        asRecord(r.enquiry) ?? {},
        'enquiry_number',
        'enquiryNumber',
        'enquiry_no',
        'enquiryNo',
        'number',
        'reference',
      ) ||
      undefined,
    currency_code:
      pickString(r, 'currency_code', 'currencyCode', 'currency')?.toUpperCase() || undefined,
    shipper_id: pickString(r, 'shipper_id', 'shipperId'),
    shipper_name:
      pickString(r, 'shipper_name', 'shipperName') ||
      pickRelationName(r.shipper ?? r.shipper_party ?? r.shipperParty) ||
      undefined,
    client_id:
      pickString(r, 'client_id', 'clientId', 'customer_id', 'customerId') ||
      pickString(
        asRecord(r.client ?? r.customer ?? r.client_party ?? r.clientParty) ?? {},
        'id',
      ) ||
      undefined,
    client_name:
      pickString(r, 'client_name', 'clientName', 'customer_name', 'customerName') ||
      pickRelationName(
        r.client ?? r.customer ?? r.client_party ?? r.clientParty,
      ) ||
      undefined,
    consignee_id: pickString(r, 'consignee_id', 'consigneeId') || undefined,
    consignee_name:
      pickString(r, 'consignee_name', 'consigneeName') ||
      pickRelationName(r.consignee ?? r.consignee_party ?? r.consigneeParty) ||
      undefined,
    billing_party_id: pickString(r, 'billing_party_id', 'billingPartyId') || undefined,
    billing_party_name:
      pickString(r, 'billing_party_name', 'billingPartyName') ||
      pickRelationName(r.billing_party ?? r.billingParty) ||
      undefined,
    agent_id: pickString(r, 'agent_id', 'agentId') || undefined,
    agent_name:
      pickString(r, 'agent_name', 'agentName') ||
      pickRelationName(r.agent ?? r.agent_party ?? r.agentParty) ||
      undefined,
    salesperson_id: pickString(r, 'salesperson_id', 'salespersonId') || undefined,
    salesperson_name:
      pickString(r, 'salesperson_name', 'salespersonName') ||
      pickRelationName(r.salesperson ?? r.sales_person ?? r.salesPerson) ||
      undefined,
    branch_name:
      pickString(r, 'branch_name', 'branchName') || pickRelationName(r.branch) || undefined,
    company_name:
      pickString(r, 'company_name', 'companyName') || pickRelationName(r.company) || undefined,
    department_name:
      pickString(r, 'department_name', 'departmentName') ||
      pickRelationName(r.department) ||
      undefined,
    ops_user_id: pickString(r, 'ops_user_id', 'opsUserId') || undefined,
    ops_user_name:
      pickString(r, 'ops_user_name', 'opsUserName') ||
      pickRelationName(r.ops_user ?? r.opsUser) ||
      undefined,
    created_by:
      pickString(r, 'created_by', 'createdBy') ||
      pickString(asRecord(r.created_by_user ?? r.createdByUser) ?? {}, 'id') ||
      undefined,
    origin_port_id: pickString(r, 'origin_port_id', 'originPortId') || undefined,
    dest_port_id: pickString(r, 'dest_port_id', 'destPortId') || undefined,
    origin_port_code:
      pickString(r, 'origin_port_code', 'originPortCode', 'origin_port_name', 'originPortName') ||
      pickPortDisplay(r.origin_port ?? r.originPort) ||
      pickPortDisplay(sea?.port_of_loading ?? sea?.portOfLoading) ||
      pickPortDisplay(seaLcl?.port_of_loading ?? seaLcl?.portOfLoading) ||
      pickPortDisplay(air?.origin_airport ?? air?.originAirport) ||
      pickPortCode(r.origin_port ?? r.originPort) ||
      undefined,
    dest_port_code:
      pickString(r, 'dest_port_code', 'destPortCode', 'dest_port_name', 'destPortName') ||
      pickPortDisplay(r.dest_port ?? r.destPort) ||
      pickPortDisplay(sea?.port_of_discharge ?? sea?.portOfDischarge) ||
      pickPortDisplay(seaLcl?.port_of_discharge ?? seaLcl?.portOfDischarge) ||
      pickPortDisplay(air?.dest_airport ?? air?.destAirport) ||
      pickPortCode(r.dest_port ?? r.destPort) ||
      undefined,
    commodity: pickString(r, 'commodity') || undefined,
    commodity_description:
      pickString(r, 'commodity_description', 'commodityDescription') || undefined,
    freight_payable_at:
      pickString(r, 'freight_payable_at', 'freightPayableAt', 'payable_at', 'payableAt') ||
      undefined,
    chargeable_units: num(
      r.chargeable_units ?? r.chargeableUnits ?? r.chargeable_unit ?? r.chargeableUnit,
    ),
    hs_code: pickString(r, 'hs_code', 'hsCode') || undefined,
    job_date: pickString(r, 'job_date', 'jobDate') || undefined,
    client_reference_no:
      pickString(r, 'client_reference_no', 'clientReferenceNo', 'po_number', 'poNumber') ||
      undefined,
    client_reference_type:
      pickString(r, 'client_reference_type', 'clientReferenceType', 'reference_type') ||
      undefined,
    actions: normalizeJobActions(r.actions),
    view_mode:
      pickString(r, 'view_mode', 'viewMode') ||
      pickString(asRecord(r.actions) ?? {}, 'view_mode', 'viewMode') ||
      undefined,
    transport_mode:
      pickString(r, 'transport_mode', 'transportMode') ||
      pickString(asRecord(r.actions) ?? {}, 'transport_mode', 'transportMode') ||
      undefined,
    path_hints: normalizePathHints(r.path_hints ?? r.pathHints),
    ops_continuum: (() => {
      const rec = asRecord(r.ops_continuum ?? r.opsContinuum);
      return rec && Object.keys(rec).length ? rec : undefined;
    })(),
    tabs: normalizeJobTabs(r.tabs),
    gross_weight: num(r.gross_weight ?? r.grossWeight),
    chargeable_weight: num(r.chargeable_weight ?? r.chargeableWeight),
    volume_cbm: num(r.volume_cbm ?? r.volumeCbm),
    pieces: num(r.pieces),
    container_type_id: pickString(r, 'container_type_id', 'containerTypeId') || undefined,
    container_count: num(r.container_count ?? r.containerCount),
    incoterms: pickString(r, 'incoterms') || undefined,
    is_dg: bool(r.is_dg ?? r.isDg),
    dg_class: pickString(r, 'dg_class', 'dgClass') || undefined,
    notes: pickString(r, 'notes') || undefined,
    customer_remarks: pickString(r, 'customer_remarks', 'customerRemarks') || undefined,
    tags: Array.isArray(r.tags) ? r.tags.map(String) : undefined,
    barcode:
      pickString(r, 'barcode', 'barcode_value', 'barcodeValue', 'barcode_code', 'barcodeCode') ||
      undefined,
    barcode_value:
      pickString(r, 'barcode_value', 'barcodeValue', 'barcode', 'barcode_code', 'barcodeCode') ||
      undefined,
    etd: schedule.etd,
    eta: schedule.eta,
    hold_reason:
      pickString(r, 'hold_reason', 'holdReason', 'stop_reason', 'stopReason') ||
      (String(r.status ?? '').toUpperCase() === 'ON_HOLD'
        ? pickString(r, 'reason') || undefined
        : undefined),
    held_at: pickString(r, 'held_at', 'heldAt', 'stopped_at', 'stoppedAt') || undefined,
    expected_release_at:
      pickString(r, 'expected_release_at', 'expectedReleaseAt', 'expected_release_date') ||
      undefined,
    resume_reason: pickString(r, 'resume_reason', 'resumeReason') || undefined,
    resumed_at: pickString(r, 'resumed_at', 'resumedAt') || undefined,
    close_reason:
      pickString(r, 'close_reason', 'closeReason', 'closure_reason', 'closureReason') ||
      (String(r.status ?? '').toUpperCase() === 'CLOSED'
        ? pickString(r, 'reason') || undefined
        : undefined),
    closed_at: pickString(r, 'closed_at', 'closedAt') || undefined,
    cancel_reason:
      pickString(
        r,
        'cancel_reason',
        'cancelReason',
        'cancellation_reason',
        'cancellationReason',
      ) ||
      (String(r.status ?? '').toUpperCase() === 'CANCELLED'
        ? pickString(r, 'reason') || undefined
        : undefined),
    cancelled_at: pickString(r, 'cancelled_at', 'cancelledAt') || undefined,
    // Do not fall back to MBL/HBL — that made dashboard BL === MBL.
    bl_number: pickString(r, 'bl_number', 'blNumber') || undefined,
    has_sale_invoice:
      r.has_sale_invoice === true ||
      r.hasSaleInvoice === true ||
      r.has_sales_invoice === true ||
      r.hasSalesInvoice === true
        ? true
        : r.has_sale_invoice === false ||
            r.hasSaleInvoice === false ||
            r.has_sales_invoice === false ||
            r.hasSalesInvoice === false
          ? false
          : undefined,
    has_purchase_invoice:
      r.has_purchase_invoice === true ||
      r.hasPurchaseInvoice === true ||
      r.has_purchase_invoices === true ||
      r.hasPurchaseInvoices === true
        ? true
        : r.has_purchase_invoice === false ||
            r.hasPurchaseInvoice === false ||
            r.has_purchase_invoices === false ||
            r.hasPurchaseInvoices === false
          ? false
          : undefined,
    sale_invoice_status:
      pickString(
        r,
        'sale_invoice_status',
        'saleInvoiceStatus',
        'primary_sale_invoice_status',
        'primarySaleInvoiceStatus',
      ) || undefined,
    purchase_invoice_status:
      pickString(
        r,
        'purchase_invoice_status',
        'purchaseInvoiceStatus',
        'primary_purchase_invoice_status',
        'primaryPurchaseInvoiceStatus',
      ) || undefined,
    rotation_number: pickString(r, 'rotation_number', 'rotationNumber') || undefined,
    location_terminal:
      pickString(
        r,
        'location_terminal',
        'locationTerminal',
        'terminal',
        'location',
      ) || undefined,
    primary_container_number:
      pickString(
        r,
        'primary_container_number',
        'primaryContainerNumber',
        'container_number',
        'containerNumber',
      ) ||
      containerDisplay?.number ||
      undefined,
    primary_container_status:
      pickString(
        r,
        'primary_container_status',
        'primaryContainerStatus',
        'container_status',
        'containerStatus',
      ) ||
      containerDisplay?.status ||
      undefined,
    primary_container_status_code:
      pickString(
        r,
        'primary_container_status_code',
        'primaryContainerStatusCode',
        'container_status_code',
        'containerStatusCode',
      ) ||
      containerDisplay?.status ||
      undefined,
    edi_company_code:
      pickString(r, 'edi_company_code', 'ediCompanyCode', 'company_code', 'companyCode') ||
      undefined,
    vessel_name:
      pickString(r, 'vessel_name', 'vesselName') ||
      pickString(sea ?? {}, 'vessel_name', 'vesselName') ||
      pickString(seaLcl ?? {}, 'vessel_name', 'vesselName') ||
      undefined,
    vessel_number: pickString(r, 'vessel_number', 'vesselNumber') || undefined,
    voyage_number:
      pickString(r, 'voyage_number', 'voyageNumber') ||
      pickString(sea ?? {}, 'voyage_number', 'voyageNumber') ||
      pickString(seaLcl ?? {}, 'voyage_number', 'voyageNumber') ||
      undefined,
    line_code: pickString(r, 'line_code', 'lineCode') || undefined,
    line_no: pickString(r, 'line_no', 'lineNo') || undefined,
    company_code: pickString(r, 'company_code', 'companyCode') || undefined,
    draft_bl_customer_comment:
      pickString(r, 'draft_bl_customer_comment', 'draftBlCustomerComment') ||
      pickString(
        asRecord(r.nvocc_details) ?? asRecord(r.nvoccDetails) ?? {},
        'draft_bl_customer_comment',
        'draftBlCustomerComment',
      ) ||
      pickString(
        asRecord(r.sea_fcl_details) ?? asRecord(r.seaFclDetails) ?? {},
        'draft_bl_customer_comment',
        'draftBlCustomerComment',
      ) ||
      pickString(
        asRecord(r.sea_lcl_details) ?? asRecord(r.seaLclDetails) ?? {},
        'draft_bl_customer_comment',
        'draftBlCustomerComment',
      ) ||
      pickString(
        asRecord(r.draft_bl_request) ??
          asRecord(r.draftBlRequest) ??
          asRecord(r.request_draft_bl) ??
          {},
        'comment',
        'customer_comment',
        'customerComment',
      ) ||
      undefined,
    port_token_form:
      asRecord(
        r.port_token_form ??
          r.portTokenForm ??
          asRecord(r.nvocc_details)?.port_token_form ??
          asRecord(r.nvoccDetails)?.port_token_form,
      ) ?? undefined,
    created_at: pickString(r, 'created_at', 'createdAt') || undefined,
    updated_at: pickString(r, 'updated_at', 'updatedAt') || undefined,
    air_details:
      air ||
      pickString(r, 'mawb_number', 'mawbNumber', 'hawb_number', 'hawbNumber')
        ? {
            airline_id:
              pickString(air ?? {}, 'airline_id', 'airlineId') || undefined,
            origin_airport_id:
              pickString(air ?? {}, 'origin_airport_id', 'originAirportId') || undefined,
            dest_airport_id:
              pickString(air ?? {}, 'dest_airport_id', 'destAirportId') || undefined,
            hawb_number:
              pickString(air ?? {}, 'hawb_number', 'hawbNumber') ||
              pickString(r, 'hawb_number', 'hawbNumber') ||
              undefined,
            mawb_number:
              pickString(air ?? {}, 'mawb_number', 'mawbNumber') ||
              pickString(r, 'mawb_number', 'mawbNumber') ||
              undefined,
            flight_number:
              pickString(air ?? {}, 'flight_number', 'flightNumber') ||
              pickString(r, 'flight_number', 'flightNumber') ||
              undefined,
            flight_status:
              pickString(air ?? {}, 'flight_status', 'flightStatus') || undefined,
            flight_date: pickString(air ?? {}, 'flight_date', 'flightDate') || undefined,
            shipment_date:
              pickString(air ?? {}, 'shipment_date', 'shipmentDate') || undefined,
            pallet_count: num(air?.pallet_count ?? air?.palletCount),
            dimensions: num(air?.dimensions ?? air?.volume_cbm ?? air?.volumeCbm),
            weight: num(air?.weight ?? air?.gross_weight_kg ?? air?.grossWeightKg),
            screened: air ? bool(air.screened) : undefined,
            screening_ref:
              pickString(air ?? {}, 'screening_ref', 'screeningRef') || undefined,
            awb_type: pickString(air ?? {}, 'awb_type', 'awbType') || undefined,
            freight_type: pickString(air ?? {}, 'freight_type', 'freightType') || undefined,
            conversion_factor: num(air?.conversion_factor ?? air?.conversionFactor),
          }
        : undefined,
    sea_fcl_details: sea
      ? {
          shipping_line_id: pickString(sea, 'shipping_line_id', 'shippingLineId') || undefined,
          vessel_id: pickString(sea, 'vessel_id', 'vesselId') || undefined,
          voyage_number: pickString(sea, 'voyage_number', 'voyageNumber') || undefined,
          shipping_line_name:
            pickString(sea, 'shipping_line_name', 'shippingLineName') ||
            pickRelationName(sea.shipping_line ?? sea.shippingLine) ||
            undefined,
          vessel_name:
            pickString(sea, 'vessel_name', 'vesselName') ||
            pickRelationName(sea.vessel) ||
            undefined,
          booking_number:
            pickString(sea, 'booking_number', 'bookingNumber', 'booking_reference', 'bookingReference') ||
            undefined,
          carrier_booking_ref:
            pickString(sea, 'carrier_booking_ref', 'carrierBookingRef') || undefined,
          hbl_number:
            pickString(sea, 'hbl_number', 'hblNumber') ||
            pickString(r, 'hbl_number', 'hblNumber') ||
            undefined,
          mbl_number:
            pickString(sea, 'mbl_number', 'mblNumber') ||
            pickString(r, 'mbl_number', 'mblNumber') ||
            undefined,
          place_of_receipt: pickString(sea, 'place_of_receipt', 'placeOfReceipt') || undefined,
          place_of_delivery: pickString(sea, 'place_of_delivery', 'placeOfDelivery') || undefined,
          etd: pickString(sea, 'etd') || undefined,
          eta: pickString(sea, 'eta') || undefined,
          actual_eta: pickString(sea, 'actual_eta', 'actualEta') || undefined,
          incoterms: pickString(sea, 'incoterms') || undefined,
          stuffing_location: pickString(sea, 'stuffing_location', 'stuffingLocation') || undefined,
          stuffing_date: pickString(sea, 'stuffing_date', 'stuffingDate') || undefined,
          si_cutoff: pickString(sea, 'si_cutoff', 'siCutoff') || undefined,
          vgm_cutoff: pickString(sea, 'vgm_cutoff', 'vgmCutoff') || undefined,
          cy_cutoff: pickString(sea, 'cy_cutoff', 'cyCutoff') || undefined,
          si_submitted_at: pickString(sea, 'si_submitted_at', 'siSubmittedAt') || undefined,
          si_version: num(sea.si_version ?? sea.siVersion),
          vgm_submitted_at: pickString(sea, 'vgm_submitted_at', 'vgmSubmittedAt') || undefined,
          vgm_method: pickString(sea, 'vgm_method', 'vgmMethod') || undefined,
          port_of_loading_id: pickString(sea, 'port_of_loading_id', 'portOfLoadingId') || undefined,
          port_of_discharge_id:
            pickString(sea, 'port_of_discharge_id', 'portOfDischargeId') || undefined,
          bl_type: pickString(sea, 'bl_type', 'blType') || undefined,
          freight_terms: pickString(sea, 'freight_terms', 'freightTerms') || undefined,
          transhipment_port: pickString(sea, 'transhipment_port', 'transhipmentPort') || undefined,
          sailed_at: pickString(sea, 'sailed_at', 'sailedAt') || undefined,
          mbl_number_from_line:
            pickString(sea, 'mbl_number_from_line', 'mblNumberFromLine') || undefined,
          hbl_number_from_agent:
            pickString(sea, 'hbl_number_from_agent', 'hblNumberFromAgent') || undefined,
          customs_entry_number:
            pickString(sea, 'customs_entry_number', 'customsEntryNumber') || undefined,
          customs_examination_details:
            pickString(sea, 'customs_examination_details', 'customsExaminationDetails') ||
            undefined,
          customs_duty_amount: num(sea.customs_duty_amount ?? sea.customsDutyAmount),
          customs_tax_amount: num(sea.customs_tax_amount ?? sea.customsTaxAmount),
          customs_clearance_date:
            pickString(sea, 'customs_clearance_date', 'customsClearanceDate') || undefined,
          customs_status: pickString(sea, 'customs_status', 'customsStatus') || undefined,
          customs_broker_id: pickString(sea, 'customs_broker_id', 'customsBrokerId') || undefined,
          linked_export_job_id:
            pickString(sea, 'linked_export_job_id', 'linkedExportJobId') || undefined,
          cfs_storage_rate_per_day: num(
            sea.cfs_storage_rate_per_day ?? sea.cfsStorageRatePerDay,
          ),
          cfs_storage_start_date:
            pickString(sea, 'cfs_storage_start_date', 'cfsStorageStartDate') || undefined,
        }
      : undefined,
    sea_lcl_details: seaLcl
      ? {
          shipping_line_id: pickString(seaLcl, 'shipping_line_id', 'shippingLineId') || undefined,
          vessel_id: pickString(seaLcl, 'vessel_id', 'vesselId') || undefined,
          voyage_number: pickString(seaLcl, 'voyage_number', 'voyageNumber') || undefined,
          vessel_name:
            pickString(seaLcl, 'vessel_name', 'vesselName') ||
            pickRelationName(seaLcl.vessel) ||
            undefined,
          booking_number: pickString(seaLcl, 'booking_number', 'bookingNumber') || undefined,
          carrier_booking_ref:
            pickString(seaLcl, 'carrier_booking_ref', 'carrierBookingRef') || undefined,
          hbl_number:
            pickString(seaLcl, 'hbl_number', 'hblNumber') ||
            pickString(r, 'hbl_number', 'hblNumber') ||
            undefined,
          mbl_number:
            pickString(seaLcl, 'mbl_number', 'mblNumber') ||
            pickString(r, 'mbl_number', 'mblNumber') ||
            undefined,
          place_of_receipt:
            pickString(seaLcl, 'place_of_receipt', 'placeOfReceipt') || undefined,
          place_of_delivery:
            pickString(seaLcl, 'place_of_delivery', 'placeOfDelivery') || undefined,
          etd: pickString(seaLcl, 'etd') || undefined,
          eta: pickString(seaLcl, 'eta') || undefined,
          actual_eta: pickString(seaLcl, 'actual_eta', 'actualEta') || undefined,
          incoterms: pickString(seaLcl, 'incoterms') || undefined,
          freight_terms: pickString(seaLcl, 'freight_terms', 'freightTerms') || undefined,
          bl_type: pickString(seaLcl, 'bl_type', 'blType') || undefined,
          port_of_loading_id:
            pickString(seaLcl, 'port_of_loading_id', 'portOfLoadingId') || undefined,
          port_of_discharge_id:
            pickString(seaLcl, 'port_of_discharge_id', 'portOfDischargeId') || undefined,
          transhipment_port:
            pickString(seaLcl, 'transhipment_port', 'transhipmentPort') || undefined,
          sailed_at: pickString(seaLcl, 'sailed_at', 'sailedAt') || undefined,
          si_cutoff: pickString(seaLcl, 'si_cutoff', 'siCutoff') || undefined,
          si_submitted_at: pickString(seaLcl, 'si_submitted_at', 'siSubmittedAt') || undefined,
          si_version: num(seaLcl.si_version ?? seaLcl.siVersion),
          consolidation_number:
            pickString(seaLcl, 'consolidation_number', 'consolidationNumber') || undefined,
          cfs_warehouse_id: pickString(seaLcl, 'cfs_warehouse_id', 'cfsWarehouseId') || undefined,
          cfs_storage_free_days: num(seaLcl.cfs_storage_free_days ?? seaLcl.cfsStorageFreeDays),
          cfs_storage_rate_per_day: num(
            seaLcl.cfs_storage_rate_per_day ?? seaLcl.cfsStorageRatePerDay,
          ),
          cfs_storage_start_date:
            pickString(seaLcl, 'cfs_storage_start_date', 'cfsStorageStartDate') || undefined,
          storage_rate_basis:
            pickString(seaLcl, 'storage_rate_basis', 'storageRateBasis') || undefined,
          wms_storage_charge_id:
            pickString(seaLcl, 'wms_storage_charge_id', 'wmsStorageChargeId') || undefined,
          customs_broker_id:
            pickString(seaLcl, 'customs_broker_id', 'customsBrokerId') || undefined,
          customs_entry_number:
            pickString(seaLcl, 'customs_entry_number', 'customsEntryNumber') || undefined,
          customs_examination_details:
            pickString(seaLcl, 'customs_examination_details', 'customsExaminationDetails') ||
            undefined,
          customs_duty_amount: num(seaLcl.customs_duty_amount ?? seaLcl.customsDutyAmount),
          customs_tax_amount: num(seaLcl.customs_tax_amount ?? seaLcl.customsTaxAmount),
          customs_clearance_date:
            pickString(seaLcl, 'customs_clearance_date', 'customsClearanceDate') || undefined,
          customs_status: pickString(seaLcl, 'customs_status', 'customsStatus') || undefined,
          linked_export_job_id:
            pickString(seaLcl, 'linked_export_job_id', 'linkedExportJobId') || undefined,
        }
      : undefined,
    service_job_details: (() => {
      const srv = asRecord(r.service_job_details ?? r.serviceJobDetails ?? r.service_details);
      if (!srv) return undefined;
      const tasksRaw = srv.warehouse_tasks ?? srv.warehouseTasks;
      const warehouse_tasks = Array.isArray(tasksRaw)
        ? tasksRaw.map((t) => String(t).trim()).filter(Boolean)
        : undefined;
      return {
        service_category: pickString(srv, 'service_category', 'serviceCategory', 'category'),
        job_date: pickString(srv, 'job_date', 'jobDate'),
        linked_freight_job_id: pickString(
          srv,
          'linked_freight_job_id',
          'linkedFreightJobId',
          'linked_job_id',
        ),
        clearance_type: pickString(srv, 'clearance_type', 'clearanceType'),
        port_location: pickString(srv, 'port_location', 'portLocation'),
        carrier_document_ref: pickString(
          srv,
          'carrier_document_ref',
          'carrierDocumentRef',
        ),
        customs_gd_number: pickString(srv, 'customs_gd_number', 'customsGdNumber', 'gd_number'),
        gd_filing_date: pickString(srv, 'gd_filing_date', 'gdFilingDate'),
        clearance_date: pickString(srv, 'clearance_date', 'clearanceDate'),
        clearing_agent_vendor_id: pickString(
          srv,
          'clearing_agent_vendor_id',
          'clearingAgentVendorId',
        ),
        pickup_address: pickString(srv, 'pickup_address', 'pickupAddress'),
        pickup_city: pickString(srv, 'pickup_city', 'pickupCity'),
        pickup_contact: pickString(srv, 'pickup_contact', 'pickupContact'),
        dropoff_address: pickString(srv, 'dropoff_address', 'dropoffAddress'),
        dropoff_city: pickString(srv, 'dropoff_city', 'dropoffCity'),
        dropoff_contact: pickString(srv, 'dropoff_contact', 'dropoffContact'),
        vehicle_type: pickString(srv, 'vehicle_type', 'vehicleType'),
        container_numbers: (() => {
          const rawCn = srv.container_numbers ?? srv.containerNumbers;
          if (Array.isArray(rawCn)) {
            const joined = rawCn.map((x) => String(x).trim()).filter(Boolean).join(', ');
            return joined || undefined;
          }
          return pickString(srv, 'container_numbers', 'containerNumbers') || undefined;
        })(),
        transporter_vendor_id: pickString(
          srv,
          'transporter_vendor_id',
          'transporterVendorId',
        ),
        vehicle_reg_no: pickString(srv, 'vehicle_reg_no', 'vehicleRegNo'),
        driver_contact: pickString(srv, 'driver_contact', 'driverContact'),
        pickup_date: pickString(srv, 'pickup_date', 'pickupDate'),
        delivery_date: pickString(srv, 'delivery_date', 'deliveryDate'),
        warehouse_facility: pickString(srv, 'warehouse_facility', 'warehouseFacility'),
        storage_in_date: pickString(srv, 'storage_in_date', 'storageInDate'),
        expected_out_date: pickString(srv, 'expected_out_date', 'expectedOutDate'),
        space_volume: num(srv.space_volume ?? srv.spaceVolume),
        space_unit: pickString(srv, 'space_unit', 'spaceUnit'),
        warehouse_tasks,
        document_certificate_type: pickString(
          srv,
          'document_certificate_type',
          'documentCertificateType',
        ),
        issuing_authority: pickString(srv, 'issuing_authority', 'issuingAuthority'),
        issuing_vendor_id: pickString(srv, 'issuing_vendor_id', 'issuingVendorId'),
        certificate_reference: pickString(
          srv,
          'certificate_reference',
          'certificateReference',
        ),
        submission_date: pickString(srv, 'submission_date', 'submissionDate'),
        issue_date: pickString(srv, 'issue_date', 'issueDate'),
        package_type: pickString(srv, 'package_type', 'packageType'),
      };
    })(),
    courier_details: courier
      ? {
          courier_vendor_id:
            pickString(courier, 'courier_vendor_id', 'courierVendorId') || undefined,
          tracking_number: pickString(courier, 'tracking_number', 'trackingNumber') || undefined,
          service_type: pickString(courier, 'service_type', 'serviceType') || undefined,
          label_format: pickString(courier, 'label_format', 'labelFormat') || undefined,
          barcode_value: pickString(courier, 'barcode_value', 'barcodeValue') || undefined,
          pickup_address: pickString(courier, 'pickup_address', 'pickupAddress') || undefined,
          delivery_address:
            pickString(courier, 'delivery_address', 'deliveryAddress') || undefined,
          length_cm: num(courier.length_cm ?? courier.lengthCm),
          width_cm: num(courier.width_cm ?? courier.widthCm),
          height_cm: num(courier.height_cm ?? courier.heightCm),
          linked_export_job_id:
            pickString(courier, 'linked_export_job_id', 'linkedExportJobId') || undefined,
          linked_import_job_id:
            pickString(courier, 'linked_import_job_id', 'linkedImportJobId') || undefined,
        }
      : undefined,
    land_details: land
      ? {
          trucker_id: pickString(land, 'trucker_id', 'truckerId') || undefined,
          vehicle_number: pickString(land, 'vehicle_number', 'vehicleNumber') || undefined,
          vehicle_type: pickString(land, 'vehicle_type', 'vehicleType') || undefined,
          driver_name: pickString(land, 'driver_name', 'driverName') || undefined,
          driver_license: pickString(land, 'driver_license', 'driverLicense') || undefined,
          origin_city_country:
            pickString(land, 'origin_city_country', 'originCityCountry') || undefined,
          destination_city_country:
            pickString(land, 'destination_city_country', 'destinationCityCountry') || undefined,
          etd: pickString(land, 'etd') || undefined,
          eta: pickString(land, 'eta') || undefined,
          incoterms: pickString(land, 'incoterms') || undefined,
          freight_terms: pickString(land, 'freight_terms', 'freightTerms') || undefined,
          border_origin_country:
            pickString(land, 'border_origin_country', 'borderOriginCountry') || undefined,
          border_destination_country:
            pickString(land, 'border_destination_country', 'borderDestinationCountry') ||
            undefined,
          border_declaration_number:
            pickString(land, 'border_declaration_number', 'borderDeclarationNumber') || undefined,
          border_hs_code: pickString(land, 'border_hs_code', 'borderHsCode') || undefined,
          border_commodity:
            pickString(land, 'border_commodity', 'borderCommodity', 'commodity') || undefined,
          border_declared_value: num(land.border_declared_value ?? land.borderDeclaredValue),
          cross_border_docs_required: bool(
            land.cross_border_docs_required ?? land.crossBorderDocsRequired,
          ),
        }
      : undefined,
    road_freight_details: (() => {
      if (!road) return undefined;
      return {
        trucker_id: pickString(road, 'trucker_id', 'truckerId') || undefined,
        vehicle_number: pickString(road, 'vehicle_number', 'vehicleNumber') || undefined,
        vehicle_type: pickString(road, 'vehicle_type', 'vehicleType') || undefined,
        trailer_number: pickString(road, 'trailer_number', 'trailerNumber') || undefined,
        driver_name: pickString(road, 'driver_name', 'driverName') || undefined,
        driver_license: pickString(road, 'driver_license', 'driverLicense') || undefined,
        origin_city_country:
          pickString(road, 'origin_city_country', 'originCityCountry') || undefined,
        destination_city_country:
          pickString(road, 'destination_city_country', 'destinationCityCountry') || undefined,
        route_notes: pickString(road, 'route_notes', 'routeNotes') || undefined,
        etd: pickString(road, 'etd') || undefined,
        eta: pickString(road, 'eta') || undefined,
        incoterms: pickString(road, 'incoterms') || undefined,
        freight_terms: pickString(road, 'freight_terms', 'freightTerms') || undefined,
        border_origin_country:
          pickString(road, 'border_origin_country', 'borderOriginCountry') || undefined,
        border_destination_country:
          pickString(road, 'border_destination_country', 'borderDestinationCountry') || undefined,
        border_declaration_number:
          pickString(road, 'border_declaration_number', 'borderDeclarationNumber') || undefined,
        border_hs_code: pickString(road, 'border_hs_code', 'borderHsCode') || undefined,
        border_commodity:
          pickString(road, 'border_commodity', 'borderCommodity', 'commodity') || undefined,
        border_declared_value: num(road.border_declared_value ?? road.borderDeclaredValue),
        cross_border_docs_required: bool(
          road.cross_border_docs_required ?? road.crossBorderDocsRequired,
        ),
      };
    })(),
    service_scope: pickString(r, 'service_scope', 'serviceScope') || undefined,
    origin_door_address:
      pickString(r, 'origin_door_address', 'originDoorAddress') || undefined,
    dest_door_address: pickString(r, 'dest_door_address', 'destDoorAddress') || undefined,
    cargo_category: pickString(r, 'cargo_category', 'cargoCategory') || undefined,
    charges,
    milestones,
    notes_list: notesList,
    house_jobs: houseJobs,
    containers: containersMerged,
    cargo: Array.isArray(r.cargo) ? (r.cargo as Job['cargo']) : undefined,
    documents: Array.isArray(r.documents) ? (r.documents as Job['documents']) : undefined,
    bills_of_lading: Array.isArray(r.bills_of_lading ?? r.billsOfLading)
      ? ((r.bills_of_lading ?? r.billsOfLading) as Job['bills_of_lading'])
      : undefined,
  };
}

function normalizeJobActions(raw: unknown): JobActions | undefined {
  const record = asRecord(raw);
  if (!record) return undefined;
  const out: JobActions = { raw: record };
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === 'boolean') out[key] = value;
    else if (value === 'true' || value === 1 || value === '1') out[key] = true;
    else if (value === 'false' || value === 0 || value === '0') out[key] = false;
    else if (typeof value === 'string' && value.trim() && key.toLowerCase().includes('view')) {
      out[key] = value.trim();
    }
  }
  const viewMode = pickString(record, 'view_mode', 'viewMode');
  if (viewMode) out.view_mode = viewMode;
  const statusList =
    record.allowed_statuses ?? record.allowedStatuses ?? record.statuses;
  if (Array.isArray(statusList)) {
    out.allowed_statuses = statusList
      .map((s) => (typeof s === 'string' ? s.trim() : ''))
      .filter(Boolean);
  }
  return Object.keys(out).length > 1 || out.allowed_statuses?.length
    ? out
    : Object.keys(out).length
      ? out
      : undefined;
}

function normalizePathHints(raw: unknown): string[] | undefined {
  if (!raw) return undefined;
  if (Array.isArray(raw)) {
    const hints = raw
      .map((h) => (typeof h === 'string' ? h.trim() : ''))
      .filter(Boolean);
    return hints.length ? hints : undefined;
  }
  const rec = asRecord(raw);
  if (!rec) return undefined;
  const hints = Object.keys(rec).filter((k) => {
    const v = rec[k];
    return v === true || v === 'true' || typeof v === 'string';
  });
  return hints.length ? hints : undefined;
}

function humanizeTabLabel(raw: string): string {
  return raw
    .trim()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function normalizeJobTabs(raw: unknown): JobDetailTab[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const tabs: JobDetailTab[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      const key = item.trim();
      tabs.push({ key, label: humanizeTabLabel(key) });
      continue;
    }
    const rec = asRecord(item);
    if (!rec) continue;
    const key = pickString(rec, 'key', 'id', 'name', 'tab');
    if (!key) continue;
    const apiLabel = pickString(rec, 'label', 'title', 'name');
    tabs.push({
      key,
      label:
        apiLabel && !/[_-]/.test(apiLabel) ? apiLabel : humanizeTabLabel(apiLabel || key),
    });
  }
  return tabs.length ? tabs : undefined;
}

/** Normalize GET /jobs/status-options (flat list or Approved/Open/Closed groups). */
export function normalizeJobStatusOptions(raw: unknown): JobStatusOption[] {
  const envelope = asRecord(unwrapEntity(raw)) ?? asRecord(raw);
  const candidates: unknown[] = [];
  if (Array.isArray(raw)) candidates.push(...raw);
  if (envelope) {
    for (const key of ['options', 'items', 'statuses', 'data', 'results']) {
      if (Array.isArray(envelope[key])) candidates.push(...(envelope[key] as unknown[]));
    }
    for (const group of ['Approved', 'Open', 'Closed', 'approved', 'open', 'closed']) {
      const list = envelope[group];
      if (Array.isArray(list)) {
        for (const item of list) {
          if (typeof item === 'string') {
            candidates.push({ value: item, label: item, group });
          } else {
            const rec = asRecord(item);
            if (rec) candidates.push({ ...rec, group: rec.group ?? group });
          }
        }
      }
    }
  }

  const seen = new Set<string>();
  const out: JobStatusOption[] = [];
  for (const item of candidates) {
    if (typeof item === 'string' && item.trim()) {
      const value = item.trim().toUpperCase();
      if (seen.has(value)) continue;
      seen.add(value);
      out.push({ value, label: value.replaceAll('_', ' ') });
      continue;
    }
    const rec = asRecord(item);
    if (!rec) continue;
    const value = pickString(rec, 'value', 'status', 'code', 'id', 'key').toUpperCase();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    const mapsTo = pickString(
      rec,
      'maps_to_system_status',
      'mapsToSystemStatus',
      'maps_to',
      'system_status',
    ).toUpperCase();
    const code = pickString(rec, 'code', 'status_code', 'statusCode') || value;
    out.push({
      value: code || value,
      label: pickString(rec, 'label', 'name', 'title') || value.replaceAll('_', ' '),
      group: pickString(rec, 'group', 'category', 'bucket') || undefined,
      code: code || undefined,
      maps_to_system_status: mapsTo || undefined,
      is_system:
        typeof rec.is_system === 'boolean'
          ? rec.is_system
          : typeof rec.isSystem === 'boolean'
            ? rec.isSystem
            : undefined,
      is_custom:
        typeof rec.is_custom === 'boolean'
          ? rec.is_custom
          : typeof rec.isCustom === 'boolean'
            ? rec.isCustom
            : undefined,
      is_active:
        typeof rec.is_active === 'boolean'
          ? rec.is_active
          : typeof rec.isActive === 'boolean'
            ? rec.isActive
            : undefined,
    });
  }
  return out;
}

export function normalizeContainerStatusCatalogRow(
  raw: unknown,
): ContainerStatusCatalogOption | null {
  if (typeof raw === 'string' && raw.trim()) {
    const code = raw.trim().toUpperCase();
    return { code, label: code.replaceAll('_', ' '), is_active: true };
  }
  const rec = asRecord(raw);
  if (!rec) return null;
  const code = pickString(rec, 'code', 'value', 'status', 'status_code', 'id').toUpperCase();
  if (!code) return null;
  const sortRaw = rec.sort_order ?? rec.sortOrder;
  const sort_order =
    typeof sortRaw === 'number' && Number.isFinite(sortRaw) ? sortRaw : undefined;
  return {
    id: pickString(rec, 'id', 'catalog_id', 'catalogId') || undefined,
    code,
    label: pickString(rec, 'label', 'name', 'title') || code.replaceAll('_', ' '),
    is_system:
      typeof rec.is_system === 'boolean'
        ? rec.is_system
        : typeof rec.isSystem === 'boolean'
          ? rec.isSystem
          : undefined,
    is_custom:
      typeof rec.is_custom === 'boolean'
        ? rec.is_custom
        : typeof rec.isCustom === 'boolean'
          ? rec.isCustom
          : undefined,
    is_active:
      typeof rec.is_active === 'boolean'
        ? rec.is_active
        : typeof rec.isActive === 'boolean'
          ? rec.isActive
          : true,
    sort_order,
  };
}

/** Normalize GET /jobs/container-statuses (system + custom). */
export function normalizeContainerStatusCatalog(
  raw: unknown,
): ContainerStatusCatalogOption[] {
  const envelope = asRecord(unwrapEntity(raw)) ?? asRecord(raw);
  const candidates: unknown[] = [];
  if (Array.isArray(raw)) candidates.push(...raw);
  if (envelope) {
    for (const key of [
      'options',
      'items',
      'statuses',
      'container_statuses',
      'data',
      'results',
    ]) {
      if (Array.isArray(envelope[key])) candidates.push(...(envelope[key] as unknown[]));
    }
  }
  const seen = new Set<string>();
  const out: ContainerStatusCatalogOption[] = [];
  for (const item of candidates) {
    const row = normalizeContainerStatusCatalogRow(item);
    if (!row || seen.has(row.code)) continue;
    if (row.is_active === false) continue;
    seen.add(row.code);
    out.push(row);
  }
  out.sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
  return out;
}

export function normalizeAirWaybill(raw: unknown): JobAirWaybill | null {
  const r = asRecord(raw);
  if (!r) return null;
  const id = pickString(r, 'id', 'awb_id', 'awbId');
  if (!id) return null;
  const awb_type =
    pickString(r, 'awb_type', 'awbType', 'type').toUpperCase() || 'HAWB';
  return {
    id,
    awb_type,
    awb_number:
      pickString(r, 'awb_number', 'awbNumber', 'number', 'mawb_number', 'hawb_number') ||
      undefined,
    flight_number: pickString(r, 'flight_number', 'flightNumber', 'flight_no') || undefined,
    flight_status: pickString(r, 'flight_status', 'flightStatus') || undefined,
    shipper_id: pickString(r, 'shipper_id', 'shipperId') || undefined,
    consignee_id: pickString(r, 'consignee_id', 'consigneeId') || undefined,
    pieces: num(r.pieces ?? r.piece_count),
    gross_weight: num(r.gross_weight ?? r.grossWeight ?? r.weight),
    dimensions:
      pickString(r, 'dimensions') ||
      (num(r.dimensions) != null ? String(num(r.dimensions)) : undefined),
    is_draft:
      typeof r.is_draft === 'boolean'
        ? r.is_draft
        : typeof r.isDraft === 'boolean'
          ? r.isDraft
          : undefined,
    is_original:
      typeof r.is_original === 'boolean'
        ? r.is_original
        : typeof r.isOriginal === 'boolean'
          ? r.isOriginal
          : undefined,
  };
}

export function normalizeJobs(items: unknown[]): Job[] {
  return items.map(normalizeJob).filter((j): j is Job => Boolean(j));
}

/** Normalize GET/POST acknowledgement payloads (extends ProofOfDelivery). */
export function normalizeDeliveryAcknowledgement(raw: unknown): DeliveryAcknowledgement {
  const r = asRecord(unwrapEntity(raw)) ?? asRecord(raw) ?? {};
  const nested =
    asRecord(r.acknowledgement) ??
    asRecord(r.delivery_acknowledgement) ??
    asRecord(r.proof_of_delivery) ??
    r;
  const template = asRecord(r.template) ?? asRecord(nested.template);
  const pathHintsRaw =
    nested.path_hints ?? nested.pathHints ?? r.path_hints ?? r.pathHints;
  let path_hints: DeliveryAcknowledgement['path_hints'];
  if (Array.isArray(pathHintsRaw)) {
    path_hints = pathHintsRaw.map(String);
  } else if (asRecord(pathHintsRaw)) {
    path_hints = Object.fromEntries(
      Object.entries(asRecord(pathHintsRaw)!).map(([k, v]) => [k, String(v ?? '')]),
    );
  }
  const attachmentsRaw =
    nested.attachments ?? r.attachments ?? template?.attachments;
  const attachments: DeliveryAcknowledgement['attachments'] = Array.isArray(attachmentsRaw)
    ? attachmentsRaw
        .map((row) => {
          const a = asRecord(row);
          if (!a) return null;
          const id = pickString(a, 'id', 'attachment_id');
          if (!id) return null;
          return {
            id,
            file_name:
              pickString(a, 'file_name', 'fileName', 'filename', 'name') || undefined,
            file_url: pickString(a, 'file_url', 'fileUrl', 'url', 'download_url') || undefined,
            mime_type: pickString(a, 'mime_type', 'mimeType', 'content_type') || undefined,
          };
        })
        .filter((a): a is NonNullable<typeof a> => Boolean(a))
    : undefined;

  const customerMarked =
    nested.customer_marked_received === true ||
    nested.customerMarkedReceived === true ||
    r.customer_marked_received === true ||
    r.customerMarkedReceived === true
      ? true
      : nested.customer_marked_received === false ||
          nested.customerMarkedReceived === false ||
          r.customer_marked_received === false
        ? false
        : undefined;

  const status =
    pickString(
      nested,
      'status',
      'acknowledgement_status',
      'ack_status',
    ).toUpperCase() ||
    pickString(r, 'acknowledgement_status', 'status').toUpperCase() ||
    'DRAFT';

  return {
    id: pickString(nested, 'id') || undefined,
    job_id:
      pickString(nested, 'job_id', 'jobId') ||
      pickString(r, 'job_id', 'jobId') ||
      undefined,
    job_number:
      pickString(nested, 'job_number', 'jobNumber') ||
      pickString(r, 'job_number', 'jobNumber') ||
      undefined,
    container_id: pickString(nested, 'container_id', 'containerId') || undefined,
    status,
    admin_message:
      pickString(
        nested,
        'admin_message',
        'adminMessage',
        'message',
      ) ||
      pickString(template ?? {}, 'message') ||
      undefined,
    customer_marked_received:
      customerMarked ??
      (status === 'ACKNOWLEDGED_BY_CUSTOMER' || status === 'RECEIVED_BY_ADMIN'
        ? true
        : status === 'SENT_TO_CUSTOMER' || status === 'DRAFT'
          ? false
          : undefined),
    customer_acknowledged_at:
      pickString(
        nested,
        'customer_acknowledged_at',
        'customerAcknowledgedAt',
      ) || undefined,
    acknowledged_at:
      pickString(nested, 'acknowledged_at', 'acknowledgedAt') || undefined,
    receiver_name: pickString(nested, 'receiver_name', 'receiverName', 'received_by') || undefined,
    receiver_title: pickString(nested, 'receiver_title', 'receiverTitle') || undefined,
    goods_condition:
      pickString(nested, 'goods_condition', 'goodsCondition', 'condition') || undefined,
    remarks: pickString(nested, 'remarks', 'notes', 'comments') || undefined,
    signature_s3_key:
      pickString(nested, 'signature_s3_key', 'signatureS3Key', 'signature_image_path') ||
      undefined,
    signature_url:
      pickString(nested, 'signature_url', 'signatureUrl', 'signature_file_url') || undefined,
    template_snapshot:
      (nested.template_snapshot as string | Record<string, unknown> | undefined) ??
      (nested.templateSnapshot as string | Record<string, unknown> | undefined) ??
      (template as Record<string, unknown> | undefined),
    template_message: pickString(template ?? {}, 'message') || undefined,
    submitted_by_party_id:
      pickString(nested, 'submitted_by_party_id', 'submittedByPartyId') || undefined,
    received_by_user_id:
      pickString(nested, 'received_by_user_id', 'receivedByUserId') || undefined,
    sent_at: pickString(nested, 'sent_at', 'sentAt') || undefined,
    received_at: pickString(nested, 'received_at', 'receivedAt') || undefined,
    actual_delivery_date:
      pickString(nested, 'actual_delivery_date', 'actualDeliveryDate') || undefined,
    attachments,
    fields_locked: (() => {
      const v =
        nested.fields_locked ??
        nested.fieldsLocked ??
        r.fields_locked ??
        r.fieldsLocked;
      if (typeof v === 'boolean') return v;
      if (v === 'true' || v === 1 || v === '1') return true;
      if (v === 'false' || v === 0 || v === '0') return false;
      return undefined;
    })(),
    can_attach_proof: (() => {
      const v =
        nested.can_attach_proof ??
        nested.canAttachProof ??
        r.can_attach_proof ??
        r.canAttachProof;
      if (typeof v === 'boolean') return v;
      if (v === 'true' || v === 1 || v === '1') return true;
      if (v === 'false' || v === 0 || v === '0') return false;
      return undefined;
    })(),
    can_resend_with_proof: (() => {
      const v =
        nested.can_resend_with_proof ??
        nested.canResendWithProof ??
        r.can_resend_with_proof ??
        r.canResendWithProof;
      if (typeof v === 'boolean') return v;
      if (v === 'true' || v === 1 || v === '1') return true;
      if (v === 'false' || v === 0 || v === '0') return false;
      return undefined;
    })(),
    has_proof: (() => {
      const v = nested.has_proof ?? nested.hasProof ?? r.has_proof ?? r.hasProof;
      if (typeof v === 'boolean') return v;
      if (v === 'true' || v === 1 || v === '1') return true;
      if (v === 'false' || v === 0 || v === '0') return false;
      return Array.isArray(attachments) && attachments.length > 0 ? true : undefined;
    })(),
    path_hints,
    raw: { ...r, ...nested },
  };
}

function emptyDraftAcknowledgement(
  containerId?: string | null,
): DeliveryAcknowledgement {
  return {
    status: 'DRAFT',
    ...(containerId ? { container_id: containerId } : {}),
  };
}

/**
 * Normalize staff GET …/detail/acknowledgement envelope:
 * `{ containers: [{ id, container_number, acknowledgement }] }` and/or job-level ack.
 * Backward compatible with a bare acknowledgement object.
 */
export function normalizeJobAcknowledgementView(raw: unknown): JobAcknowledgementView {
  const r = asRecord(unwrapEntity(raw)) ?? asRecord(raw) ?? {};
  const containersRaw =
    r.containers ??
    r.job_containers ??
    r.jobContainers ??
    asRecord(r.data)?.containers ??
    asRecord(r.data)?.job_containers;

  const containers: JobAcknowledgementContainerEntry[] = Array.isArray(containersRaw)
    ? containersRaw
        .map((row) => {
          const c = asRecord(row);
          if (!c) return null;
          const id = pickString(c, 'id', 'container_id', 'containerId');
          if (!id) return null;
          const ackRaw =
            c.acknowledgement ??
            c.delivery_acknowledgement ??
            c.deliveryAcknowledgement ??
            c.ack;
          const acknowledgement =
            ackRaw == null
              ? null
              : normalizeDeliveryAcknowledgement(ackRaw);
          return {
            id,
            container_number:
              pickString(c, 'container_number', 'containerNumber', 'number') ||
              undefined,
            acknowledgement: acknowledgement
              ? {
                  ...acknowledgement,
                  container_id: acknowledgement.container_id || id,
                }
              : null,
          };
        })
        .filter((row): row is JobAcknowledgementContainerEntry => Boolean(row))
    : [];

  const jobLevelRaw =
    r.acknowledgement ??
    r.delivery_acknowledgement ??
    r.deliveryAcknowledgement ??
    (containers.length === 0 &&
    (r.status != null || r.admin_message != null || r.id != null || r.template != null)
      ? r
      : null);

  const acknowledgement =
    jobLevelRaw && containers.length === 0
      ? normalizeDeliveryAcknowledgement(jobLevelRaw)
      : jobLevelRaw && asRecord(jobLevelRaw) && !Array.isArray(containersRaw)
        ? normalizeDeliveryAcknowledgement(jobLevelRaw)
        : null;

  return {
    job_id: pickString(r, 'job_id', 'jobId') || acknowledgement?.job_id || undefined,
    job_number:
      pickString(r, 'job_number', 'jobNumber') || acknowledgement?.job_number || undefined,
    containers,
    acknowledgement:
      containers.length > 0
        ? acknowledgement && !acknowledgement.container_id
          ? acknowledgement
          : null
        : acknowledgement,
    raw: r,
  };
}

/** Pick the acknowledgement row for a selected container (or job-level when none). */
export function pickAcknowledgementFromView(
  view: JobAcknowledgementView,
  containerId?: string | null,
): DeliveryAcknowledgement {
  const cid = String(containerId ?? '').trim();
  if (cid) {
    const row = view.containers.find((c) => c.id === cid);
    if (row?.acknowledgement) {
      return {
        ...row.acknowledgement,
        container_id: row.acknowledgement.container_id || cid,
      };
    }
    return emptyDraftAcknowledgement(cid);
  }
  if (view.acknowledgement) return view.acknowledgement;
  if (view.containers.length === 1 && view.containers[0].acknowledgement) {
    const only = view.containers[0];
    return {
      ...only.acknowledgement!,
      container_id: only.acknowledgement!.container_id || only.id,
    };
  }
  return emptyDraftAcknowledgement();
}

function reopenActorName(
  record: Record<string, unknown>,
  nestedKeys: string[],
  flatKeys: string[],
): string {
  const flat = pickString(record, ...flatKeys);
  if (flat) return flat;
  for (const key of nestedKeys) {
    const nested = asRecord(record[key]);
    if (!nested) continue;
    const name =
      pickString(
        nested,
        'full_name',
        'fullName',
        'name',
        'display_name',
        'displayName',
        'email',
      ) ||
      [pickString(nested, 'first_name', 'firstName'), pickString(nested, 'last_name', 'lastName')]
        .filter(Boolean)
        .join(' ')
        .trim();
    if (name) return name;
  }
  return '';
}

function reopenActorId(
  record: Record<string, unknown>,
  nestedKeys: string[],
  flatKeys: string[],
): string {
  const flat = pickString(record, ...flatKeys);
  if (flat) return flat;
  for (const key of nestedKeys) {
    const nested = asRecord(record[key]);
    if (!nested) continue;
    const id = pickString(nested, 'id', 'user_id', 'userId');
    if (id) return id;
  }
  return '';
}

/** Normalize JobReopenRequest from POST/GET reopen-requests envelopes. */
export function normalizeJobReopenRequest(raw: unknown): JobReopenRequest | null {
  const r = asRecord(unwrapEntity(raw)) ?? asRecord(raw);
  if (!r) return null;
  const id = pickString(r, 'id', 'request_id', 'requestId');
  const jobId = pickString(r, 'job_id', 'jobId');
  if (!id) return null;
  const jobRec = asRecord(r.job);
  const jobNumber =
    pickString(r, 'job_number', 'jobNumber') ||
    (jobRec ? pickString(jobRec, 'job_number', 'jobNumber') : '') ||
    undefined;
  const requestedById = reopenActorId(
    r,
    ['requested_by_user', 'requestedByUser', 'requester', 'requested_by'],
    ['requested_by', 'requestedBy', 'requested_by_id', 'requestedById', 'requester_id'],
  );
  const requestedByName = reopenActorName(
    r,
    ['requested_by_user', 'requestedByUser', 'requester', 'requested_by'],
    [
      'requested_by_name',
      'requestedByName',
      'requester_name',
      'requesterName',
      'requested_by_full_name',
    ],
  );
  const reviewedById = reopenActorId(
    r,
    ['reviewed_by_user', 'reviewedByUser', 'reviewer', 'reviewed_by'],
    ['reviewed_by', 'reviewedBy', 'reviewed_by_id', 'reviewedById', 'reviewer_id'],
  );
  const reviewedByName = reopenActorName(
    r,
    ['reviewed_by_user', 'reviewedByUser', 'reviewer', 'reviewed_by'],
    ['reviewed_by_name', 'reviewedByName', 'reviewer_name', 'reviewerName'],
  );
  return {
    id,
    job_id: jobId || (jobRec ? pickString(jobRec, 'id') : '') || '',
    tenant_id: pickString(r, 'tenant_id', 'tenantId') || undefined,
    requested_by: requestedById || undefined,
    requested_by_name: requestedByName || undefined,
    reason: pickString(r, 'reason') || '',
    target_status: pickString(r, 'target_status', 'targetStatus') || 'IN_PROGRESS',
    status: (pickString(r, 'status') || 'PENDING').toUpperCase(),
    reviewed_by: reviewedById || null,
    reviewed_by_name: reviewedByName || null,
    review_notes: pickString(r, 'review_notes', 'reviewNotes', 'notes') || null,
    reviewed_at: pickString(r, 'reviewed_at', 'reviewedAt') || null,
    created_at: pickString(r, 'created_at', 'createdAt') || undefined,
    updated_at: pickString(r, 'updated_at', 'updatedAt') || undefined,
    job_number: jobNumber,
    job_status:
      pickString(r, 'job_status', 'jobStatus') ||
      (jobRec ? pickString(jobRec, 'status') : '') ||
      undefined,
    job_type:
      pickString(r, 'job_type', 'jobType') ||
      (jobRec ? pickString(jobRec, 'job_type', 'jobType') : '') ||
      undefined,
    job: jobRec
      ? {
          id: pickString(jobRec, 'id') || jobId,
          job_number: pickString(jobRec, 'job_number', 'jobNumber') || undefined,
          status: pickString(jobRec, 'status') || undefined,
          job_type: pickString(jobRec, 'job_type', 'jobType') || undefined,
        }
      : jobId
        ? { id: jobId, job_number: jobNumber }
        : null,
  };
}
