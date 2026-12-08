import type { Job } from '@/features/jobs/types/job.types';
import {
  JOB_TYPE_LABELS,
  type JobStatus,
  type JobType,
} from '@/features/jobs/constants/job.constants';
import { isUuid } from '@/lib/isUuid';

const UUID_IN_TEXT_RE =
  /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi;

export type DashboardPeriod = 'today' | 'week' | 'month';

export const CLOSED_JOB_STATUSES: JobStatus[] = ['COMPLETED', 'CLOSED', 'CANCELLED'];

/**
 * BE `open` bucket for Active shipments grid rows.
 * Matches dashboard-counts `open`: enquiry → on hold (not delivered / completed / cancelled).
 * Headline “total jobs” uses job_count, not this list.
 */
export const OPEN_JOB_STATUSES: JobStatus[] = [
  'ENQUIRY',
  'QUOTATION',
  'BOOKING_CONFIRMED',
  'APPROVED',
  'OPEN',
  'IN_PROGRESS',
  'DOCS_PENDING',
  'CUSTOMS_CLEARANCE',
  'ON_HOLD',
];

export function firstName(fullName?: string): string {
  const part = fullName?.trim().split(/\s+/)[0];
  return part || 'there';
}

export function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatDashboardDate(now = new Date()): string {
  const weekday = now.toLocaleDateString(undefined, { weekday: 'long' }).toUpperCase();
  const date = now
    .toLocaleDateString(undefined, { day: '2-digit', month: 'long', year: 'numeric' })
    .toUpperCase();
  const time = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone?.split('/').pop()?.replace(/_/g, ' ');
  return `${weekday}, ${date}  ·  ${time}${zone ? `/${zone.toUpperCase()}` : ''}`;
}

export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function periodRange(period: DashboardPeriod, now = new Date()): { from: string; to: string } {
  const to = isoDate(now);
  if (period === 'today') return { from: to, to };
  if (period === 'week') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    return { from: isoDate(start), to };
  }
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return { from: isoDate(start), to };
}

export function compactMoney(amount?: number): string {
  if (amount == null || Number.isNaN(amount)) return '—';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) {
    const v = abs / 1_000_000;
    const digits = v >= 10 ? 1 : 2;
    return `${sign}$${v.toFixed(digits).replace(/\.0+$/, '')}M`;
  }
  // Keep one decimal for thousands so 237,750 → 237.8k (not rounded up to 238k).
  if (abs >= 1_000) {
    const v = abs / 1_000;
    const oneDec = (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '');
    return `${sign}$${oneDec}k`;
  }
  return `${sign}$${Math.round(abs)}`;
}

export function formatMoney(amount?: number, currency?: string): string {
  if (amount == null || Number.isNaN(amount)) return '—';
  const formatted = amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  if (!currency || currency === 'USD') return `$${formatted}`;
  return `${formatted} ${currency}`;
}

export function formatShortDate(value?: string): string {
  if (!value?.trim()) return '—';
  const raw = value.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const d = new Date(raw.slice(0, 10));
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }
    return raw.slice(0, 10);
  }
  return raw;
}

export function relativeTime(value?: string): string {
  if (!value) return '';
  const ts = Date.parse(value);
  if (Number.isNaN(ts)) return '';
  const delta = Date.now() - ts;
  const mins = Math.round(delta / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

export function jobMode(jobType: JobType | string): 'Air' | 'Sea' | 'Land' | 'Other' {
  if (String(jobType).startsWith('AIR')) return 'Air';
  if (String(jobType).startsWith('SEA') || String(jobType).startsWith('NVOCC')) return 'Sea';
  if (jobType === 'LAND' || jobType === 'COURIER') return 'Land';
  return 'Other';
}

export function looksLikeUuid(value: string): boolean {
  return isUuid(value.trim());
}

/** Drop raw UUIDs and uuid>uuid lane keys; keep human-readable labels only. */
export function sanitizeDisplayLabel(value?: string | null): string | undefined {
  if (!value?.trim()) return undefined;
  const trimmed = value.trim();
  if (looksLikeUuid(trimmed)) return undefined;

  const compositeParts = trimmed
    .split(/[>→]|(?:\s*->\s*)/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (compositeParts.length >= 2 && compositeParts.every((part) => looksLikeUuid(part))) {
    return undefined;
  }

  const nonUuidParts = compositeParts.filter((part) => !looksLikeUuid(part));
  if (nonUuidParts.length >= 2) return nonUuidParts.join(' → ');
  if (nonUuidParts.length === 1) return nonUuidParts[0];

  const stripped = trimmed
    .replace(UUID_IN_TEXT_RE, '')
    .replace(/[>→\-–—|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (stripped.length >= 2 && !looksLikeUuid(stripped)) return stripped;

  return undefined;
}

export function jobLane(job: Pick<Job, 'origin_port_code' | 'dest_port_code'>): string {
  const origin = sanitizeDisplayLabel(job.origin_port_code) ?? '—';
  const dest = sanitizeDisplayLabel(job.dest_port_code) ?? '—';
  return `${origin} → ${dest}`;
}

export function jobPortCode(code?: string | null): string {
  return sanitizeDisplayLabel(code ?? undefined) ?? '—';
}

export function jobInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length || name === '—') return 'JB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

/** Title-case job type labels; keep FCL / LCL / NVOCC as acronyms. */
function formatJobTypeModeLabel(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .split(/[\s_]+/)
    .filter(Boolean)
    .map((word) => {
      if (word === 'fcl' || word === 'lcl' || word === 'nvocc') {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

/**
 * Mode column label — include Import/Export (and FCL/LCL) from job_type.
 * e.g. AIR_IMPORT → "Air Import", SEA_FCL_EXPORT → "Sea FCL Export".
 */
export function jobModeDetail(job: Pick<Job, 'job_type'>): string {
  const type = String(job.job_type || '');
  const catalog = JOB_TYPE_LABELS[type as JobType];
  if (catalog) {
    if (type.startsWith('SEA_')) {
      const body = formatJobTypeModeLabel(catalog); // "FCL Export"
      return body.toLowerCase().startsWith('sea ') ? body : `Sea ${body}`;
    }
    return formatJobTypeModeLabel(catalog);
  }
  if (type.startsWith('AIR_EXPORT') || type === 'AIR_EXPORT') return 'Air Export';
  if (type.startsWith('AIR_IMPORT') || type === 'AIR_IMPORT') return 'Air Import';
  if (type.includes('LCL') && type.includes('EXPORT')) return 'Sea LCL Export';
  if (type.includes('LCL') && type.includes('IMPORT')) return 'Sea LCL Import';
  if (type.includes('FCL') && type.includes('EXPORT')) return 'Sea FCL Export';
  if (type.includes('FCL') && type.includes('IMPORT')) return 'Sea FCL Import';
  if (type.startsWith('NVOCC') && type.includes('EXPORT')) return 'NVOCC Export';
  if (type.startsWith('NVOCC') && type.includes('IMPORT')) return 'NVOCC Import';
  if (type.startsWith('AIR')) return 'Air';
  if (type.startsWith('SEA') || type.startsWith('NVOCC')) return 'Sea';
  if (type === 'LAND' || type === 'COURIER' || type === 'ROAD_FREIGHT') {
    return formatJobTypeModeLabel(type.replaceAll('_', ' '));
  }
  return jobMode(job.job_type);
}

export function durationInDept(updatedAt?: string): string {
  if (!updatedAt) return '—';
  const ts = Date.parse(updatedAt);
  if (Number.isNaN(ts)) return '—';
  const hours = Math.max(1, Math.floor((Date.now() - ts) / 3_600_000));
  if (hours < 24) return `${hours} h in dept`;
  const days = Math.max(1, Math.floor(hours / 24));
  return `${days} d in dept`;
}

export type ShipmentStatusChip = 'all' | 'in_transit' | 'customs' | 'docs_due' | 'booked' | 'delivered';

export function shipmentStatusChip(job: Pick<Job, 'status'>): ShipmentStatusChip {
  if (job.status === 'IN_PROGRESS') return 'in_transit';
  if (isCustomsHold(job)) return 'customs';
  if (isDocsPending(job)) return 'docs_due';
  if (job.status === 'BOOKING_CONFIRMED') return 'booked';
  if (job.status === 'DELIVERED') return 'delivered';
  return 'all';
}

export function shipmentStatusLabel(status: JobStatus): string {
  switch (status) {
    case 'IN_PROGRESS':
      return 'In transit';
    case 'CUSTOMS_CLEARANCE':
    case 'ON_HOLD':
      return 'Customs';
    case 'DOCS_PENDING':
      return 'Docs due';
    case 'BOOKING_CONFIRMED':
      return 'Booked';
    case 'DELIVERED':
      return 'Delivered';
    case 'COMPLETED':
      return 'Completed';
    case 'CLOSED':
      return 'Closed';
    default:
      return status.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
  }
}

export function routeProgressInfo(job: Job): {
  origin: string;
  dest: string;
  pct: number;
  barColor: string;
  caption: string;
} {
  const origin = jobPortCode(job.origin_port_code);
  const dest = jobPortCode(job.dest_port_code);
  const etd = Date.parse(job.etd || job.sea_fcl_details?.etd || '');
  const eta = Date.parse(job.eta || job.sea_fcl_details?.eta || '');
  const mode = jobMode(job.job_type);
  let pct = 35;
  if (Number.isFinite(etd) && Number.isFinite(eta) && eta > etd) {
    pct = Math.round(((Date.now() - etd) / (eta - etd)) * 100);
    pct = Math.min(96, Math.max(8, pct));
  }
  if (
    job.status === 'DELIVERED' ||
    job.status === 'COMPLETED' ||
    job.status === 'CLOSED'
  ) {
    pct = 100;
  }
  if (job.status === 'BOOKING_CONFIRMED' || job.status === 'ENQUIRY' || job.status === 'QUOTATION') {
    pct = 10;
  }

  let barColor = mode === 'Air' ? '#C7590F' : '#2C557A';
  if (isCustomsHold(job)) barColor = '#FF751F';
  if (isDocsPending(job)) barColor = '#C6303E';
  if (
    job.status === 'DELIVERED' ||
    job.status === 'COMPLETED' ||
    job.status === 'CLOSED'
  ) {
    barColor = '#3BA066';
  }

  let caption = 'En route';
  if (isCustomsHold(job)) {
    caption = dest !== '—' ? `Held at ${dest} customs` : 'Held at customs';
    if (job.updated_at) {
      const time = new Date(job.updated_at).toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      caption += ` since ${time}`;
    }
  } else if (isDocsPending(job)) {
    caption = 'Documents outstanding';
  } else if (job.status === 'DELIVERED') {
    caption = 'Delivered';
  } else if (job.status === 'COMPLETED') {
    caption = 'Completed';
  } else if (job.status === 'CLOSED') {
    caption = 'Closed';
  } else if (Number.isFinite(eta)) {
    const days = Math.max(0, Math.ceil((eta - Date.now()) / 86_400_000));
    caption = days === 0 ? 'Arriving today' : `${days} day${days === 1 ? '' : 's'} to go`;
  }

  return { origin, dest, pct, barColor, caption };
}

/** MAWB / HAWB from job air details (list or hydrated detail). */
export function jobMawbHawb(job: Job): { mawb?: string; hawb?: string } {
  const air = job.air_details;
  const mawb =
    air?.mawb_number?.trim() ||
    String((job as { mawb_number?: string }).mawb_number ?? '').trim() ||
    undefined;
  const hawb =
    air?.hawb_number?.trim() ||
    String((job as { hawb_number?: string }).hawb_number ?? '').trim() ||
    undefined;
  return {
    mawb: mawb || undefined,
    hawb: hawb || undefined,
  };
}

const INVOICE_STATUS_RANK: Record<string, number> = {
  PAID: 80,
  PARTIALLY_PAID: 70,
  SENT: 60,
  POSTED: 50,
  SUBMITTED: 40,
  DRAFT: 30,
  CANCELLED: 10,
  VOID: 5,
};

/** Human label for invoice status codes (sale / purchase). */
export function formatInvoiceStatusLabel(status?: string | null): string | undefined {
  const raw = String(status ?? '').trim();
  if (!raw) return undefined;
  const key = raw.toUpperCase().replace(/\s+/g, '_');
  const labels: Record<string, string> = {
    DRAFT: 'Draft',
    SUBMITTED: 'Submitted',
    POSTED: 'Posted',
    SENT: 'Sent',
    PARTIALLY_PAID: 'Partially paid',
    PAID: 'Paid',
    CANCELLED: 'Cancelled',
    CANCELED: 'Cancelled',
    VOID: 'Void',
  };
  if (labels[key]) return labels[key];
  return raw
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Colored pill classes for invoice status in the Active shipments grid. */
export function invoiceStatusToneClass(status?: string | null): string {
  const key = String(status ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  switch (key) {
    case 'PAID':
      return 'bg-[var(--dash-tone-success-bg)] text-[var(--dash-tone-success-text)]';
    case 'PARTIALLY_PAID':
      return 'bg-[var(--dash-tone-orange-bg)] text-[var(--dash-tone-orange-text)]';
    case 'SENT':
    case 'POSTED':
      return 'bg-[var(--dash-tone-info-bg)] text-[var(--dash-tone-info-text)]';
    case 'SUBMITTED':
      return 'bg-[var(--dash-tone-muted-bg)] text-[var(--dash-tone-muted-text)]';
    case 'DRAFT':
      return 'bg-[var(--color-neutral-100)] text-[var(--color-neutral-600)]';
    case 'CANCELLED':
    case 'CANCELED':
    case 'VOID':
      return 'bg-[var(--dash-tone-danger-bg)] text-[var(--dash-tone-danger-text)]';
    default:
      return 'bg-[var(--color-neutral-100)] text-[var(--color-neutral-600)]';
  }
}

/** Pick the most relevant status when a job has several invoices. */
export function pickPrimaryInvoiceStatus(
  statuses: Array<string | undefined | null>,
): string | undefined {
  let best: string | undefined;
  let bestRank = -1;
  for (const raw of statuses) {
    const s = String(raw ?? '').trim();
    if (!s) continue;
    const key = s.toUpperCase().replace(/\s+/g, '_');
    const rank = INVOICE_STATUS_RANK[key] ?? 20;
    if (rank > bestRank) {
      bestRank = rank;
      best = s;
    }
  }
  return best;
}

/** Sale / purchase invoice presence + status from job fields (when BE sends them). */
export function jobInvoiceFlags(job: Job): {
  sale?: boolean;
  purchase?: boolean;
  saleStatus?: string;
  purchaseStatus?: string;
  /** True when presence flags or statuses were explicitly provided by the API. */
  known: boolean;
  /** True when status strings are present (can skip status hydrate). */
  statusKnown: boolean;
} {
  const sale =
    typeof job.has_sale_invoice === 'boolean' ? job.has_sale_invoice : undefined;
  const purchase =
    typeof job.has_purchase_invoice === 'boolean'
      ? job.has_purchase_invoice
      : undefined;
  const saleStatus = job.sale_invoice_status?.trim() || undefined;
  const purchaseStatus = job.purchase_invoice_status?.trim() || undefined;
  return {
    sale,
    purchase,
    saleStatus,
    purchaseStatus,
    known: sale !== undefined || purchase !== undefined,
    statusKnown: Boolean(saleStatus || purchaseStatus),
  };
}

/**
 * BL (house / HBL) and MBL from job sea fields + bills of lading.
 * Never copy MBL into the BL column (list payloads used to alias bl_number = mbl).
 */
export function jobBlMbl(job: Job): { bl?: string; mbl?: string } {
  const fcl = job.sea_fcl_details;
  const lcl = job.sea_lcl_details;
  const root = job as Job & { mbl_number?: string | null; hbl_number?: string | null };
  const bol = job.bills_of_lading ?? [];
  const fromBol = (...typeRes: RegExp[]) =>
    bol.find(
      (b) =>
        Boolean(b.bl_number?.trim()) &&
        typeRes.some((re) => re.test(String(b.bl_type ?? ''))),
    )?.bl_number?.trim();

  const mbl =
    fcl?.mbl_number?.trim() ||
    lcl?.mbl_number?.trim() ||
    fcl?.mbl_number_from_line?.trim() ||
    root.mbl_number?.trim() ||
    fromBol(/mbl|master/i) ||
    undefined;

  const house =
    fcl?.hbl_number?.trim() ||
    lcl?.hbl_number?.trim() ||
    fcl?.hbl_number_from_agent?.trim() ||
    root.hbl_number?.trim() ||
    fromBol(/hbl|house/i) ||
    fromBol(/^bl$/i) ||
    undefined;

  const jobBl = job.bl_number?.trim() || undefined;
  // Prefer true house BL; only use job.bl_number when it is not the MBL alias.
  const bl =
    (house && house !== mbl ? house : undefined) ||
    (jobBl && jobBl !== mbl ? jobBl : undefined) ||
    undefined;

  return {
    bl: bl || undefined,
    mbl: mbl || undefined,
  };
}

export function jobMetaHints(job: Job): Array<{ text: string; tone: 'success' | 'warning' }> {
  const hints: Array<{ text: string; tone: 'success' | 'warning' }> = [];
  const customs = job.sea_fcl_details?.customs_status;
  if (customs === 'CLEARED' || customs === 'RELEASED') {
    hints.push({ text: 'Customs cleared', tone: 'success' });
  }
  const blType = job.sea_fcl_details?.bl_type;
  if (blType) hints.push({ text: `BL ${blType}`, tone: 'success' });
  else if (job.bills_of_lading?.some((bl) => bl.is_surrendered || bl.bl_number)) {
    hints.push({ text: 'BL released', tone: 'success' });
  }
  if (job.documents?.length) {
    hints.push({ text: `${job.documents.length} document${job.documents.length === 1 ? '' : 's'}`, tone: 'success' });
  }
  if (job.is_dg) hints.push({ text: 'DG cargo', tone: 'warning' });
  if (isDocsPending(job)) hints.push({ text: 'Docs pending', tone: 'warning' });
  return hints;
}

export function deptBadgeClass(dept: string): string {
  switch (dept) {
    case 'Customs':
      return 'bg-[var(--dash-tone-danger-bg)] text-[var(--dash-tone-danger-text)]';
    case 'Documentation':
      return 'bg-[var(--dash-tone-warning-bg)] text-[var(--dash-tone-warning-text)]';
    case 'Sales':
      return 'bg-[var(--dash-tone-pink-bg)] text-[var(--dash-tone-pink-text)]';
    case 'Accounts':
      return 'bg-[var(--dash-tone-success-bg)] text-[var(--dash-tone-success-soft)]';
    default:
      return 'bg-[var(--dash-tone-teal-bg)] text-[var(--dash-tone-teal-text)]';
  }
}

export function shipmentStatusClass(status: JobStatus): string {
  switch (status) {
    case 'IN_PROGRESS':
      return 'bg-[var(--dash-tone-navy-bg)] text-[var(--dash-tone-navy-text)]';
    case 'CUSTOMS_CLEARANCE':
    case 'ON_HOLD':
      return 'bg-[var(--dash-tone-warning-bg)] text-[var(--dash-tone-warning-text)]';
    case 'DOCS_PENDING':
      return 'bg-[var(--dash-tone-danger-bg)] text-[var(--dash-tone-danger-text)]';
    case 'BOOKING_CONFIRMED':
      return 'bg-[var(--color-neutral-100)] text-[var(--color-neutral-700)]';
    case 'DELIVERED':
    case 'COMPLETED':
    case 'CLOSED':
      return 'bg-[var(--dash-tone-success-bg)] text-[var(--dash-tone-success-soft)] ring-1 ring-[var(--dash-tone-success-ring)]';
    default:
      return 'bg-[var(--color-neutral-100)] text-[var(--color-neutral-700)]';
  }
}

/**
 * Dashboard “client” under the job number — same party as job detail Client
 * (organizations CLIENT), not shipper / consignee / billing.
 */
export function jobClient(
  job: Pick<Job, 'client_name' | 'shipper_name' | 'consignee_name'>,
  clientOverride?: string | null,
): string {
  const fromOverride = clientOverride?.trim();
  if (fromOverride && fromOverride !== '—') return fromOverride;
  const fromClient = job.client_name?.trim();
  if (fromClient && fromClient !== '—') return fromClient;
  return '—';
}

/**
 * Rows eligible for Active shipments grid.
 * Includes delivered (for the Delivered chip). Excludes completed / cancelled only.
 * KPI “open” still uses OPEN_JOB_STATUSES (no delivered).
 */
export function isActiveJob(status: JobStatus): boolean {
  const s = String(status ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_') as JobStatus;
  return !(CLOSED_JOB_STATUSES as readonly JobStatus[]).includes(s);
}

/** True when status is in the BE open bucket (not delivered / completed / cancelled). */
export function isOpenBucketJob(status: JobStatus): boolean {
  const s = String(status ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  return (OPEN_JOB_STATUSES as readonly string[]).includes(s);
}

export function isCustomsHold(job: Pick<Job, 'status'>): boolean {
  return job.status === 'CUSTOMS_CLEARANCE' || job.status === 'ON_HOLD';
}

export function isDocsPending(job: Pick<Job, 'status'>): boolean {
  return job.status === 'DOCS_PENDING';
}

export function deptForStatus(status: JobStatus): string {
  switch (status) {
    case 'CUSTOMS_CLEARANCE':
    case 'ON_HOLD':
      return 'Customs';
    case 'DOCS_PENDING':
      return 'Documentation';
    case 'BOOKING_CONFIRMED':
      return 'Sales';
    case 'DELIVERED':
    case 'COMPLETED':
    case 'CLOSED':
      return 'Accounts';
    case 'ENQUIRY':
    case 'QUOTATION':
      return 'Sales';
    default:
      return 'Operations';
  }
}

export function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function unwrapReportRows(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) {
    return raw.filter((x): x is Record<string, unknown> => Boolean(asRecord(x)));
  }
  const r = asRecord(raw);
  if (!r) return [];
  for (const key of [
    'rows',
    'items',
    'data',
    'results',
    'lanes',
    'customers',
    'months',
    'series',
    'breakdown',
    'by_month',
    'by_customer',
    'byMonth',
    'byCustomer',
  ]) {
    const v = r[key];
    if (Array.isArray(v)) {
      return v.filter((x): x is Record<string, unknown> => Boolean(asRecord(x)));
    }
    // Object map e.g. { "2026-01": 12000, "Jan": 8000 } or customer objects
    const asObj = asRecord(v);
    if (asObj && !Array.isArray(v)) {
      const entries = Object.entries(asObj);
      if (!entries.length) continue;
      if (
        entries.every(
          ([, cell]) => typeof cell === 'number' || typeof cell === 'string' || cell == null,
        )
      ) {
        return entries.map(([label, valueCell]) => ({
          label,
          month: label,
          customer: label,
          customer_id: label,
          revenue: valueCell ?? 0,
          amount: valueCell ?? 0,
          value: valueCell ?? 0,
        }));
      }
      if (entries.every(([, cell]) => Boolean(asRecord(cell)))) {
        return entries.map(([key, cell]) => {
          const row = asRecord(cell) ?? {};
          const name = pickString(row, [
            'customer_name',
            'customer',
            'name',
            'party_name',
            'company_name',
            'label',
          ]);
          const amount =
            pickNumber(row, ['revenue', 'amount', 'total', 'sales', 'value', 'gross_revenue']) ?? 0;
          return {
            ...row,
            label: name || key,
            customer: name || key,
            customer_name: name,
            customer_id: pickString(row, ['customer_id', 'party_id', 'id']) || key,
            party_id: pickString(row, ['party_id', 'customer_id', 'id']) || key,
            revenue: amount,
            amount,
            value: amount,
          };
        });
      }
    }
  }
  const nested = asRecord(r.data);
  if (nested) {
    for (const key of ['rows', 'items', 'by_month', 'by_customer', 'months', 'series']) {
      const v = nested[key];
      if (Array.isArray(v)) {
        return v.filter((x): x is Record<string, unknown> => Boolean(asRecord(x)));
      }
    }
  }
  return [];
}

function normKey(key: string): string {
  return key.toLowerCase().replace(/[\s_-]/g, '');
}

export function pickString(row: Record<string, unknown>, candidates: string[]): string | undefined {
  const wanted = candidates.map(normKey);
  for (const [key, value] of Object.entries(row)) {
    if (!wanted.includes(normKey(key))) continue;
    if (value == null) continue;
    const s = String(value).trim();
    if (s) return s;
  }
  return undefined;
}

export function pickNumber(row: Record<string, unknown>, candidates: string[]): number | undefined {
  const wanted = candidates.map(normKey);
  for (const [key, value] of Object.entries(row)) {
    if (!wanted.includes(normKey(key))) continue;
    const n = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}
