import { isUuid } from '@/lib/isUuid';
import {
  apiJobTypeForCreate,
  DOOR_TO_DOOR_TAG,
  isDoorToDoorJobType,
} from '../constants/job.constants';
import type { CreateJobDto, Job, UpdateJobDto } from '../types/job.types';
import {
  legacyAirDetailsToApi,
  legacySeaDetailsToApi,
} from './toUpsertD2dDetailsDto';

export const JOB_FORM_DEFAULTS: CreateJobDto = {
  job_type: 'AIR_EXPORT',
  shipper_id: '',
  company_id: '',
  branch_id: '',
  department_id: '',
  parent_job_id: '',
  consignee_id: '',
  billing_party_id: '',
  agent_id: '',
  salesperson_id: '',
  ops_user_id: '',
  origin_port_id: '',
  dest_port_id: '',
  commodity: '',
  hs_code: '',
  gross_weight: undefined,
  chargeable_weight: undefined,
  volume_cbm: undefined,
  pieces: undefined,
  container_type_id: '',
  container_count: undefined,
  incoterms: '',
  is_dg: false,
  dg_class: '',
  notes: '',
  customer_remarks: '',
  tags: [],
  etd: '',
  eta: '',
  service_scope: undefined,
  origin_door_address: '',
  dest_door_address: '',
  cargo_category: undefined,
  client_reference_no: '',
  client_reference_type: '',
  service_job_details: undefined,
};

const UUID_OPTIONAL_KEYS = [
  'company_id',
  'branch_id',
  'department_id',
  'parent_job_id',
  'consignee_id',
  'billing_party_id',
  'agent_id',
  'salesperson_id',
  'ops_user_id',
  'origin_port_id',
  'dest_port_id',
  'container_type_id',
] as const;

const NUMBER_KEYS = [
  'gross_weight',
  'chargeable_weight',
  'volume_cbm',
  'pieces',
  'container_count',
] as const;

function omitEmpty(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === '' || value === null || value === undefined) continue;
    if (typeof value === 'number' && !Number.isFinite(value)) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    if (typeof value === 'object' && !Array.isArray(value)) {
      const cleaned = omitEmpty(value as Record<string, unknown>);
      if (Object.keys(cleaned).length === 0) continue;
      out[key] = cleaned;
      continue;
    }
    out[key] = value;
  }
  return out;
}

/** BE CreateJobDto / UpsertD2d* forbid root `currency_code` (use customs_currency on D2D). */
function stripDisallowedJobCurrencyFields(payload: Record<string, unknown>): void {
  delete payload.currency_code;
  delete payload.currencyCode;
  delete payload.currency;
  // Nested bags occasionally inherit FE form currency_code — never send it.
  for (const key of ['d2d_air_details', 'd2d_sea_details', 'air_details', 'land_details'] as const) {
    const nested = payload[key];
    if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
      const bag = nested as Record<string, unknown>;
      delete bag.currency_code;
      delete bag.currencyCode;
      delete bag.currency;
    }
  }
}

/** Nested UpsertD2d* — avoid OpenAPI 400s (hs length, ISO currency, bad dates). */
function sanitizeD2dNestedDetails(
  mapped: Record<string, unknown>,
): Record<string, unknown> {
  stripDisallowedJobCurrencyFields(mapped);
  const nestedHs = String(mapped.hs_code ?? '').trim();
  if (!nestedHs || nestedHs.length < 4) delete mapped.hs_code;
  else if (nestedHs.length > 12) mapped.hs_code = nestedHs.slice(0, 12);
  const cur = String(mapped.customs_currency ?? '')
    .trim()
    .toUpperCase();
  if (!cur) delete mapped.customs_currency;
  else mapped.customs_currency = cur.slice(0, 3);
  const readyTo = String(mapped.cargo_ready_to ?? '').trim();
  if (readyTo && !/^\d{4}-\d{2}-\d{2}/.test(readyTo)) {
    delete mapped.cargo_ready_to;
  }
  return mapped;
}

const SERVICE_JOB_UUID_KEYS = [
  'linked_freight_job_id',
  'clearing_agent_vendor_id',
  'transporter_vendor_id',
  'issuing_vendor_id',
] as const;

const SERVICE_JOB_DATE_KEYS = [
  'job_date',
  'gd_filing_date',
  'clearance_date',
  'pickup_date',
  'delivery_date',
  'storage_in_date',
  'expected_out_date',
  'submission_date',
  'issue_date',
] as const;

/** Align FE form bag with OpenAPI ServiceJobDetailsDto before POST/PATCH. */
function sanitizeServiceJobDetails(raw: unknown): Record<string, unknown> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const src = raw as Record<string, unknown>;
  const out: Record<string, unknown> = { ...src };

  for (const key of SERVICE_JOB_UUID_KEYS) {
    const v = out[key];
    if (v == null || v === '') {
      delete out[key];
      continue;
    }
    if (typeof v === 'string' && !isUuid(v)) delete out[key];
  }

  for (const key of SERVICE_JOB_DATE_KEYS) {
    const v = String(out[key] ?? '').trim();
    if (!v) {
      delete out[key];
      continue;
    }
    if (!/^\d{4}-\d{2}-\d{2}/.test(v)) delete out[key];
    else out[key] = v.slice(0, 10);
  }

  // OpenAPI: container_numbers is string[]
  const containers = out.container_numbers;
  if (typeof containers === 'string') {
    const list = containers
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (list.length) out.container_numbers = list;
    else delete out.container_numbers;
  } else if (Array.isArray(containers)) {
    const list = containers.map((s) => String(s).trim()).filter(Boolean);
    if (list.length) out.container_numbers = list;
    else delete out.container_numbers;
  } else {
    delete out.container_numbers;
  }

  // OpenAPI: space_volume is string
  if (out.space_volume != null && out.space_volume !== '') {
    out.space_volume = String(out.space_volume);
  } else {
    delete out.space_volume;
  }

  if (Array.isArray(out.warehouse_tasks)) {
    const tasks = out.warehouse_tasks.map((t) => String(t).trim()).filter(Boolean);
    if (tasks.length) out.warehouse_tasks = tasks;
    else delete out.warehouse_tasks;
  }

  const cleaned = omitEmpty(out);
  return Object.keys(cleaned).length ? cleaned : undefined;
}

/**
 * Build Swagger CreateJobDto / UpdateJobDto body.
 * Strips empty strings, NaN, and invalid optional UUIDs (common FE→500 cause).
 */
export function prepareJobPayload(
  values: CreateJobDto | UpdateJobDto,
): Record<string, unknown> {
  const payload: Record<string, unknown> = { ...values };

  if (typeof payload.incoterms === 'string') {
    payload.incoterms = payload.incoterms.trim().toUpperCase();
  }
  if (typeof payload.hs_code === 'string') {
    payload.hs_code = payload.hs_code.trim();
  }
  if (typeof payload.commodity === 'string') {
    payload.commodity = payload.commodity.trim();
  }
  if (Array.isArray(payload.tags)) {
    const tags: string[] = [];
    for (const t of payload.tags) {
      const trimmed = String(t).trim();
      if (trimmed.length > 0) tags.push(trimmed);
    }
    payload.tags = tags.slice(0, 20);
  }

  for (const key of UUID_OPTIONAL_KEYS) {
    const v = payload[key];
    if (v == null || v === '') {
      delete payload[key];
      continue;
    }
    if (typeof v === 'string' && !isUuid(v)) {
      delete payload[key];
    }
  }

  if (typeof payload.shipper_id === 'string' && !isUuid(payload.shipper_id)) {
    // leave for API/validation to reject — required
  }

  for (const key of NUMBER_KEYS) {
    const v = payload[key];
    if (v == null || v === '') {
      delete payload[key];
      continue;
    }
    if (typeof v === 'number' && !Number.isFinite(v)) {
      delete payload[key];
    }
  }

  // FCL: container_count without a valid type is incomplete — drop count
  if (payload.container_count != null && !payload.container_type_id) {
    delete payload.container_count;
  }

  // DG class only meaningful when flagged
  if (payload.is_dg !== true) {
    delete payload.dg_class;
  }

  // SEA_CONSOLIDATION → SEA_LCL_EXPORT; DOOR_TO_DOOR_* → AIR_EXPORT / SEA_*_EXPORT.
  const originalJobType =
    typeof payload.job_type === 'string' ? payload.job_type : undefined;
  const doorToDoor = isDoorToDoorJobType(originalJobType);
  const loadTypeHint = String(
    (payload as Record<string, unknown>).load_type ?? '',
  )
    .trim()
    .toUpperCase();
  if (typeof payload.job_type === 'string') {
    payload.job_type = apiJobTypeForCreate(payload.job_type, {
      load_type: loadTypeHint || undefined,
    });
  }
  if (doorToDoor) {
    payload.service_scope = 'DOOR_TO_DOOR';
    const tags = Array.isArray(payload.tags) ? [...payload.tags] : [];
    if (
      !tags.some(
        (t) =>
          String(t ?? '')
            .trim()
            .toLowerCase()
            .replace(/[\s-]+/g, '_') === DOOR_TO_DOOR_TAG,
      )
    ) {
      tags.push(DOOR_TO_DOOR_TAG);
    }
    const isLcl =
      loadTypeHint === 'LCL' ||
      tags.some(
        (t) =>
          String(t ?? '')
            .trim()
            .toLowerCase()
            .replace(/[\s-]+/g, '_') === 'd2d_lcl',
      );
    const isFcl =
      loadTypeHint === 'FCL' ||
      tags.some(
        (t) =>
          String(t ?? '')
            .trim()
            .toLowerCase()
            .replace(/[\s-]+/g, '_') === 'd2d_fcl',
      );
    if (isLcl && !tags.includes('d2d_lcl')) tags.push('d2d_lcl');
    if (isFcl && !isLcl && !tags.includes('d2d_fcl')) tags.push('d2d_fcl');
    payload.tags = tags;
    // Mapped to concrete SEA_* / AIR_* — load_type is only for DOOR_TO_DOOR_SEA alias.
    delete (payload as Record<string, unknown>).load_type;
    // CreateJobDto.hs_code minLength 4 / maxLength 12.
    const hs = String(payload.hs_code ?? '').trim();
    if (!hs || hs.length < 4) delete payload.hs_code;
    else if (hs.length > 12) payload.hs_code = hs.slice(0, 12);
  }

  // CreateJobDto / UpdateJobDto do not whitelist currency_code (forbidNonWhitelisted).
  // D2D customs currency lives on nested details as customs_currency.
  stripDisallowedJobCurrencyFields(payload);

  // Nested D2D child payloads — OpenAPI UpsertD2d* shapes; strip if empty.
  const airDetails = (payload as Record<string, unknown>).d2d_air_details;
  if (airDetails && typeof airDetails === 'object') {
    const mapped = sanitizeD2dNestedDetails(
      legacyAirDetailsToApi(airDetails as never) as Record<string, unknown>,
    );
    (payload as Record<string, unknown>).d2d_air_details = mapped;
  } else {
    delete (payload as Record<string, unknown>).d2d_air_details;
  }
  const seaDetails = (payload as Record<string, unknown>).d2d_sea_details;
  if (seaDetails && typeof seaDetails === 'object') {
    const mapped = sanitizeD2dNestedDetails(
      legacySeaDetailsToApi(seaDetails as never) as Record<string, unknown>,
    );
    (payload as Record<string, unknown>).d2d_sea_details = mapped;
  } else {
    delete (payload as Record<string, unknown>).d2d_sea_details;
  }

  const jobType = String(payload.job_type ?? '').toUpperCase();
  if (jobType === 'ROAD_FREIGHT' || jobType === 'LAND') {
    delete payload.container_type_id;
    delete payload.container_count;
  }

  if (jobType === 'SERVICE_JOB') {
    delete payload.origin_port_id;
    delete payload.dest_port_id;
    delete payload.etd;
    delete payload.eta;
    delete payload.container_type_id;
    delete payload.container_count;
    delete payload.create_origin_port;
    delete payload.create_dest_port;
    delete payload.incoterms;
    delete payload.service_scope;
    delete payload.origin_door_address;
    delete payload.dest_door_address;
    delete payload.cargo_category;
    const details = sanitizeServiceJobDetails(payload.service_job_details);
    if (details) payload.service_job_details = details;
    else delete payload.service_job_details;
  } else {
    // Do not leak service bag onto Air/Sea/etc creates.
    delete payload.service_job_details;
  }

  // Do not auto-inject billing_party_id — some tenants 500 when it duplicates shipper FK context.

  // Inline CreatePortDto — mutual exclusion with *_port_id (OpenAPI ValidateIf).
  const createOrigin = asCreatePort(payload.create_origin_port);
  if (createOrigin) {
    payload.create_origin_port = createOrigin;
    delete payload.origin_port_id;
  } else {
    delete payload.create_origin_port;
  }
  const createDest = asCreatePort(payload.create_dest_port);
  if (createDest) {
    payload.create_dest_port = createDest;
    delete payload.dest_port_id;
  } else {
    delete payload.create_dest_port;
  }

  return omitEmpty(payload);
}

function asCreatePort(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const r = value as Record<string, unknown>;
  const un_locode = String(r.un_locode ?? '').trim().toUpperCase();
  const name = String(r.name ?? '').trim();
  const country_code = String(r.country_code ?? '').trim().toUpperCase();
  if (un_locode.length < 2 || name.length < 2 || !/^[A-Z]{2}$/.test(country_code)) {
    return null;
  }
  const out: Record<string, unknown> = {
    un_locode,
    name,
    country_code,
  };
  if (typeof r.city === 'string' && r.city.trim()) out.city = r.city.trim();
  if (typeof r.mode === 'string' && r.mode.trim()) out.mode = r.mode.trim().toUpperCase();
  if (typeof r.latitude === 'number' && Number.isFinite(r.latitude)) out.latitude = r.latitude;
  if (typeof r.longitude === 'number' && Number.isFinite(r.longitude)) out.longitude = r.longitude;
  if (typeof r.is_active === 'boolean') out.is_active = r.is_active;
  return out;
}

/** Minimal CreateJobDto for 500 retry (only widely accepted fields). */
export function prepareMinimalJobCreatePayload(
  values: CreateJobDto | UpdateJobDto,
): Record<string, unknown> {
  const full = prepareJobPayload(values);
  const jobType = String(full.job_type ?? '');

  // FCL create seeds sea_fcl_details + milestones; optional FKs/dates often trigger opaque 500s.
  if (/SEA_FCL_/i.test(jobType)) {
    return {
      job_type: full.job_type,
      shipper_id: full.shipper_id,
    };
  }

  // SERVICE_JOB: no ports/containers; keep billing + cargo + nested service_job_details.
  if (jobType === 'SERVICE_JOB') {
    const out: Record<string, unknown> = {
      job_type: full.job_type,
      shipper_id: full.shipper_id,
    };
    for (const key of [
      'company_id',
      'branch_id',
      'department_id',
      'billing_party_id',
      'salesperson_id',
      'ops_user_id',
      'consignee_id',
      'notes',
      'customer_remarks',
      'commodity',
      'hs_code',
      'pieces',
      'gross_weight',
      'volume_cbm',
      'client_reference_no',
      'client_reference_type',
      'service_job_details',
      'tags',
    ] as const) {
      if (full[key] !== undefined) out[key] = full[key];
    }
    return out;
  }

  const keep = [
    'job_type',
    'shipper_id',
    'company_id',
    'branch_id',
    'department_id',
    'billing_party_id',
    'salesperson_id',
    'consignee_id',
    'origin_port_id',
    'dest_port_id',
    'commodity',
    'hs_code',
    'pieces',
    'gross_weight',
    'chargeable_weight',
    'volume_cbm',
    'incoterms',
    'is_dg',
    'etd',
    'eta',
    'notes',
    'customer_remarks',
    'service_scope',
    'origin_door_address',
    'dest_door_address',
    'cargo_category',
  ] as const;
  const out: Record<string, unknown> = {};
  for (const key of keep) {
    if (full[key] !== undefined) out[key] = full[key];
  }
  return out;
}

/** Absolute minimum body — used as last retry when FCL still 500s. */
export function prepareBareJobCreatePayload(
  values: CreateJobDto | UpdateJobDto,
): Record<string, unknown> {
  const full = prepareJobPayload(values);
  return {
    job_type: full.job_type,
    shipper_id: full.shipper_id,
  };
}

export function jobToFormValues(job: Job) {
  return {
    job_type: job.job_type,
    shipper_id: job.shipper_id,
    company_id: job.company_id ?? '',
    branch_id: job.branch_id ?? '',
    department_id: job.department_id ?? '',
    parent_job_id: job.parent_job_id ?? '',
    consignee_id: job.consignee_id ?? '',
    billing_party_id: job.billing_party_id ?? '',
    agent_id: job.agent_id ?? '',
    salesperson_id: job.salesperson_id ?? '',
    ops_user_id: job.ops_user_id ?? '',
    origin_port_id: job.origin_port_id ?? '',
    dest_port_id: job.dest_port_id ?? '',
    commodity: job.commodity ?? '',
    hs_code: job.hs_code ?? '',
    gross_weight: job.gross_weight,
    chargeable_weight: job.chargeable_weight,
    volume_cbm: job.volume_cbm,
    pieces: job.pieces,
    container_type_id: job.container_type_id ?? '',
    container_count: job.container_count,
    incoterms: job.incoterms ?? '',
    is_dg: job.is_dg ?? false,
    dg_class: job.dg_class ?? '',
    notes: job.notes ?? '',
    customer_remarks: job.customer_remarks ?? '',
    tags: job.tags ?? [],
    etd: job.etd ?? '',
    eta: job.eta ?? '',
    service_scope: job.service_scope ?? undefined,
    origin_door_address: job.origin_door_address ?? '',
    dest_door_address: job.dest_door_address ?? '',
    cargo_category: job.cargo_category ?? undefined,
    client_reference_no: job.client_reference_no ?? '',
    client_reference_type: job.client_reference_type ?? '',
    service_job_details: job.service_job_details ?? undefined,
  };
}
