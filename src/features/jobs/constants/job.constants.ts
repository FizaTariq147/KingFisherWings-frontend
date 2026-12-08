export const JOB_TYPES = [
  'AIR_EXPORT',
  'AIR_IMPORT',
  'SEA_FCL_EXPORT',
  'SEA_FCL_IMPORT',
  'SEA_LCL_EXPORT',
  'SEA_LCL_IMPORT',
  /** Sea consolidation master (UI type; API maps to SEA_LCL_EXPORT until BE enum lands). */
  'SEA_CONSOLIDATION',
  'LAND',
  'ROAD_FREIGHT',
  'COURIER',
  'CUSTOMS_CLEARANCE',
  'NVOCC_EXPORT',
  'NVOCC_IMPORT',
  'SERVICE_JOB',
  'WAREHOUSE',
] as const;

export type JobType = (typeof JOB_TYPES)[number];

/** Air / courier jobs use airports; sea and others use sea ports. */
export function isAirJobType(jobType?: string | null): boolean {
  const t = (jobType || '').toUpperCase();
  return t.startsWith('AIR_') || t === 'COURIER';
}

/** ROAD_FREIGHT and LAND share CreateJobDto door/scope fields + land-parity ops. */
export function isRoadOrLandJobType(jobType?: string | null): boolean {
  const t = (jobType || '').toUpperCase();
  return t === 'ROAD_FREIGHT' || t === 'LAND';
}

/** Consolidation master job type (and aliases). */
export function isConsolidationJobType(jobType?: string | null): boolean {
  const t = (jobType || '').toUpperCase().replace(/[\s-]+/g, '_');
  return t === 'SEA_CONSOLIDATION' || t === 'CONSOLIDATION';
}

/**
 * OpenAPI CreateJobDto enum does not yet include SEA_CONSOLIDATION —
 * persist as LCL export master so create succeeds.
 */
export function apiJobTypeForCreate(jobType?: string | null): JobType {
  if (isConsolidationJobType(jobType)) return 'SEA_LCL_EXPORT';
  const t = (jobType || '').toUpperCase();
  return (JOB_TYPES as readonly string[]).includes(t) ? (t as JobType) : 'AIR_EXPORT';
}

/**
 * Primary create-job types shown in the UI (matches legacy Create Job wizard).
 * API still accepts LAND / COURIER; those are not in the wizard radio grid.
 */
export const JOB_TYPE_WIZARD_OPTIONS: JobType[] = [
  'AIR_EXPORT',
  'AIR_IMPORT',
  'CUSTOMS_CLEARANCE',
  'SEA_FCL_EXPORT',
  'SEA_FCL_IMPORT',
  'SEA_LCL_EXPORT',
  'SEA_LCL_IMPORT',
  'SEA_CONSOLIDATION',
  'ROAD_FREIGHT',
  'LAND',
  'COURIER',
  'NVOCC_EXPORT',
  'NVOCC_IMPORT',
  'SERVICE_JOB',
  'WAREHOUSE',
];

/** Aligns with OpenAPI ChangeJobStatusDto / status-options catalog. */
export const JOB_STATUSES = [
  'ENQUIRY',
  'QUOTATION',
  'BOOKING_CONFIRMED',
  'APPROVED',
  'OPEN',
  'IN_PROGRESS',
  'DOCS_PENDING',
  'CUSTOMS_CLEARANCE',
  'DELIVERED',
  'COMPLETED',
  'CLOSED',
  'CANCELLED',
  'ON_HOLD',
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export const CONTAINER_STATUSES = [
  'EMPTY',
  'STUFFED',
  'GATED_IN',
  'LOADED',
  'IN_TRANSIT',
  'DISCHARGED',
  'RETURNED',
] as const;

export type ContainerStatus = (typeof CONTAINER_STATUSES)[number];

export const JOB_DOCUMENT_TYPES = [
  'HAWB',
  'MAWB',
  'HBL',
  'MBL',
  'HBL_EXPRESS_RELEASE',
  'FIATA_BL',
  'RIDER_BL',
  'SWITCH_BL',
  'PROXY_BL',
  'BACK_TO_BACK_BL',
  'SURRENDER_NOTICE',
  'STUFFING_REPORT',
  'SAILING_CONFIRMATION',
  'TRANSHIPMENT_CONFIRMATION',
  'BOOKING_CONFIRMATION',
  'CARGO_MANIFEST',
  'PACKING_LIST',
  'COMMERCIAL_INVOICE',
  'CERTIFICATE_OF_ORIGIN',
  'DELIVERY_ORDER',
  'ARRIVAL_NOTICE',
  'PRE_ALERT',
  'CUSTOMS_ENTRY',
  'VGM',
  'SHIPPING_INSTRUCTION',
  'FREIGHT_MANIFEST',
  'JOB_CARD',
  'JOB_PNL',
  'PROFORMA_INVOICE',
  'PRE_CAN',
  'CAN',
  'EXCHANGE_LETTER',
  'UNDERTAKE_LETTER',
  'TRANSPORT_REQUEST',
  'SHIPPING_ADVICE',
  'PROOF_OF_DELIVERY',
  'E_AWB',
  'BARCODE_LABEL',
  'CONSIGNEE_LABEL',
  'JOB_COSTING',
  'FREIGHT_CERTIFICATE',
  'OTHER',
] as const;

export const CUSTOMS_STATUSES = [
  'PENDING',
  'FILED',
  'QUERY',
  'CLEARED',
  'RELEASED',
] as const;

export const CUSTOMS_EXAMINATION_RESULTS = [
  'HELD',
  'RELEASED',
  'SEIZED',
  'QUERY',
] as const;

export type CustomsExaminationResult = (typeof CUSTOMS_EXAMINATION_RESULTS)[number];

export type CustomsStatus = (typeof CUSTOMS_STATUSES)[number];

export type JobDocumentType = (typeof JOB_DOCUMENT_TYPES)[number];

export const DEFAULT_JOB_PAGE_SIZE = 20;

export type JobSegmentKey =
  | 'air-export'
  | 'air-import'
  | 'sea-export'
  | 'sea-import'
  | 'consolidation'
  | 'customs-clearance'
  | 'road-freight';

export const JOB_SEGMENTS: Record<
  JobSegmentKey,
  {
    label: string;
    routePrefix: string;
    permission: 'menu_jobs_air_export' | 'menu_jobs_sea_export' | 'menu_jobs_sea_import';
    jobTypes: JobType[];
    defaultCreateType: JobType;
    /** When true, list API always sends masters_only (consolidation masters). */
    mastersOnly?: boolean;
  }
> = {
  'air-export': {
    label: 'Air Export',
    routePrefix: '/jobs/air-export',
    permission: 'menu_jobs_air_export',
    jobTypes: ['AIR_EXPORT'],
    defaultCreateType: 'AIR_EXPORT',
  },
  'air-import': {
    label: 'Air Import',
    routePrefix: '/jobs/air-import',
    permission: 'menu_jobs_air_export',
    jobTypes: ['AIR_IMPORT'],
    defaultCreateType: 'AIR_IMPORT',
  },
  'sea-export': {
    label: 'Sea Export',
    routePrefix: '/jobs/sea-export',
    permission: 'menu_jobs_sea_export',
    // NVOCC lives under /nvocc — keep in sync with DEPARTMENT_NAV / filterJobTypesByStaffAccess.
    jobTypes: ['SEA_FCL_EXPORT', 'SEA_LCL_EXPORT'],
    defaultCreateType: 'SEA_FCL_EXPORT',
  },
  'sea-import': {
    label: 'Sea Import',
    routePrefix: '/jobs/sea-import',
    permission: 'menu_jobs_sea_import',
    // NVOCC_IMPORT is not a Sea Import grant (staff SEA_* scope must not depend on it).
    jobTypes: ['SEA_FCL_IMPORT', 'SEA_LCL_IMPORT'],
    defaultCreateType: 'SEA_FCL_IMPORT',
  },
  consolidation: {
    label: 'Consolidation',
    routePrefix: '/jobs/consolidation',
    permission: 'menu_jobs_sea_export',
    jobTypes: ['SEA_CONSOLIDATION', 'SEA_LCL_EXPORT', 'SEA_LCL_IMPORT'],
    defaultCreateType: 'SEA_CONSOLIDATION',
    mastersOnly: true,
  },
  'customs-clearance': {
    label: 'Customs Clearance',
    routePrefix: '/jobs/customs-clearance',
    permission: 'menu_jobs_air_export',
    jobTypes: ['CUSTOMS_CLEARANCE'],
    defaultCreateType: 'CUSTOMS_CLEARANCE',
  },
  'road-freight': {
    label: 'Road Freight',
    routePrefix: '/jobs/road-freight',
    permission: 'menu_jobs_air_export',
    jobTypes: ['ROAD_FREIGHT', 'LAND', 'COURIER'],
    defaultCreateType: 'ROAD_FREIGHT',
  },
};

/** Display labels aligned with the Create Job wizard UI. */
export const JOB_TYPE_LABELS: Record<JobType, string> = {
  AIR_EXPORT: 'AIR EXPORT',
  AIR_IMPORT: 'AIR IMPORT',
  SEA_FCL_EXPORT: 'FCL EXPORT',
  SEA_FCL_IMPORT: 'FCL IMPORT',
  SEA_LCL_EXPORT: 'LCL EXPORT',
  SEA_LCL_IMPORT: 'LCL IMPORT',
  SEA_CONSOLIDATION: 'CONSOLIDATION',
  LAND: 'LAND',
  ROAD_FREIGHT: 'ROAD FREIGHT',
  COURIER: 'COURIER',
  CUSTOMS_CLEARANCE: 'CUSTOMS CLEARANCE',
  NVOCC_EXPORT: 'NVOCC EXPORT',
  NVOCC_IMPORT: 'NVOCC IMPORT',
  SERVICE_JOB: 'SERVICE JOB',
  WAREHOUSE: 'WAREHOUSE',
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  ENQUIRY: 'Enquiry',
  QUOTATION: 'Quotation',
  BOOKING_CONFIRMED: 'Booking Confirmed',
  APPROVED: 'Approved',
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  DOCS_PENDING: 'Docs Pending',
  CUSTOMS_CLEARANCE: 'Customs Clearance',
  DELIVERED: 'Delivered',
  COMPLETED: 'Completed',
  CLOSED: 'Closed',
  CANCELLED: 'Cancelled',
  ON_HOLD: 'On Hold',
};

/** Prefer catalog `status_label`, then enum map, then status_code / status. */
export function jobStatusDisplayLabel(job: {
  status?: string | null;
  status_code?: string | null;
  status_label?: string | null;
}): string {
  const label = job.status_label?.trim();
  if (label) return label;
  const status = (job.status || '').trim();
  if (status && status in JOB_STATUS_LABELS) {
    return JOB_STATUS_LABELS[status as JobStatus];
  }
  const code = job.status_code?.trim();
  if (code) return code.replaceAll('_', ' ');
  return status || '—';
}

/** Terminal statuses that support POST /jobs/:id/reopen. */
export const JOB_REOPENABLE_STATUSES: JobStatus[] = [
  'COMPLETED',
  'CLOSED',
  'CANCELLED',
  'DELIVERED',
];

/** Terminal job statuses (not editable; close/reopen paths). */
export const JOB_TERMINAL_STATUSES: JobStatus[] = [
  'COMPLETED',
  'CLOSED',
  'CANCELLED',
];

/** Catalog / change-status code that auto-passes the job to Transport. */
export const PASS_TO_TRANSPORT_STATUS = 'PASS_TO_TRANSPORT';

/** True when status/catalog code is Pass to Transport (requires branch + assignee). */
export function isPassToTransportStatus(status?: string | null): boolean {
  const raw = String(status ?? '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  return raw === 'PASS_TO_TRANSPORT' || raw === 'PASS_TO_TRANSPORTATION';
}
