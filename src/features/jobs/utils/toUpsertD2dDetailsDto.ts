import type {
  D2dAddress,
  D2dAirDetailsDto,
  D2dAirFormValues,
  D2dClearanceParty,
  D2dSeaDetailsDto,
  D2dSeaFormValues,
} from '../types/d2d.types';
import {
  summarizeAirPackages,
  summarizeSeaContainers,
  summarizeSeaPackages,
} from './d2dCalculations';

/** OpenAPI `UpsertD2dAirDetailsDto` — flat fields for POST/PUT. */
export type UpsertD2dAirDetailsApiDto = {
  origin_airport_id?: string;
  dest_airport_id?: string;
  origin_airport_code?: string;
  dest_airport_code?: string;
  service_level?: string;
  pickup_date?: string;
  pickup_window?: string;
  pickup_vehicle?: string;
  pickup_tail_lift?: boolean;
  pickup_no_dock?: boolean;
  pickup_screening?: boolean;
  delivery_liftgate?: boolean;
  delivery_residential?: boolean;
  delivery_appointment?: boolean;
  delivery_inside?: boolean;
  pieces?: number;
  gross_kg?: number;
  volumetric_kg?: number;
  chargeable_kg?: number;
  known_shipper?: boolean;
  battery_code?: string;
  is_dg?: boolean;
  dg_un_number?: string;
  dg_class?: string;
  dg_packing_group?: string;
  stackable?: boolean;
  pickup_address?: D2dAddress;
  delivery_address?: D2dAddress;
  incoterms?: string;
  hs_code?: string;
  customs_value?: number;
  customs_currency?: string;
  clearance_origin?: boolean;
  clearance_dest?: boolean;
  insurance_required?: boolean;
  insurance_notes?: string;
  master_console_job_id?: string;
  etd?: string;
  packages?: Array<{
    line_no?: number;
    pieces?: number;
    package_type?: string;
    length_cm?: number;
    width_cm?: number;
    height_cm?: number;
    gross_wt_per_piece?: number;
  }>;
};

/** OpenAPI `UpsertD2dSeaDetailsDto`. */
export type UpsertD2dSeaDetailsApiDto = {
  load_type?: 'FCL' | 'LCL';
  pol_port_id?: string;
  pod_port_id?: string;
  shipping_line_id?: string;
  sailing_etd?: string;
  cargo_cutoff?: string;
  cargo_ready_from?: string;
  cargo_ready_to?: string;
  origin_drayage?: string;
  dest_drayage?: string;
  volume_cbm?: number;
  gross_kg?: number;
  weight_measure?: number;
  container_count?: number;
  teu_count?: number;
  is_imdg?: boolean;
  imdg_un_number?: string;
  imdg_class?: string;
  imdg_flashpoint_c?: number;
  is_oog_overweight?: boolean;
  is_ispm15?: boolean;
  pickup_address?: D2dAddress;
  delivery_address?: D2dAddress;
  incoterms?: string;
  hs_code?: string;
  customs_value?: number;
  customs_currency?: string;
  clearance_origin?: boolean;
  clearance_dest?: boolean;
  insurance_required?: boolean;
  insurance_notes?: string;
  master_console_job_id?: string;
  etd?: string;
  containers?: Array<{
    line_no?: number;
    size_type?: string;
    quantity?: number;
    estimated_weight_kg?: number;
    reefer_temp_c?: number;
  }>;
  packages?: Array<{
    line_no?: number;
    packages?: number;
    package_type?: string;
    length_cm?: number;
    width_cm?: number;
    height_cm?: number;
    gross_weight_kg?: number;
  }>;
};

function clearanceIncluded(v?: D2dClearanceParty): boolean | undefined {
  if (!v) return undefined;
  return v === 'INCLUDED';
}

function omitEmpty<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === '') continue;
    if (typeof v === 'number' && !Number.isFinite(v)) continue;
    if (typeof v === 'object' && !Array.isArray(v)) {
      const cleaned = omitEmpty(v as Record<string, unknown>);
      if (Object.keys(cleaned).length === 0) continue;
      out[k] = cleaned;
      continue;
    }
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return out as T;
}

function parseFlashpoint(raw?: string): number | undefined {
  if (!raw?.trim()) return undefined;
  const n = Number.parseFloat(raw.replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : undefined;
}

/** OpenAPI hs_code often minLength 4 — omit short codes rather than 400. */
function hsCodeOrUndef(raw?: string): string | undefined {
  const hs = String(raw ?? '').trim();
  return hs.length >= 4 ? hs : undefined;
}

function uuidOrUndef(raw?: string): string | undefined {
  const v = String(raw ?? '').trim();
  if (!v) return undefined;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    v,
  )
    ? v
    : undefined;
}

/** Only ISO date (YYYY-MM-DD) or datetime — never free-text time windows. */
function dateOrUndef(raw?: string): string | undefined {
  const v = String(raw ?? '').trim();
  if (!v) return undefined;
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v;
  return undefined;
}

/** Form values → OpenAPI air upsert body. */
export function formToUpsertD2dAirDetails(values: D2dAirFormValues): UpsertD2dAirDetailsApiDto {
  const summary = summarizeAirPackages(values.packages ?? []);
  return omitEmpty({
    origin_airport_id: values.origin_port_id || undefined,
    dest_airport_id: values.dest_port_id || undefined,
    service_level: values.air_service_level || undefined,
    pickup_date: dateOrUndef(values.pickup_date),
    pickup_window: values.pickup_time_window || undefined,
    pickup_vehicle: values.first_mile_vehicle || undefined,
    pickup_tail_lift: values.first_mile_tail_lift,
    pickup_no_dock: values.first_mile_no_loading_dock,
    pickup_screening: values.first_mile_airport_screening,
    delivery_liftgate: values.last_mile_tail_lift,
    delivery_residential: values.last_mile_residential,
    delivery_appointment: values.last_mile_appointment_required,
    delivery_inside: values.last_mile_inside_delivery,
    pieces: summary.totalPieces,
    gross_kg: summary.totalGrossWeightKg,
    volumetric_kg: summary.totalVolumetricWeightKg,
    chargeable_kg: summary.chargeableWeightKg,
    known_shipper: values.known_shipper ?? undefined,
    battery_code: values.lithium_batteries || undefined,
    is_dg: values.is_dg,
    dg_un_number: values.dg_un_number || undefined,
    dg_class: values.dg_class || undefined,
    dg_packing_group: values.dg_packing_group || undefined,
    stackable: values.stackable ?? undefined,
    pickup_address: values.pickup_address,
    delivery_address: values.delivery_address,
    incoterms: values.incoterms || undefined,
    hs_code: hsCodeOrUndef(values.hs_code),
    customs_value: values.customs_value,
    customs_currency: values.currency_code
      ? String(values.currency_code).trim().toUpperCase().slice(0, 3)
      : undefined,
    clearance_origin: clearanceIncluded(values.origin_export_clearance),
    clearance_dest: clearanceIncluded(values.destination_import_clearance),
    insurance_required: values.cargo_insurance,
    master_console_job_id: uuidOrUndef(values.master_console_id),
    etd: dateOrUndef(values.etd),
    packages: (values.packages ?? []).map((p, i) =>
      omitEmpty({
        line_no: i + 1,
        pieces: p.pieces,
        package_type: p.pkg_type,
        length_cm: p.length_cm,
        width_cm: p.width_cm,
        height_cm: p.height_cm,
        gross_wt_per_piece: p.gross_wt_per_piece_kg,
      }),
    ),
  });
}

/** Form values → OpenAPI sea upsert body. */
export function formToUpsertD2dSeaDetails(values: D2dSeaFormValues): UpsertD2dSeaDetailsApiDto {
  const isFcl = values.load_type === 'FCL';
  const pkgSummary = summarizeSeaPackages(values.packages ?? []);
  const ctrSummary = summarizeSeaContainers(values.containers ?? []);
  const originDrayage = isFcl ? values.origin_drayage_fcl : values.origin_drayage_lcl;
  const destDrayage = isFcl ? values.dest_drayage_fcl : values.dest_drayage_lcl;

  const readyWindow = values.cargo_ready_time_window?.trim();
  const insuranceNotes = readyWindow
    ? `Cargo ready window: ${readyWindow}`
    : undefined;

  return omitEmpty({
    load_type: values.load_type,
    pol_port_id: uuidOrUndef(values.origin_port_id) || values.origin_port_id || undefined,
    pod_port_id: uuidOrUndef(values.dest_port_id) || values.dest_port_id || undefined,
    shipping_line_id: uuidOrUndef(values.shipping_line_id),
    sailing_etd: dateOrUndef(values.etd),
    cargo_cutoff: dateOrUndef(values.cargo_cutoff),
    cargo_ready_from: dateOrUndef(values.cargo_ready_date),
    // Do not map free-text time windows into cargo_ready_to (date field → 400).
    origin_drayage: originDrayage || undefined,
    dest_drayage: destDrayage || undefined,
    volume_cbm: isFcl ? undefined : pkgSummary.totalCbm,
    gross_kg: isFcl ? ctrSummary.totalGrossCargoWeightKg : pkgSummary.totalGrossWeightKg,
    weight_measure: isFcl ? undefined : pkgSummary.chargeableRevenueTons,
    container_count: isFcl ? ctrSummary.totalContainers : undefined,
    teu_count: isFcl ? ctrSummary.totalTeus : undefined,
    is_imdg: values.is_imdg,
    imdg_un_number: values.imdg_un_number || undefined,
    imdg_class: values.imdg_class || undefined,
    imdg_flashpoint_c: parseFlashpoint(values.imdg_flashpoint),
    is_oog_overweight: values.oog_overweight_permit,
    is_ispm15: values.fumigation_ispm15,
    pickup_address: values.pickup_address,
    delivery_address: values.delivery_address,
    incoterms: values.incoterms || undefined,
    hs_code: hsCodeOrUndef(values.hs_code),
    customs_value: values.customs_value,
    customs_currency: values.currency_code
      ? String(values.currency_code).trim().toUpperCase().slice(0, 3)
      : undefined,
    clearance_origin: clearanceIncluded(values.origin_export_clearance),
    clearance_dest: clearanceIncluded(values.destination_import_clearance),
    insurance_required: values.cargo_insurance,
    insurance_notes: insuranceNotes,
    master_console_job_id: uuidOrUndef(values.master_console_id),
    etd: dateOrUndef(values.etd),
    containers: isFcl
      ? (values.containers ?? []).map((c, i) =>
          omitEmpty({
            line_no: i + 1,
            size_type: c.size_type,
            quantity: c.quantity,
            estimated_weight_kg: c.estimated_cargo_weight_kg,
            reefer_temp_c: c.temperature_c ?? undefined,
          }),
        )
      : undefined,
    packages: !isFcl
      ? (values.packages ?? []).map((p, i) =>
          omitEmpty({
            line_no: i + 1,
            packages: p.packages,
            package_type: p.pkg_type,
            length_cm: p.length_cm,
            width_cm: p.width_cm,
            height_cm: p.height_cm,
            gross_weight_kg: p.gross_weight_kg,
          }),
        )
      : undefined,
  });
}

/**
 * Legacy nested FE DTO → OpenAPI body (for callers that still pass pickup/delivery nests).
 */
export function legacyAirDetailsToApi(
  dto: D2dAirDetailsDto & Record<string, unknown>,
): UpsertD2dAirDetailsApiDto {
  if ('chargeable_kg' in dto || 'pickup_tail_lift' in dto || 'gross_kg' in dto) {
    return omitEmpty({ ...(dto as UpsertD2dAirDetailsApiDto) });
  }
  return omitEmpty({
    origin_airport_id: dto.origin_airport_id,
    dest_airport_id: dto.dest_airport_id,
    service_level: dto.service_level,
    pickup_date: dto.pickup?.date,
    pickup_window: dto.pickup?.time_window,
    pickup_vehicle: dto.pickup?.vehicle,
    pickup_tail_lift: dto.pickup?.tail_lift,
    pickup_no_dock: dto.pickup?.no_loading_dock,
    pickup_screening: dto.pickup?.airport_screening,
    delivery_liftgate: dto.delivery?.tail_lift,
    delivery_residential: dto.delivery?.residential,
    delivery_appointment: dto.delivery?.appointment_required,
    delivery_inside: dto.delivery?.inside_delivery,
    pieces: dto.total_pieces,
    gross_kg: dto.total_gross_weight_kg,
    volumetric_kg: dto.total_volumetric_weight_kg,
    chargeable_kg: dto.chargeable_weight_kg,
    known_shipper: dto.known_shipper ?? undefined,
    battery_code: dto.battery_code,
    is_dg: dto.is_dg,
    dg_un_number: dto.dg_un_number,
    dg_class: dto.dg_class,
    dg_packing_group: dto.dg_packing_group,
    stackable: dto.stackable ?? undefined,
    pickup_address: dto.pickup?.address,
    delivery_address: dto.delivery?.address,
    clearance_origin: clearanceIncluded(dto.clearance?.origin_export),
    clearance_dest: clearanceIncluded(dto.clearance?.destination_import),
    insurance_required: dto.clearance?.insurance,
    packages: (dto.packages ?? []).map((p, i) =>
      omitEmpty({
        line_no: i + 1,
        pieces: p.pieces,
        package_type: p.pkg_type,
        length_cm: p.length_cm,
        width_cm: p.width_cm,
        height_cm: p.height_cm,
        gross_wt_per_piece: p.gross_wt_per_piece_kg,
      }),
    ),
  });
}

export function legacySeaDetailsToApi(
  dto: D2dSeaDetailsDto & Record<string, unknown>,
): UpsertD2dSeaDetailsApiDto {
  if ('origin_drayage' in dto || 'gross_kg' in dto || 'weight_measure' in dto) {
    return omitEmpty({ ...(dto as UpsertD2dSeaDetailsApiDto) });
  }
  return omitEmpty({
    load_type: dto.load_type,
    pol_port_id: dto.pol_port_id,
    pod_port_id: dto.pod_port_id,
    shipping_line_id: dto.shipping_line_id,
    cargo_cutoff: dto.cargo_cutoff,
    cargo_ready_from: dto.cargo_ready_date,
    cargo_ready_to: dto.cargo_ready_time_window,
    origin_drayage: dto.origin_drayage_type,
    dest_drayage: dto.dest_drayage_type,
    volume_cbm: dto.total_cbm,
    gross_kg: dto.total_gross_weight_kg,
    weight_measure: dto.chargeable_revenue_tons,
    container_count: dto.total_containers,
    teu_count: dto.total_teus,
    is_imdg: dto.is_imdg,
    imdg_un_number: dto.imdg_un_number,
    imdg_class: dto.imdg_class,
    imdg_flashpoint_c: parseFlashpoint(dto.imdg_flashpoint),
    is_oog_overweight: dto.oog_overweight_permit,
    is_ispm15: dto.fumigation_ispm15,
    pickup_address: dto.pickup?.address,
    delivery_address: dto.delivery?.address,
    clearance_origin: clearanceIncluded(dto.clearance?.origin_export),
    clearance_dest: clearanceIncluded(dto.clearance?.destination_import),
    insurance_required: dto.clearance?.insurance,
    containers: (dto.containers ?? []).map((c, i) =>
      omitEmpty({
        line_no: i + 1,
        size_type: c.size_type,
        quantity: c.quantity,
        estimated_weight_kg: c.estimated_cargo_weight_kg,
        reefer_temp_c: c.temperature_c ?? undefined,
      }),
    ),
    packages: (dto.packages ?? []).map((p, i) =>
      omitEmpty({
        line_no: i + 1,
        packages: p.packages,
        package_type: p.pkg_type,
        length_cm: p.length_cm,
        width_cm: p.width_cm,
        height_cm: p.height_cm,
        gross_weight_kg: p.gross_weight_kg,
      }),
    ),
  });
}
