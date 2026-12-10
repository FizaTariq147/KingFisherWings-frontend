import type { CreateJobFormValues } from '../types/job.types';
import type { D2dAirFormValues, D2dSeaFormValues } from '../types/d2d.types';
import {
  summarizeAirPackages,
  summarizeSeaContainers,
  summarizeSeaPackages,
} from './d2dCalculations';
import {
  formToUpsertD2dAirDetails,
  formToUpsertD2dSeaDetails,
  type UpsertD2dAirDetailsApiDto,
  type UpsertD2dSeaDetailsApiDto,
} from './toUpsertD2dDetailsDto';

function formatAddress(a?: {
  street?: string;
  city?: string;
  postal_code?: string;
  country?: string;
}): string {
  if (!a) return '';
  return [a.street, a.city, a.postal_code, a.country].filter(Boolean).join(', ');
}

function partyLabel(p?: {
  company?: string;
  contact_person?: string;
  phone?: string;
  email?: string;
}): string {
  if (!p) return '';
  return [p.company, p.contact_person, p.phone, p.email].filter(Boolean).join(' · ');
}

/** Build CreateJobDto + nested OpenAPI `d2d_air_details`. */
export function d2dAirToCreatePayload(values: D2dAirFormValues): {
  job: CreateJobFormValues;
  d2d_air_details: UpsertD2dAirDetailsApiDto;
} {
  const summary = summarizeAirPackages(values.packages ?? []);
  const shipperId = values.shipper?.party_id?.trim() || '';
  const consigneeId = values.consignee?.party_id?.trim() || '';
  const d2d_air_details = formToUpsertD2dAirDetails(values);

  const notesParts = [
    values.notes?.trim(),
    partyLabel(values.shipper) ? `Shipper contact: ${partyLabel(values.shipper)}` : '',
    partyLabel(values.consignee)
      ? `Consignee contact: ${partyLabel(values.consignee)}`
      : '',
  ].filter(Boolean);

  const job: CreateJobFormValues = {
    job_type: 'DOOR_TO_DOOR_AIR',
    shipper_id: shipperId,
    consignee_id: consigneeId || undefined,
    branch_id: values.branch_id || undefined,
    company_id: values.company_id || undefined,
    parent_job_id: values.master_console_id || undefined,
    origin_port_id: values.origin_port_id,
    dest_port_id: values.dest_port_id,
    incoterms: values.incoterms || undefined,
    etd: values.etd || undefined,
    commodity: values.commodity,
    hs_code:
      values.hs_code && values.hs_code.trim().length >= 4
        ? values.hs_code.trim()
        : undefined,
    pieces: summary.totalPieces,
    gross_weight: summary.totalGrossWeightKg,
    chargeable_weight: summary.chargeableWeightKg,
    is_dg: Boolean(values.is_dg),
    dg_class: values.dg_class || undefined,
    service_scope: 'DOOR_TO_DOOR',
    origin_door_address: formatAddress(values.pickup_address),
    dest_door_address: formatAddress(values.delivery_address),
    notes: notesParts.join('\n') || undefined,
    customer_remarks: values.customs_value
      ? `Customs value: ${values.customs_value} ${values.currency_code || ''}`.trim()
      : undefined,
    tags: ['door_to_door', 'd2d_air'],
  } as CreateJobFormValues;

  return { job, d2d_air_details };
}

/** Build CreateJobDto + nested OpenAPI `d2d_sea_details` (+ `load_type`). */
export function d2dSeaToCreatePayload(values: D2dSeaFormValues): {
  job: CreateJobFormValues;
  d2d_sea_details: UpsertD2dSeaDetailsApiDto;
} {
  const isFcl = values.load_type === 'FCL';
  const pkgSummary = summarizeSeaPackages(values.packages ?? []);
  const ctrSummary = summarizeSeaContainers(values.containers ?? []);
  const shipperId = values.shipper?.party_id?.trim() || '';
  const consigneeId = values.consignee?.party_id?.trim() || '';
  const d2d_sea_details = formToUpsertD2dSeaDetails(values);
  const firstCtr = values.containers?.[0];

  const job: CreateJobFormValues = {
    job_type: 'DOOR_TO_DOOR_SEA',
    shipper_id: shipperId,
    consignee_id: consigneeId || undefined,
    branch_id: values.branch_id || undefined,
    company_id: values.company_id || undefined,
    parent_job_id: values.master_console_id || undefined,
    origin_port_id: values.origin_port_id,
    dest_port_id: values.dest_port_id,
    incoterms: values.incoterms || undefined,
    etd: values.etd || undefined,
    commodity: values.commodity,
    hs_code:
      values.hs_code && values.hs_code.trim().length >= 4
        ? values.hs_code.trim()
        : undefined,
    pieces: isFcl ? ctrSummary.totalContainers : pkgSummary.totalPackages,
    gross_weight: isFcl
      ? ctrSummary.totalGrossCargoWeightKg
      : pkgSummary.totalGrossWeightKg,
    volume_cbm: isFcl ? undefined : pkgSummary.totalCbm,
    container_count: isFcl ? firstCtr?.quantity : undefined,
    is_dg: Boolean(values.is_imdg),
    dg_class: values.imdg_class || undefined,
    service_scope: 'DOOR_TO_DOOR',
    origin_door_address: formatAddress(values.pickup_address),
    dest_door_address: formatAddress(values.delivery_address),
    notes: values.notes || undefined,
    /** CreateJobDto.load_type — BE maps DOOR_TO_DOOR_SEA + LCL → SEA_LCL_EXPORT. */
    load_type: values.load_type,
    tags: [
      'door_to_door',
      'd2d_sea',
      values.load_type === 'LCL' ? 'd2d_lcl' : 'd2d_fcl',
    ],
  } as CreateJobFormValues;

  return { job, d2d_sea_details };
}
