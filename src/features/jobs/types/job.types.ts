import type {
  ContainerStatus,
  JobDocumentType,
  JobStatus,
  JobType,
} from '../constants/job.constants';
import type {
  CreateJobFormValues,
  UpdateJobFormValues,
} from '../schemas/job.schema';

export type { CreateJobFormValues, UpdateJobFormValues } from '../schemas/job.schema';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  /**
   * BE resolveVisibleJobTypes result used for this list.
   * `null` = admin / unrestricted (no job_type filter).
   * omitted on older API builds.
   */
  visible_job_types?: string[] | null;
}

/** Backend GET /jobs/by-category/:category allowed values. */
export const JOB_BY_CATEGORIES = [
  'on_hold',
  'delayed',
  'delivered',
  'cancelled',
  'completed',
  'closed',
  'in_progress',
] as const;

export type JobByCategory = (typeof JOB_BY_CATEGORIES)[number];

export type JobListCategory = JobByCategory | string;

export interface JobListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: JobStatus;
  /**
   * Backend category filter (hold / delayed / delivered / cancelled …).
   * Prefer this over inventing DELAYED as a status enum.
   */
  category?: JobListCategory;
  job_type?: JobType;
  shipper_id?: string;
  consignee_id?: string;
  salesperson_id?: string;
  /**
   * Ops assignee filter (GET /jobs?ops_user_id=).
   * After department pass, assignee lists with ops_user_id=<me> / "Assigned to me".
   * Non-admins may only filter to themselves (BE-enforced).
   */
  ops_user_id?: string;
  branch_id?: string;
  company_id?: string;
  /**
   * Org department filter — admin MIS only.
   * Staff must not send this for ACL; after dept-pass, BE uses actor User.department_id
   * automatically so handoff jobs appear without a department_id query.
   */
  department_id?: string;
  /**
   * Optional explicit “my org dept” list preset (BE uses actor User.department_id).
   * Prefer omitting department_id for staff; use `mine` only when UI needs the preset.
   */
  org_department_scope?: 'mine' | string;
  created_by?: string;
  origin_port_id?: string;
  dest_port_id?: string;
  masters_only?: boolean;
  parent_job_id?: string;
  /** OpenAPI: etd | eta | atd | ata — which date from_date/to_date apply to. */
  date_field?: 'etd' | 'eta' | 'atd' | 'ata';
  from_date?: string;
  to_date?: string;
  order?: 'asc' | 'desc';
  container_number?: string;
  vessel_id?: string;
  shipping_line_id?: string;
  voyage_number?: string;
  container_type_id?: string;
  /** Client-side: filter list to segment job types (not sent if single job_type set). */
  job_types?: JobType[];
  /**
   * Client-only: skip soft-retry / quote hydrate / recent-create merge.
   * Use for dashboard counts & panels so staff totals match admin (no inflate).
   */
  skip_client_hydrate?: boolean;
  vehicle_number?: string;
  trucker_id?: string;
  tracking_number?: string;
}

/** Matches Swagger UpdateAirJobDetailDto / nested air_details. */
export interface JobAirDetail {
  airline_id?: string;
  origin_airport_id?: string;
  dest_airport_id?: string;
  hawb_number?: string;
  mawb_number?: string;
  flight_number?: string;
  flight_status?: string;
  flight_date?: string;
  /** Optional cargo / shipment date (YYYY-MM-DD). */
  shipment_date?: string;
  screened?: boolean;
  screening_ref?: string;
  awb_type?: 'Direct' | 'Back-to-Back' | 'Consol' | string;
  freight_type?: 'Prepaid' | 'Collect' | string;
  conversion_factor?: number;
  pallet_count?: number;
  air_pallet?: AirPalletLineDto[];
  dimensions?: number;
  weight?: number;
}

/** GET/PUT /jobs/:id/air-booking-form — UpsertAirBookingFormDto */
export type AirBookingFormPartyKind = 'SHIPPER' | 'CONSIGNEE' | 'NOTIFY';
export type AirBookingFormEntityKind = 'COMPANY' | 'INDIVIDUAL';

export interface AirBookingFormParty {
  party_kind: AirBookingFormPartyKind;
  full_name?: string;
  address?: string;
  city?: string;
  country?: string;
  entity_kind?: AirBookingFormEntityKind;
  other_details?: string;
}

/** Air pallet line — AirPalletLineDto (booking + compliance). */
export interface AirPalletLineDto {
  pallet_type: string;
  count: number;
  length_cm?: number;
  width_cm?: number;
  height_cm?: number;
  weight_kg?: number;
}

export type AirBookingForm = Record<string, unknown> & {
  air_pallet_type_id?: string;
  pieces?: number;
  gross_weight_kg?: number;
  chargeable_weight_kg?: number;
  volume_cbm?: number;
  pallet_count?: number;
  pallets?: AirPalletLineDto[];
  commodity?: string;
  special_handling?: string;
  notes?: string;
  is_dg?: boolean;
  flight_number?: string;
  /** maxLength 40 */
  flight_status?: string;
  /** maxLength 50 */
  mawb_number?: string;
  /** maxLength 50 */
  hawb_number?: string;
  flight_date?: string;
  origin_airport_code?: string;
  dest_airport_code?: string;
  arrival_flight_number?: string;
  mawb_from_origin?: string;
  agent_at_origin?: string;
  delivery_address?: string;
  customs_value?: number;
  parties?: AirBookingFormParty[];
  mark_complete?: boolean;
};

export type UpdateAirBookingFormDto = {
  admin_override?: boolean;
  stage_override_reason?: string;
  /** @deprecated Not on UpsertAirBookingFormDto — use ULD request APIs */
  air_pallet_type_id?: string;
  pieces?: number;
  gross_weight_kg?: number;
  chargeable_weight_kg?: number;
  volume_cbm?: number;
  pallet_count?: number;
  pallets?: AirPalletLineDto[];
  /** maxLength 500 */
  commodity?: string;
  special_handling?: string;
  notes?: string;
  is_dg?: boolean;
  /** maxLength 20 */
  flight_number?: string;
  /** maxLength 40 */
  flight_status?: string;
  /** maxLength 50 */
  mawb_number?: string;
  /** maxLength 50 */
  hawb_number?: string;
  flight_date?: string;
  /** maxLength 10 — IATA/ICAO code */
  origin_airport_code?: string;
  /** maxLength 10 — IATA/ICAO code */
  dest_airport_code?: string;
  /** maxLength 20 */
  arrival_flight_number?: string;
  /** maxLength 50 */
  mawb_from_origin?: string;
  /** maxLength 200 */
  agent_at_origin?: string;
  delivery_address?: string;
  customs_value?: number;
  parties?: AirBookingFormParty[];
  mark_complete?: boolean;
};

/** PUT /jobs/:id/detail/mawb — UpdateAirMawbDto */
export interface UpdateAirMawbDto {
  flight_no?: string;
  flight_status?: string;
  /** Flight departure date (YYYY-MM-DD). */
  flight_date?: string | null;
  /** Shipment / cargo date (YYYY-MM-DD). */
  shipment_date?: string | null;
  mawb_no?: string;
  hawb_no?: string;
  pallet_count?: number;
  air_pallet?: AirPalletLineDto[];
  /** Volume CBM / dimensions */
  dimensions?: number;
  /** Gross weight kg */
  weight?: number;
}

/** Air planned-container / show-all MAWB payload (AIR_EXPORT / AIR_IMPORT). */
export interface AirMawbPayload {
  flight_no?: string;
  flight_number?: string;
  flight_status?: string;
  flight_date?: string;
  shipment_date?: string;
  mawb_no?: string;
  mawb_number?: string;
  hawb_no?: string;
  hawb_number?: string;
  pallet_count?: number;
  air_pallet?: AirPalletLineDto[];
  pallets?: AirPalletLineDto[];
  dimensions?: number;
  volume_cbm?: number;
  weight?: number;
  gross_weight_kg?: number;
}

export type AirWaybillType = 'MAWB' | 'HAWB';

export interface JobAirWaybill {
  id: string;
  awb_type: AirWaybillType | string;
  awb_number?: string;
  flight_number?: string;
  flight_status?: string;
  shipper_id?: string;
  consignee_id?: string;
  pieces?: number;
  gross_weight?: number;
  dimensions?: string;
  is_draft?: boolean;
  is_original?: boolean;
}

/** POST /jobs/:id/air-waybills — UpsertAirWaybillDto */
export interface UpsertAirWaybillDto {
  awb_type: AirWaybillType;
  awb_number?: string;
  flight_number?: string;
  flight_status?: string;
  shipper_id?: string;
  consignee_id?: string;
  pieces?: number;
  gross_weight?: number;
  dimensions?: string;
  is_draft?: boolean;
  is_original?: boolean;
}

export type UpdateAirWaybillDto = Partial<UpsertAirWaybillDto>;

/**
 * Staff GET/PUT /jobs/:id/air/compliance-form
 * Portal GET/PUT /portal/shipments/:id/compliance-form
 * — UpsertAirComplianceBookingFormDto / SubmitAirComplianceFormDto
 */
export type AirCompliancePartyDto = AirBookingFormParty;

export type UpsertAirComplianceBookingFormDto = {
  date_of_request?: string;
  voyage_ref?: string;
  client_booking_no?: string;
  service_scope?: JobServiceScope | string;
  origin_door_address?: string;
  dest_door_address?: string;
  origin_airport_code?: string;
  dest_airport_code?: string;
  pieces?: number;
  gross_weight_kg?: number;
  net_weight_kg?: number;
  chargeable_weight_kg?: number;
  volume_cbm?: number;
  pallet_count?: number;
  pallets?: AirPalletLineDto[];
  is_dg?: boolean;
  commodity?: string;
  hs_code?: string;
  final_use?: string;
  activity_sector?: 'CIVILIAN' | 'MILITARY' | 'NUCLEAR' | string;
  insurance_details?: string;
  lc_bank_details?: string;
  attach_commercial_invoice?: boolean;
  attach_correspondence?: boolean;
  attach_cod_form?: boolean;
  attach_licence?: boolean;
  booking_agent_line?: string;
  agent_requester_name?: string;
  sq_bl_booking_reference?: string;
  request_details?: string;
  parties?: AirCompliancePartyDto[];
  mark_complete?: boolean;
  consent_accepted?: boolean;
  admin_override?: boolean;
  stage_override_reason?: string;
};

export type AirComplianceForm = Record<string, unknown> & UpsertAirComplianceBookingFormDto;

/** POST /jobs/:id/air/send-invoice — MarkAirInvoiceSentDto */
export type MarkAirInvoiceSentDto = {
  admin_override?: boolean;
  stage_override_reason?: string;
  invoice_id?: string;
};

export type AirWorkflowActionDto = MarkAirInvoiceSentDto & Record<string, unknown>;

export interface AirUldRequest {
  id: string;
  job_id?: string;
  air_pallet_type_id?: string;
  air_pallet_type_code?: string;
  quantity?: number;
  status?: string;
  uld_number?: string;
  issued_at?: string;
  allocated_at?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CreateAirUldRequestDto {
  air_pallet_type_id?: string;
  quantity?: number;
  notes?: string;
  [key: string]: unknown;
}

/** Matches Swagger UpdateSeaFclJobDetailDto / nested sea_fcl_details. */
export interface JobSeaFclDetail {
  shipping_line_id?: string;
  vessel_id?: string;
  voyage_number?: string;
  /** Resolved display label (customer module). */
  shipping_line_name?: string;
  vessel_name?: string;
  hbl_number?: string;
  mbl_number?: string;
  booking_number?: string;
  carrier_booking_ref?: string;
  place_of_receipt?: string;
  place_of_delivery?: string;
  etd?: string;
  eta?: string;
  actual_eta?: string;
  incoterms?: string;
  stuffing_location?: 'CY' | 'CFS' | 'SHIPPER_PREMISES' | string;
  stuffing_date?: string;
  si_cutoff?: string;
  vgm_cutoff?: string;
  cy_cutoff?: string;
  si_submitted_at?: string;
  si_version?: number;
  vgm_submitted_at?: string;
  vgm_method?: 'SM1' | 'SM2' | string;
  port_of_loading_id?: string;
  port_of_discharge_id?: string;
  bl_type?: 'Original' | 'Seaway' | 'Express Release' | 'Surrendered' | string;
  freight_terms?: 'Prepaid' | 'Collect' | 'Third Party' | string;
  transhipment_port?: string;
  sailed_at?: string;
  mbl_number_from_line?: string;
  hbl_number_from_agent?: string;
  customs_entry_number?: string;
  customs_examination_details?: string;
  customs_duty_amount?: number;
  customs_tax_amount?: number;
  customs_clearance_date?: string;
  customs_status?: 'PENDING' | 'FILED' | 'QUERY' | 'CLEARED' | 'RELEASED' | string;
  customs_broker_id?: string;
  linked_export_job_id?: string;
  cfs_storage_rate_per_day?: number;
  cfs_storage_start_date?: string;
}

/** Matches Swagger UpdateSeaLclJobDetailDto / nested sea_lcl_details. */
export interface JobSeaLclDetail {
  shipping_line_id?: string;
  vessel_id?: string;
  voyage_number?: string;
  /** Resolved display label when API/lookup provides it. */
  vessel_name?: string;
  booking_number?: string;
  carrier_booking_ref?: string;
  hbl_number?: string;
  mbl_number?: string;
  place_of_receipt?: string;
  place_of_delivery?: string;
  etd?: string;
  eta?: string;
  actual_eta?: string;
  incoterms?: string;
  freight_terms?: string;
  bl_type?: string;
  port_of_loading_id?: string;
  port_of_discharge_id?: string;
  transhipment_port?: string;
  sailed_at?: string;
  si_cutoff?: string;
  si_submitted_at?: string;
  si_version?: number;
  consolidation_number?: string;
  cfs_warehouse_id?: string;
  cfs_storage_free_days?: number;
  cfs_storage_rate_per_day?: number;
  cfs_storage_start_date?: string;
  storage_rate_basis?: string;
  wms_storage_charge_id?: string;
  customs_broker_id?: string;
  customs_entry_number?: string;
  customs_examination_details?: string;
  customs_duty_amount?: number;
  customs_tax_amount?: number;
  customs_clearance_date?: string;
  customs_status?: string;
  linked_export_job_id?: string;
}

/** Matches Swagger UpdateCourierJobDetailDto / nested courier_details. */
export interface JobCourierDetail {
  courier_vendor_id?: string;
  tracking_number?: string;
  service_type?: string;
  label_format?: string;
  barcode_value?: string;
  pickup_address?: string;
  delivery_address?: string;
  length_cm?: number;
  width_cm?: number;
  height_cm?: number;
  linked_export_job_id?: string;
  linked_import_job_id?: string;
}

/**
 * Nested SERVICE_JOB details - matches OpenAPI ServiceJobDetailsDto.
 * Form UI may keep container_numbers as a comma-separated string; prepareJobPayload
 * sends string[] to the API.
 */
export interface JobServiceJobDetail {
  service_category?: string;
  job_date?: string;
  /** Optional link to an existing Air/Sea/D2D freight job. */
  linked_freight_job_id?: string;
  /** Customs Clearance Only */
  clearance_type?: string;
  port_location?: string;
  carrier_document_ref?: string;
  customs_gd_number?: string;
  gd_filing_date?: string;
  clearance_date?: string;
  clearing_agent_vendor_id?: string;
  /** Local Transportation / Haulage */
  pickup_address?: string;
  pickup_city?: string;
  pickup_contact?: string;
  dropoff_address?: string;
  dropoff_city?: string;
  dropoff_contact?: string;
  vehicle_type?: string;
  /** API: string[]; form edit often uses a single comma-separated string. */
  container_numbers?: string | string[];
  transporter_vendor_id?: string;
  vehicle_reg_no?: string;
  driver_contact?: string;
  pickup_date?: string;
  delivery_date?: string;
  /** Warehousing & VAS */
  warehouse_facility?: string;
  storage_in_date?: string;
  expected_out_date?: string;
  /** OpenAPI types as string; numeric form values are coerced on send. */
  space_volume?: number | string;
  space_unit?: string;
  warehouse_tasks?: string[];
  /** Documentation / Inspection / Fumigation */
  document_certificate_type?: string;
  issuing_authority?: string;
  issuing_vendor_id?: string;
  certificate_reference?: string;
  submission_date?: string;
  issue_date?: string;
  /** Cargo summary extras */
  package_type?: string;
}

/** Matches Swagger UpdateLandJobDetailDto / nested land_details. */
export interface JobLandDetail {
  trucker_id?: string;
  vehicle_number?: string;
  vehicle_type?: string;
  driver_name?: string;
  driver_license?: string;
  origin_city_country?: string;
  destination_city_country?: string;
  etd?: string;
  eta?: string;
  incoterms?: string;
  freight_terms?: string;
  border_origin_country?: string;
  border_destination_country?: string;
  border_declaration_number?: string;
  border_hs_code?: string;
  border_commodity?: string;
  border_declared_value?: number;
  cross_border_docs_required?: boolean;
}

/** Matches Swagger UpdateRoadFreightJobDetailDto / nested road_freight_details. */
export interface JobRoadFreightDetail extends JobLandDetail {
  trailer_number?: string;
  route_notes?: string;
}

export type JobServiceScope =
  | 'DOOR_TO_DOOR'
  | 'DOOR_TO_PORT'
  | 'PORT_TO_DOOR'
  | 'PORT_TO_PORT';

export type JobCargoCategory =
  | 'GENERAL'
  | 'VEHICLES'
  | 'FOOD_PERISHABLE'
  | 'PHARMA'
  | 'CHEMICALS_DG'
  | 'PERSONAL_EFFECTS'
  | 'PROJECT_OOG'
  | 'LIVESTOCK'
  | 'OTHER';

/** Mode booking form party — BookingFormPartyDto. */
export type BookingFormPartyKind =
  | 'SHIPPER'
  | 'CONSIGNEE'
  | 'NOTIFY'
  | 'BILLING'
  | 'AGENT';

export type BookingFormEntityKind = 'COMPANY' | 'INDIVIDUAL';

export interface BookingFormPartyDto {
  party_kind: BookingFormPartyKind | string;
  full_name?: string;
  address?: string;
  city?: string;
  country?: string;
  entity_kind?: BookingFormEntityKind | string;
  other_details?: string;
}

/** Sea FCL containers line — ContainerSizeLineDto. */
export interface ContainerSizeLineDto {
  container_type_id?: string;
  iso_size?: string;
  count: number;
}

/** Warehouse booking stock line — WhStockLineInputDto. */
export interface WhStockLineInputDto {
  sku_code?: string;
  description?: string;
  quantity?: number;
  unit?: string;
  cbm?: number;
}

/**
 * Shared staff mode booking form —
 * Upsert{SeaFcl|SeaLcl|Land|RoadFreight|Courier|Warehouse|CustomsClearance}BookingFormDto.
 * Mode-specific fields are optional and ignored by other modes.
 */
export type ModeBookingForm = Record<string, unknown> & {
  date_of_request?: string;
  client_booking_no?: string;
  voyage_ref?: string;
  service_scope?: JobServiceScope | string;
  origin_door_address?: string;
  dest_door_address?: string;
  commodity?: string;
  hs_code?: string;
  cargo_category?: JobCargoCategory | string;
  is_dg?: boolean;
  dg_class?: string;
  gross_weight_kg?: number;
  net_weight_kg?: number;
  volume_cbm?: number;
  pieces?: number;
  insurance_details?: string;
  request_details?: string;
  attach_commercial_invoice?: boolean;
  attach_packing_list?: boolean;
  attach_bl_awb_copy?: boolean;
  attach_carnet?: boolean;
  attach_vehicle_title?: boolean;
  attach_msds?: boolean;
  attach_dangerous_goods_declaration?: boolean;
  attach_health_veterinary?: boolean;
  attach_fda_moh?: boolean;
  parties?: BookingFormPartyDto[];
  /** null clears; omit leaves unchanged. */
  custom_fields?: Record<string, unknown> | null;
  mark_complete?: boolean;
  consent_accepted?: boolean;
  etd?: string;
  eta?: string;
  incoterms?: string;
  freight_terms?: string;
  /** Sea FCL / LCL */
  pol?: string;
  pod?: string;
  shipper_owned_container?: boolean;
  teu_count?: number;
  containers?: ContainerSizeLineDto[];
  cfs_warehouse?: string;
  /** Land / Road / Courier */
  origin_city_country?: string;
  dest_city_country?: string;
  vehicle_type?: string;
  border_crossing?: string;
  tracking_number?: string;
  /** Warehouse — UpsertWarehouseBookingFormDto */
  warehouse_id?: string;
  warehouse_name?: string;
  expected_inbound_at?: string;
  expected_outbound_at?: string;
  storage_days_requested?: number;
  bonded?: boolean;
  temperature_controlled?: boolean;
  handling_instructions?: string;
  freight_job_id?: string;
  stock_lines?: WhStockLineInputDto[];
  /** Customs Clearance — UpsertCustomsClearanceBookingFormDto */
  direction?: 'IMPORT' | 'EXPORT' | 'TRANSIT' | string;
  border_or_port?: string;
  entry_type?: string;
  declaration_type?: string;
  port_of_entry?: string;
  port_of_exit?: string;
  country_of_origin?: string;
  country_of_destination?: string;
  invoice_value_amount?: number;
  invoice_currency?: string;
  cargo_lines?: CcCargoLineInputDto[];
  attach_coo?: boolean;
  attach_poa?: boolean;
  attach_permit?: boolean;
};

/** Customs booking cargo line — CcCargoLineInputDto. */
export interface CcCargoLineInputDto {
  description?: string;
  hs_code?: string;
  country_of_origin?: string;
  quantity?: number;
  unit?: string;
  value_amount?: number;
  currency_code?: string;
}

export type UpsertSeaFclBookingFormDto = ModeBookingForm;
export type UpsertSeaLclBookingFormDto = ModeBookingForm;
export type UpsertLandBookingFormDto = ModeBookingForm;
export type UpsertRoadFreightBookingFormDto = ModeBookingForm;
export type UpsertCourierBookingFormDto = ModeBookingForm;
export type UpsertWarehouseBookingFormDto = ModeBookingForm;
export type UpsertCustomsClearanceBookingFormDto = ModeBookingForm;

export type StaffBookingFormMode =
  | 'SEA_FCL'
  | 'SEA_LCL'
  | 'LAND'
  | 'ROAD_FREIGHT'
  | 'COURIER'
  | 'WAREHOUSE'
  | 'CUSTOMS_CLEARANCE';

/** Sale / Cost side snapshot when returned on charge lines or composite rows */
export interface JobChargeSideView {
  bill_to?: string;
  bill_to_code?: string;
  bill_to_name?: string;
  vendor?: string;
  vendor_code?: string;
  vendor_name?: string;
  amount?: number;
  qty?: number;
  amount_per_qty?: number;
  currency?: string;
  ex_rate?: number;
  fcy_amount?: number;
  local_amount?: number;
  tax_amount?: number;
  tax_group_code?: string;
  tax_rate_id?: string;
  taxable_amount?: number;
  dr_cr?: 'DR' | 'CR' | string;
  remarks?: string;
  gross_profit?: number;
  /** From JobCostingSaleSideResponseDto / CostSide — drives Edit column. */
  editable?: boolean;
  /** Per-side attachment count (sale vs cost). Do not fall back to line total. */
  attachment_count?: number;
  voucher_no?: string;
  /** UNPAID | PARTIALLY_PAID | PAID when BE sends it on sale/cost side. */
  payment_status?: string;
  paid_amount?: number;
  outstanding_amount?: number;
  /** True when PAYMENT_PROOF auto mark-paid succeeded for this side. */
  marked_paid?: boolean;
}

export interface JobCharge {
  id: string;
  charge_code_id: string;
  charge_code?: string;
  charge_code_name?: string;
  description: string;
  quantity?: number;
  unit_price: number;
  currency_code: string;
  exchange_rate?: number;
  tax_rate_id?: string;
  is_cost?: boolean;
  is_billable?: boolean;
  is_provisional?: boolean;
  /** Pass-through / reimbursable (duty, port charges) - OpenAPI JobCostingChargeSectionResponseDto. */
  is_reimbursable?: boolean;
  party_id?: string;
  party_name?: string;
  line_total?: number;
  /** Dual-sided costing — prefer these over is_cost alone */
  sale_amount?: number;
  cost_amount?: number;
  /** Fresa costing grid extras when API returns them */
  line_no?: number;
  unit?: string;
  pp_cc?: 'PP' | 'CC' | string;
  ofd_type?: string;
  remarks?: string;
  sale_tax_amount?: number;
  cost_tax_amount?: number;
  sale_dr_cr?: string;
  cost_dr_cr?: string;
  gross_profit?: number;
  prorated_status?: string;
  /** Line-level total only — not for sale/cost paperclip badges. */
  attachment_count?: number;
  /** JobCostingGridLineDto.history_count — revision lines */
  history_count?: number;
  sale_voucher_no?: string;
  cost_voucher_no?: string;
  sale?: JobChargeSideView;
  cost?: JobChargeSideView;
}

export interface JobMilestone {
  id: string;
  milestone: string;
  milestone_key?: string;
  planned_date?: string;
  actual_date?: string;
  completed_at?: string;
  description?: string;
  is_completed?: boolean;
  notes?: string;
}

export interface JobNote {
  id: string;
  note: string;
  is_private?: boolean;
  is_pinned?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type JobContainerKind = 'PLANNED' | 'ACTUAL';

export interface JobContainer {
  id: string;
  container_type_id: string;
  /** Resolved from nested master / API when present — prefer over id/code in UI. */
  container_type_name?: string;
  /** Type code / ISO size (e.g. 20GP) — preferred for create writes. */
  container_type_code?: string;
  iso_size?: string;
  /** OpenAPI CreateJobContainerDto.container_kind — Planned vs Actual tab lines. */
  container_kind?: JobContainerKind;
  container_number?: string;
  seal_number?: string;
  /** Legacy enum column when code matches system value. */
  status?: ContainerStatus | string;
  /** Tenant catalog code (system seed or custom). */
  status_code?: string;
  tare_weight?: number;
  max_payload?: number;
  cubic_capacity?: number;
  gross_weight?: number;
  vgm_weight?: number;
  cbm?: number;
  is_soc?: boolean;
  gate_in_at?: string;
  created_at?: string;
  updated_at?: string;
}

/** GET /jobs/container-statuses — system + custom catalog rows. */
export interface ContainerStatusCatalogOption {
  id?: string;
  code: string;
  label: string;
  is_system?: boolean;
  is_custom?: boolean;
  is_active?: boolean;
  sort_order?: number;
}

/** POST /jobs/container-statuses — CreateStatusCatalogDto (label required). */
export interface CreateContainerStatusCatalogDto {
  label: string;
  code?: string;
  is_active?: boolean;
  sort_order?: number;
}

export type UpdateContainerStatusCatalogDto = Partial<{
  label: string;
  is_active: boolean;
  sort_order: number;
}>;

export interface JobCargo {
  id: string;
  container_id?: string;
  /** Prefer over container_id when linking cargo to a container. */
  container_number?: string;
  consignee_id?: string;
  commodity?: string;
  hs_code?: string;
  description?: string;
  marks_numbers?: string;
  packages?: number;
  gross_weight?: number;
  measurement?: number;
}

export interface JobDocument {
  id: string;
  document_type: JobDocumentType | string;
  file_name: string;
  file_url?: string;
  reference_number?: string;
  s3_key?: string;
  file_size?: number;
  mime_type?: string;
  status?: string;
  is_finalized?: boolean;
  /** Relative API path e.g. /jobs/:id/documents/:documentId/download */
  download_path?: string;
  download_url?: string;
  /** When false, View/Download PDF should be disabled. */
  can_download?: boolean;
}

export interface JobBillOfLading {
  id: string;
  bl_type: string;
  bl_number?: string;
  is_original?: boolean;
  is_surrendered?: boolean;
  is_draft?: boolean;
  is_express_release?: boolean;
}

export interface JobStuffingRecord {
  id: string;
  container_id?: string;
  supervisor_name: string;
  stuffing_date: string;
  location?: string;
  goods_condition?: string;
  notes?: string;
}

export interface JobDeposit {
  id: string;
  deposit_type: string;
  deposit_amount: number;
  currency_code?: string;
  deposit_receipt_number?: string;
  deposit_expiry_date?: string;
  remarks?: string;
}

export interface JobPnl {
  revenue?: number;
  cost?: number;
  gross_profit?: number;
  currency_code?: string;
  lines?: Array<Record<string, unknown>>;
  /** GET /jobs/:id/pnl — dual-sided breakdown */
  revenue_lines?: Array<Record<string, unknown>>;
  cost_lines?: Array<Record<string, unknown>>;
}

/** Fresa GET /jobs/:id/detail action flags. */
export interface JobActions {
  can_change_status?: boolean;
  /** Transport handoff / jobs.update — POST /jobs/status-catalog (custom status). */
  can_create_custom_status?: boolean;
  /**
   * Direct POST /jobs/:id/reopen — Tenant Admin only.
   * Staff use can_request_reopen → reopen-requests instead.
   */
  can_reopen?: boolean;
  /** Staff with jobs.update may create a PENDING reopen request while CLOSED/terminal. */
  can_request_reopen?: boolean;
  /** Tenant Admin only — approve pending reopen request. */
  can_approve_reopen?: boolean;
  /** Tenant Admin only — reject pending reopen request. */
  can_reject_reopen?: boolean;
  can_stop?: boolean;
  can_resume?: boolean;
  can_close?: boolean;
  can_cancel?: boolean;
  /** Real jobs.closed_delivery.edit permission when job is closed */
  can_edit_closed_delivery?: boolean;
  can_edit?: boolean;
  can_delete?: boolean;
  can_copy?: boolean;
  can_gpum?: boolean;
  can_status_options?: boolean;
  can_documents?: boolean;
  can_invoices?: boolean;
  can_pnl?: boolean;
  can_milestones?: boolean;
  /** Track & Trace (linked shipment tracking / public /track / milestones). */
  can_tracking?: boolean;
  can_notes?: boolean;
  can_vendor_offers?: boolean;
  can_logistics?: boolean;
  can_cargo?: boolean;
  can_bl?: boolean;
  can_stuffing?: boolean;
  can_sea_scans?: boolean;
  can_vouchers?: boolean;
  can_house?: boolean;
  can_house_jobs?: boolean;
  can_cc_details?: boolean;
  can_cc_lines?: boolean;
  can_cc_checklist?: boolean;
  can_cc_declaration?: boolean;
  can_cc_queries?: boolean;
  can_cc_finance?: boolean;
  /** Sea ↔ air isolation (GET detail actions). */
  can_edit_air_fields?: boolean;
  can_edit_sea_fields?: boolean;
  /**
   * Handoff-dept limited ops surface (containers / assign trucker / port-token).
   * Set when actor’s only path is org-dept or assignee handoff (not full ops).
   */
  can_view_containers?: boolean;
  can_assign_trucker?: boolean;
  can_port_token?: boolean;
  /** Upload docs allowed on handoff-limited surface. */
  can_upload_docs?: boolean;
  can_documents?: boolean;
  /**
   * Costing visibility from User.can_see_sales / can_see_cost (Tenant Admin → both).
   * neither → no costing tab; sale-only / cost-only / both.
   */
  can_view_costing?: boolean;
  can_view_sale?: boolean;
  can_view_cost?: boolean;
  /** `handoff_limited` | `full` — strip costing/show_all/finance when handoff_limited. */
  view_mode?: 'full' | 'handoff_limited' | string;
  /** Permitted status values when provided by backend. */
  allowed_statuses?: string[];
  raw?: Record<string, unknown>;
  [key: string]: boolean | string | string[] | Record<string, unknown> | undefined;
}

export type JobReopenRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** POST /jobs/:id/reopen-requests */
export interface CreateJobReopenRequestDto {
  reason: string;
  target_status?: JobStatus | string;
}

/** POST /jobs/reopen-requests/:id/approve|reject */
export interface ReviewJobReopenRequestDto {
  notes?: string | null;
  /** Required when rejecting (minLength 3). */
  reason?: string;
}

export interface JobReopenRequestListParams {
  status?: JobReopenRequestStatus;
  job_id?: string;
  page?: number;
  limit?: number;
}

export interface JobReopenRequest {
  id: string;
  job_id: string;
  tenant_id?: string;
  requested_by?: string;
  requested_by_name?: string;
  reason: string;
  target_status?: string;
  status: JobReopenRequestStatus | string;
  reviewed_by?: string | null;
  reviewed_by_name?: string | null;
  review_notes?: string | null;
  reviewed_at?: string | null;
  created_at?: string;
  updated_at?: string;
  job_number?: string;
  job_status?: string;
  job_type?: string;
  job?: {
    id: string;
    job_number?: string;
    status?: string;
    job_type?: string;
  } | null;
}

export interface JobReopenRequestListResult {
  items: JobReopenRequest[];
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface JobDetailTab {
  key: string;
  label?: string;
}

export interface JobStatusOption {
  value: string;
  label: string;
  /** Approved / Open / Closed grouping when API returns groups. */
  group?: string;
  /** Catalog code persisted on the entity (`status_code`). */
  code?: string;
  /** System enum this custom/system row maps to for gates/reports. */
  maps_to_system_status?: string;
  is_system?: boolean;
  is_custom?: boolean;
  is_active?: boolean;
}

export interface ChangeJobStatusDto {
  /** Catalog code or system enum — backend resolves status_code + enum status. */
  status: JobStatus | string;
  reason?: string;
  /**
   * Required when status/catalog code is PASS_TO_TRANSPORT — same fields as department pass.
   * Department resolves to org TRANSPORT on the server.
   */
  branch_id?: string;
  branch_name?: string;
  user_id?: string;
  user_name?: string;
  department_id?: string;
  department_name?: string;
  notes?: string | null;
}

/**
 * GET /jobs/accounts — finance/accounts aggregate (COMPLETED / DELIVERED / CLOSED).
 * API query whitelist: page, limit, search, branch_id, from_date, to_date.
 * `status` / `order` are FE-only (status → GET /jobs fallback; order → client sort).
 */
export interface AccountsJobListParams {
  page?: number;
  limit?: number;
  search?: string;
  /** FE-only — not accepted by GET /jobs/accounts (uses GET /jobs). */
  status?: JobStatus | string;
  branch_id?: string;
  from_date?: string;
  to_date?: string;
  /** FE-only — not accepted by GET /jobs/accounts. */
  order?: 'asc' | 'desc';
}

export interface AccountsJobRow {
  id: string;
  job_number?: string;
  job_type?: string;
  status?: string;
  branch_id?: string;
  branch_name?: string;
  party_name?: string;
  shipper_name?: string;
  consignee_name?: string;
  etd?: string;
  eta?: string;
  completed_at?: string;
  closed_at?: string;
  has_sale_invoice?: boolean;
  has_purchase_invoice?: boolean;
  currency_code?: string;
}

export interface AccountsJobListResult {
  jobs: AccountsJobRow[];
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

/** Tenant-admin status catalog create/update body. */
export interface UpsertStatusCatalogDto {
  code?: string;
  label: string;
  maps_to_system_status?: string;
  is_active?: boolean;
  is_terminal?: boolean;
  sort_order?: number;
  /** When set, BE applies the new custom status to this job immediately. */
  job_id?: string;
  /** Alias of job_id accepted by POST /jobs/status-catalog. */
  apply_to_job_id?: string;
}

export interface ReopenJobDto {
  status?: JobStatus | string;
  reason?: string;
}

/** POST /jobs/:id/stop — status → ON_HOLD (Nest forbidNonWhitelisted: use `reason`, not hold_reason). */
export interface StopJobDto {
  /** Stop DTO field accepted by backend. */
  reason?: string;
  /** @deprecated Mapped to `reason` in jobService.stop — do not send as hold_reason. */
  hold_reason?: string;
  expected_release_at?: string;
  /** Optional hold timestamp (ISO). */
  held_at?: string;
}

/** POST /jobs/:id/resume — restore from ON_HOLD (default status IN_PROGRESS). */
export interface ResumeJobDto {
  resume_reason: string;
  status?: JobStatus | string;
}

/** PATCH /jobs/:id/hold — update hold metadata while ON_HOLD. */
export interface PatchJobHoldDto {
  /** Prefer `reason` for APIs that reject hold_reason. */
  reason?: string;
  /** @deprecated Mapped to `reason` when sending. */
  hold_reason?: string;
  expected_release_at?: string | null;
  held_at?: string | null;
}

export interface UpsertJobPartyReferenceDto {
  party_role?:
    | 'CLIENT'
    | 'CUSTOMER'
    | 'SHIPPER'
    | 'CONSIGNEE'
    | 'NOTIFY'
    | 'BILLING_PARTY'
    | 'AGENT'
    | 'OVERSEAS_AGENT'
    | 'VENDOR'
    | string;
  party_id?: string;
  reference_type: 'PO_NUMBER' | 'CUSTOMER_REF' | 'OTHER' | string;
  reference_no: string;
}

export interface PatchJobDimensionsDto {
  commodity_description?: string;
  hs_code?: string;
}

/** POST /jobs/:id/organizations — AddJobOrganizationDto */
export interface AddJobOrganizationDto {
  org_type: string;
  party_id?: string;
  create_party?: Record<string, unknown>;
  is_primary_customer?: boolean;
}

/** PUT /jobs/:id/organizations/:orgType */
export interface ReplaceJobOrganizationDto {
  party_id?: string;
  create_party?: Record<string, unknown>;
  is_primary_customer?: boolean;
}

/** POST /jobs/:id/organizations/copy-from */
export interface CopyJobOrganizationsDto {
  source_job_id?: string;
  overwrite?: boolean;
}

/** POST /jobs/:id/dimensions — UpsertJobDimensionLineDto */
export interface UpsertJobDimensionLineDto {
  line_no?: number;
  length_unit?: string;
  length?: number;
  width?: number;
  height?: number;
  no_of_pcs?: number;
  package_type?: string;
  g_weight?: number;
  g_weight_unit?: string;
  v_weight?: number;
  v_weight_unit?: string;
  n_weight?: number;
  n_weight_unit?: string;
  total_weight?: number;
  total_weight_unit?: string;
  volume?: number;
  volume_unit?: string;
  hs_code?: string;
  dimension_type?: string;
  quantity?: number;
  currency_code?: string;
  goods_value?: number;
  total_value?: number;
  [key: string]: unknown;
}

export type UpdateJobDimensionLineDto = UpsertJobDimensionLineDto;

/** PUT /jobs/:id/dimensions/bulk */
export interface BulkJobDimensionsDto {
  lines: UpsertJobDimensionLineDto[];
  replace_all?: boolean;
  sync_to_cargo?: boolean;
}

/** POST /jobs/:id/dimensions/upload/confirm */
export interface ConfirmDimensionUploadDto {
  lines: UpsertJobDimensionLineDto[];
  replace_all?: boolean;
}

/** POST /jobs/:id/dimensions/upload/paste */
export interface PasteDimensionUploadDto {
  content: string;
  confirm?: boolean;
  replace_all?: boolean;
}

/** POST /jobs/:id/dimensions/sync-to-cargo */
export interface SyncDimensionsToCargoDto {
  line_ids?: string[];
  prune_orphans?: boolean;
}

/** PATCH /jobs/:id/department — prefer *_name fields from lookups dropdowns. */
export interface PatchJobDepartmentDto {
  company_name?: string;
  branch_name?: string;
  department_name?: string;
  salesperson_name?: string;
  /** @deprecated Prefer *_name — kept for older payloads */
  branch_id?: string;
  company_id?: string;
  department_id?: string;
  salesperson_id?: string;
}

/**
 * POST /jobs/:id/department/pass — PassJobDepartmentDto.
 * Provide department + branch + user via id and/or name (all three required).
 */
export interface PassJobDepartmentDto {
  department_id?: string;
  department_name?: string;
  branch_id?: string;
  branch_name?: string;
  user_id?: string;
  user_name?: string;
  notes?: string | null;
}

/** GET /jobs/:id/detail/department (and related) — handoff fields. */
export interface JobDepartmentTabMeta {
  ops_user_id?: string;
  ops_user_name?: string;
  can_pass?: boolean;
  path_hints?: Record<string, string> | string[];
}

/** GET /jobs/lookups/dropdowns */
export interface JobLookupNamedOption {
  name: string;
  /** Present when lookups return user/org UUIDs (preferred for pass). */
  id?: string;
  code?: string;
  email?: string;
}

export interface JobLookupsDropdowns {
  companies: JobLookupNamedOption[];
  branches: JobLookupNamedOption[];
  departments: JobLookupNamedOption[];
  salespeople: JobLookupNamedOption[];
  employees: JobLookupNamedOption[];
}

/** POST /jobs/:id/exchange-rates */
export interface UpsertJobExchangeRateDto {
  currency_code: string;
  exchange_rate: number;
  effective_date?: string;
  source?: string;
  apply_to_charges?: boolean;
}

/** POST/PATCH /jobs/:id/routing-legs */
export interface UpsertJobRoutingLegDto {
  leg_sequence?: number;
  transport_mode?: string;
  port_id?: string;
  /** UUID optional when origin_port_name / origin_port_code is sent. */
  origin_port_id?: string;
  origin_port_name?: string;
  origin_port_code?: string;
  /** UUID optional when dest_port_name / dest_port_code is sent. */
  dest_port_id?: string;
  dest_port_name?: string;
  dest_port_code?: string;
  etd?: string;
  eta?: string;
  /** UUID optional when carrier_name is sent. */
  carrier_id?: string;
  carrier_name?: string;
  vessel_name?: string;
  voyage_number?: string;
}

/** POST/PATCH /jobs/:id/customs-refs */
export interface UpsertJobCustomsRefDto {
  sb_number?: string;
  boe_number?: string;
  customs_house?: string;
  customs_status?: string;
  filed_at?: string;
  cleared_at?: string;
  on_hold?: boolean;
  held_at?: string | null;
  inspection_at?: string | null;
  inspection_notes?: string | null;
  released_at?: string | null;
  remarks?: string;
}

/** Ops stop/hold snapshot returned on customs detail tab. */
export interface JobCustomsJobHold {
  on_hold?: boolean;
  status?: string;
  hold_reason?: string;
  held_at?: string;
  expected_release_at?: string;
  resume_reason?: string;
  resumed_at?: string;
  raw?: Record<string, unknown>;
}

/** PUT /jobs/:id/gpum — employee_name is full name or email from dropdown. */
export interface JobGpumLineDto {
  employee_name: string;
  gp_percent: number;
  /** @deprecated Prefer employee_name */
  user_id?: string;
}

export interface PutJobGpumDto {
  allocations: JobGpumLineDto[];
}

/** 1st / 2nd voyage leg on tracking profile. */
export interface JobTrackingLegDto {
  leg_no?: number;
  vessel_name?: string;
  voyage_number?: string;
  imo?: string;
  label?: string;
  pol?: string;
  pod?: string;
  /** Air legs — persisted on profile and surfaced in Track & Trace. */
  airline_name?: string;
  flight_number?: string;
  arrival_flight_number?: string;
  mawb_number?: string;
  hawb_number?: string;
  flight_date?: string;
  flight_status?: string;
  etd?: string;
  eta?: string;
}

/** Port-of-call stop (ORIGIN / DEST / TRANSHIP / CALL). */
export interface JobTrackingPortOfCallDto {
  role?: string;
  port_name?: string;
  un_locode?: string;
  eta?: string | null;
  ata?: string | null;
  etd?: string | null;
  atd?: string | null;
  vessel_name?: string;
  voyage_number?: string;
  note?: string;
}

export interface JobTrackingContainerEventDto {
  event_code?: string;
  label?: string;
  occurred_at?: string | null;
  place?: string;
  container_no?: string;
}

/** Cargo Info → Arrival Report Status row. */
export interface ArrivalReportStatusRowDto {
  status?: string;
  sending_time?: string | null;
  receipt_time?: string | null;
  container_no?: string;
  sub_container_no?: string;
  vessel_name?: string;
  voyage_no?: string;
  imo?: string;
}

/** Cargo Info → Customs Status row. */
export interface CustomsStatusRowDto {
  carrier_operator?: string;
  customs_released?: boolean;
  sub_customs_no?: string;
  quantity?: number;
  weight?: number;
  volume?: number;
  customs_declaration_no?: string;
  customs_inspection_status?: string;
  customs_inspection_time?: string | null;
}

/** Pre-manifest → Manifest Status row. */
export interface ManifestStatusRowDto {
  sub_customs_no?: string;
  status?: string;
  sending_time?: string | null;
  receipt_receiving_time?: string | null;
  container_no?: string;
  vessel_name?: string;
  voyage_no?: string;
  imo?: string;
}

/** Section 3 — QTY / G.W. / VOL. */
export interface QtyGwVolDto {
  quantity?: number | null;
  gross_weight?: number | null;
  net_weight?: number | null;
  volume?: number | null;
  chargeable_weight?: number | null;
  qty_unit?: string;
  weight_unit?: string;
  volume_unit?: string;
  lines?: Record<string, unknown>[];
}

/**
 * PUT /jobs/:id/tracking/profile — staff tracking enrichment.
 * Public `/track` and staff `GET /jobs/:id/tracking` return the same shape.
 */
export interface UpsertJobTrackingProfileDto {
  /** B/L shown on track header (override or seeded from HBL/MBL/HAWB). */
  bl_number?: string | null;
  origin_port?: string | null;
  /** Alias of origin_port. */
  origin_label?: string | null;
  dest_port?: string | null;
  /** Alias of dest_port. */
  dest_label?: string | null;
  at_before?: string | null;
  terminal_cutoff_at?: string | null;
  /** Air — primary flight / AWB (BE tracking-profile DTO should accept these). */
  airline_name?: string | null;
  flight_number?: string | null;
  arrival_flight_number?: string | null;
  mawb_number?: string | null;
  hawb_number?: string | null;
  flight_date?: string | null;
  flight_status?: string | null;
  /** 1st leg = leg_no 1, 2nd leg = leg_no 2. */
  legs?: JobTrackingLegDto[];
  port_of_call?: JobTrackingPortOfCallDto[];
  container_events?: JobTrackingContainerEventDto[];
  arrival_report?: ArrivalReportStatusRowDto[];
  customs_status?: CustomsStatusRowDto[];
  /** Job snapshot + staff overrides. */
  detailed_data?: Record<string, unknown>;
  pre_manifest?: ManifestStatusRowDto[];
  qty_gw_vol?: QtyGwVolDto;
}

/** GET /jobs/:id/tracking/profile — empty / job-seeded on first open. */
export interface JobTrackingProfile extends UpsertJobTrackingProfileDto {
  id?: string;
  job_id?: string;
}

export interface JobGpumAllocation {
  employee_name: string;
  gp_percent: number;
  id?: string;
  /** @deprecated Prefer employee_name */
  user_id?: string;
  user_name?: string;
}

export interface JobGpumResult {
  allocations: JobGpumAllocation[];
  employees: JobLookupNamedOption[];
}

export interface CalculateStorageChargesDto {
  storage_upto_date: string;
}

export interface ConfirmStorageChargesDto {
  storage_upto_date: string;
  line_keys?: number[];
}

export type JobChargeAttachmentSide = 'CHARGE' | 'SALE' | 'COST';

/** Costing attachment purpose — PAYMENT_PROOF can auto mark-paid when tenant setting is on. */
export type JobChargeAttachmentPurpose = 'GENERAL' | 'PAYMENT_PROOF';

export interface CreateJobChargeAttachmentDto {
  file_name?: string;
  file_url?: string;
  s3_key?: string;
  file_size?: number;
  mime_type?: string;
  side?: JobChargeAttachmentSide;
  purpose?: JobChargeAttachmentPurpose;
  visible_to_customer?: boolean;
  visible_to_vendor?: boolean;
  downloadable_by_customer?: boolean;
  downloadable_by_vendor?: boolean;
  amount_claimed?: string;
  payment_date?: string;
  reference_number?: string;
  notes?: string;
}

export interface JobChargeAttachment {
  id?: string;
  file_name: string;
  file_url: string;
  s3_key?: string;
  file_size?: number;
  mime_type?: string;
  side?: JobChargeAttachmentSide | string;
  purpose?: JobChargeAttachmentPurpose | string;
  visible_to_customer?: boolean;
  visible_to_vendor?: boolean;
  downloadable_by_customer?: boolean;
  downloadable_by_vendor?: boolean;
  /** Relative API download path when present. */
  download_path?: string;
  download_url?: string;
  /** True when purpose=PAYMENT_PROOF auto-ran mark-paid successfully. */
  marked_paid?: boolean;
  /** Soft warning when auto mark-paid was skipped / failed. */
  mark_paid_warning?: string;
  created_at?: string;
}

export interface Job {
  id: string;
  job_number?: string;
  job_type: JobType;
  status: JobStatus;
  /** Catalog code when custom statuses are enabled (maps to `status` enum). */
  status_code?: string;
  /** Catalog / custom display label from show_all / header (prefer over enum map). */
  status_label?: string;
  company_id?: string;
  branch_id?: string;
  department_id?: string;
  parent_job_id?: string;
  /** Linked continuum records when returned by the API. */
  quotation_id?: string;
  quotation_number?: string;
  shipment_id?: string;
  shipment_number?: string;
  enquiry_id?: string;
  enquiry_number?: string;
  currency_code?: string;
  shipper_id: string;
  shipper_name?: string;
  /**
   * Commercial client (organizations CLIENT) — distinct from shipper / billing.
   * Prefer over shipper_name when list/detail embeds it.
   */
  client_id?: string;
  client_name?: string;
  consignee_id?: string;
  consignee_name?: string;
  billing_party_id?: string;
  agent_id?: string;
  agent_name?: string;
  salesperson_id?: string;
  salesperson_name?: string;
  branch_name?: string;
  company_name?: string;
  department_name?: string;
  billing_party_name?: string;
  ops_user_name?: string;
  ops_user_id?: string;
  /** User id that created the job (My jobs / creator filters). */
  created_by?: string;
  origin_port_id?: string;
  dest_port_id?: string;
  origin_port_code?: string;
  dest_port_code?: string;
  commodity?: string;
  /** Dimension tab — commodity description (PATCH /jobs/:id/dimensions). */
  commodity_description?: string;
  /** Freight payable at (show_all / commercial header). */
  freight_payable_at?: string;
  /** Chargeable units (distinct from chargeable_weight). */
  chargeable_units?: number;
  hs_code?: string;
  gross_weight?: number;
  chargeable_weight?: number;
  volume_cbm?: number;
  pieces?: number;
  container_type_id?: string;
  container_count?: number;
  incoterms?: string;
  is_dg?: boolean;
  dg_class?: string;
  notes?: string;
  customer_remarks?: string;
  tags?: string[];
  /** Tenant job_date_source (ETD/ETA/System) applied on create / generate-job. */
  job_date?: string;
  /** Universal job barcode (CODE128 value used on labels / scans). */
  barcode?: string;
  barcode_value?: string;
  etd?: string;
  eta?: string;
  /** Hold / resume metadata (enriched when status is or was ON_HOLD). */
  hold_reason?: string;
  held_at?: string;
  expected_release_at?: string;
  resume_reason?: string;
  resumed_at?: string;
  /** User reason from POST /jobs/:id/close (BE must persist). */
  close_reason?: string;
  closed_at?: string;
  /** User reason from POST /jobs/:id/cancel (BE must persist). */
  cancel_reason?: string;
  cancelled_at?: string;
  /**
   * Job-level ops identity (show_all / EDI / portal).
   * BL alias prefers MBL when writing; container syncs to primary JobContainer.
   */
  bl_number?: string;
  rotation_number?: string;
  /**
   * True when at least one sale (customer) invoice is linked to the job.
   * Prefer BE list/detail flags so dashboards avoid per-row invoice lookups.
   */
  has_sale_invoice?: boolean;
  /** True when at least one purchase invoice is linked to the job. */
  has_purchase_invoice?: boolean;
  /** Primary sale invoice status (DRAFT, POSTED, PARTIALLY_PAID, PAID, CANCELLED, …). */
  sale_invoice_status?: string;
  /** Primary purchase invoice status. */
  purchase_invoice_status?: string;
  primary_container_number?: string;
  primary_container_status?: string;
  /** Tenant catalog code mirrored alongside enum when known. */
  primary_container_status_code?: string;
  edi_company_code?: string;
  /** Depot / terminal / location from show_all. */
  location_terminal?: string;
  vessel_name?: string;
  vessel_number?: string;
  voyage_number?: string;
  line_code?: string;
  line_no?: string;
  company_code?: string;
  /** Customer comment from portal request-draft-bl (NVOCC / Docs). */
  draft_bl_customer_comment?: string;
  /** Portal port-token form snapshot when present. */
  port_token_form?: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
  /** From GET /jobs/:id/detail */
  actions?: JobActions;
  /**
   * Detail view mode — prefer actions.view_mode; mirrored at root when BE sends it.
   * `handoff_limited` = containers + trucker + port-token only.
   */
  view_mode?: 'full' | 'handoff_limited' | string;
  /** AIR | SEA from detail (sea ↔ air isolation). */
  transport_mode?: string;
  /** GET /jobs/:id/detail path_hints — ops report / sync deep-links */
  path_hints?: string[];
  /** GET /jobs/:id/detail ops continuum summary / badges */
  ops_continuum?: Record<string, unknown>;
  tabs?: JobDetailTab[];
  client_reference_no?: string;
  client_reference_type?: string;
  air_details?: JobAirDetail;
  sea_fcl_details?: JobSeaFclDetail;
  sea_lcl_details?: JobSeaLclDetail;
  courier_details?: JobCourierDetail;
  land_details?: JobLandDetail;
  road_freight_details?: JobRoadFreightDetail;
  /** Nested SERVICE_JOB category fields. */
  service_job_details?: JobServiceJobDetail;
  service_scope?: JobServiceScope | string;
  origin_door_address?: string;
  dest_door_address?: string;
  cargo_category?: JobCargoCategory | string;
  charges?: JobCharge[];
  milestones?: JobMilestone[];
  notes_list?: JobNote[];
  house_jobs?: Job[];
  containers?: JobContainer[];
  cargo?: JobCargo[];
  documents?: JobDocument[];
  bills_of_lading?: JobBillOfLading[];
}

export interface JobChangeStatusResult {
  job: Job;
  warnings?: string[];
}

export interface JobListResult {
  jobs: Job[];
  meta: PaginationMeta;
}

export type CreateJobDto = CreateJobFormValues;
export type UpdateJobDto = UpdateJobFormValues;

export interface CreateJobChargeDto {
  charge_code_id: string;
  description: string;
  unit_price: number;
  currency_code: string;
  quantity?: number;
  exchange_rate?: number;
  tax_rate_id?: string;
  is_cost?: boolean;
  is_provisional?: boolean;
  is_billable?: boolean;
  /** Pass-through / reimbursable (customs duty, port charges, etc.). */
  is_reimbursable?: boolean;
  party_id?: string;
}

export type UpdateJobChargeDto = Partial<CreateJobChargeDto>;

/** POST /jobs/:id/get-charges — pull quotation / party standard charges */
export interface GetJobChargesDto {
  from_quotation?: boolean;
  from_party_standard?: boolean;
}

/** POST /jobs/:id/get-job-charges — Fresa Get Job Charges from shipment */
export interface GetJobChargesFromShipmentDto {
  type: 'SHIPMENT';
  shipment_id: string;
  charge_ids?: string[];
  confirm?: boolean;
}

/** POST /jobs/:id/copy-charges */
export interface CopyJobChargesDto {
  from_job_id?: string;
  from_shipment_id?: string;
  from_quotation_id?: string;
  copy_sale?: boolean;
  copy_cost?: boolean;
}

/** POST /jobs/:id/profit-share/preview */
export interface ProfitSharePreviewDto {
  charge_code_id: string;
}

/** POST /jobs/:id/profit-share/add */
export interface ProfitShareAddDto {
  charge_code_id: string;
  profit_share_percent: number;
  profit_share_agent_id: string;
  profit_share_account_id?: string;
  description?: string;
}

/** GET /jobs/:id/profit-share/calculator */
export interface ProfitShareCalculator {
  gross_weight?: number;
  net_weight?: number;
  volume_cbm?: number;
  chargeable_weight?: number;
  pieces?: number;
  shipment_numbers?: string[];
  shipment_no?: string;
  raw?: Record<string, unknown>;
}

/** GET /jobs/:id/profit-share/accounts — postable COA row */
export interface ProfitShareAccountOption {
  id: string;
  code?: string;
  name?: string;
  label?: string;
}

/** POST /jobs/:id/prorate-to-shipments */
export interface ProrateToShipmentsDto {
  charge_code_id?: string;
  job_charge_id?: string;
}

/** POST /jobs/:id/charges/composite — OpenAPI ChargeSectionDto / CompositeJobChargeDto. */
export interface ChargeSectionDto {
  line_no?: number;
  /** Required master charge UUID. */
  charge_code_id: string;
  /** Do not send on create — live API rejects this field. Read responses only. */
  charge_code?: string;
  /** Do not send on create — use `description` for the line narrative. */
  charge_code_name?: string;
  unit?: string;
  remarks?: string;
  /** Free-text line description — independent of charge-code master name. */
  description: string;
  quantity?: number;
  pp_cc?: 'PP' | 'CC';
  ofd_type?: string;
}

export interface SaleSectionDto {
  /** Party UUID — do not send bill_to_code / bill_to_name. */
  bill_to?: string;
  amount?: number;
  qty?: number;
  dr_cr?: 'DR' | 'CR';
  tax_amount?: number;
  remarks?: string;
  currency?: string;
  fcy_amount?: number;
  tax_group_code?: string;
  tax_rate_id?: string;
  ex_rate?: number;
  taxable_amount?: number;
  gross_profit?: number;
  editable?: boolean;
}

export interface CostSectionDto {
  /** Vendor party UUID — do not send vendor_code / vendor_name. */
  vendor?: string;
  declaration_no?: string;
  dr_cr?: 'DR' | 'CR';
  amount?: number;
  reference_no?: string;
  declaration_date?: string;
  currency?: string;
  fcy_amount?: number;
  date?: string;
  ex_rate?: number;
  tax_amount?: number;
  remarks?: string;
  editable?: boolean;
}

export interface CreateJobChargesCompositeDto {
  charge: ChargeSectionDto;
  sale?: SaleSectionDto;
  cost?: CostSectionDto;
  is_provisional?: boolean;
  /** Pass-through / reimbursable - CompositeJobChargeDto. */
  is_reimbursable?: boolean;
}

/** PATCH /jobs/:id/charges/:chargeId/sale | /cost */
export type PatchJobChargeSideDto = Partial<CreateJobChargeDto> &
  Partial<SaleSectionDto> &
  Partial<CostSectionDto>;

/** POST /jobs/:id/invoices/sale | /purchase | /purchase/bulk — OpenAPI JobInvoiceFromChargesDto */
export type CreateJobInvoiceFromCostingDto = {
  charge_ids?: string[];
  party_id?: string;
  /** Vendor party for purchase / cost-side invoice generation. */
  cost_party_id?: string;
  /**
   * Sale invoice amount source.
   * - `job` — costing sale amounts only (no quotation fallback)
   * - `quotation` — quotation revenue lines
   * - `auto` — legacy prefill (sale charges → quotation → empty)
   */
  source?: 'job' | 'quotation' | 'auto';
  invoice_date?: string;
  currency_code?: string;
  notes?: string;
} & Record<string, unknown>;

/** OpenAPI JobInvoiceFormLineDto — pricing line on sale/purchase invoice form */
export interface JobInvoiceFormLineDto {
  job_charge_id?: string;
  charge_code_id?: string;
  description?: string;
  shipment_no?: string;
  unit?: string;
  quantity?: number;
  currency_code?: string;
  exchange_rate?: number;
  dr_cr?: 'DR' | 'CR' | string;
  amount: number;
  fcy_amount?: number;
  tax_rate_id?: string;
  pp_cc?: 'PP' | 'CC' | string;
}

/**
 * OpenAPI JobInvoiceFormSaveDto — POST /jobs/:id/invoices/sale | /purchase
 * Saves DRAFT with display_status CREATE (optional PDF multipart on purchase).
 */
export interface JobInvoiceFormSaveDto {
  charge_ids?: string[];
  organization_id?: string;
  party_id?: string;
  /** Vendor party for purchase invoices (alias / explicit cost party). */
  cost_party_id?: string;
  /**
   * Sale invoice amount source when posting to /invoices/sale.
   * Omit or use `auto` only when no explicit user choice.
   */
  source?: 'job' | 'quotation' | 'auto';
  branch_id?: string;
  company_id?: string;
  voucher_type?: string;
  v_date?: string;
  gl_date?: string;
  exchange_rate?: number;
  bill_amount?: number;
  remarks?: string;
  books?: string;
  address?: string;
  currency_code?: string;
  narration?: string;
  ref_no?: string;
  vendor_quote_id?: string;
  lines?: JobInvoiceFormLineDto[];
}

/** GET /jobs/:id/invoices/sale|purchase/form preview payload */
export type JobInvoiceFormPreview = JobInvoiceFormSaveDto & {
  display_status?: string;
  status?: string;
  lines?: JobInvoiceFormLineDto[];
  /** When source=job and costing sale amounts are missing. */
  needs_costing?: boolean;
  /** Schema / hint payload describing required costing entry when needs_costing. */
  costing_entry?: unknown;
  source?: string;
} & Record<string, unknown>;

/** OpenAPI GenerateJobEdiDto / GenerateShipmentEdiDto */
export const JOB_EDI_TYPES = [
  'BAYAN_MASTER',
  'BAYAN_HOUSE',
  'CCN_FWB',
  'CCN_FHL',
  'CGM',
  'EQO_DUBAI',
  'EQO_OMAN',
  'IAL',
  'MPCI',
  /** Official CSDP manifest .txt (VOY/BOL/CTR/CON/END). */
  'MANIFEST_CSDP',
] as const;

export type JobEdiType = (typeof JOB_EDI_TYPES)[number];

export interface GenerateJobEdiDto {
  edi_type: JobEdiType | string;
  /**
   * Required for MANIFEST_CSDP — each code emits a VOY/BOL/(CTR/CON) block in one .txt file.
   * OpenAPI: string[] items minLength 1, maxLength 40.
   */
  company_codes?: string[];
}

/** Nested warehouse bag on PATCH/GET show_all (WAREHOUSE jobs / booking form). */
export interface ShowAllWarehouseDto {
  warehouse_name?: string | null;
  warehouse_id?: string | null;
  expected_inbound_at?: string | null;
  expected_outbound_at?: string | null;
  storage_days_requested?: number | null;
  bonded?: boolean | null;
  temperature_controlled?: boolean | null;
  commodity?: string | null;
}

/** Nested land / transport bag on PATCH/GET show_all (LAND / ROAD_FREIGHT). */
export interface ShowAllTransportDto {
  pickup_address?: string | null;
  delivery_address?: string | null;
  origin_city_country?: string | null;
  destination_city_country?: string | null;
  vehicle_number?: string | null;
  driver_name?: string | null;
  driver_license?: string | null;
  trucker_id?: string | null;
  freight_terms?: string | null;
}

/** PATCH /jobs/:id/detail/show_all · /shipments/:id/detail/show_all */
export interface PatchShowAllDto {
  commodity?: string | null;
  /** Longer commodity text; syncs commodity when commodity omitted. */
  commodity_description?: string | null;
  /** Alias of freight_payable_at. */
  payable_at?: string | null;
  freight_payable_at?: string | null;
  chargeable_units?: number | null;
  /** Alias of chargeable_units. */
  chargeable_unit?: number | null;
  chargeable_weight?: number | null;
  service_scope?: JobServiceScope | string | null;
  /**
   * Read alias of job_type on GET. On PATCH ignored unless equal to current job_type
   * (no mode switch).
   */
  service_type?: string | null;
  warehouse?: ShowAllWarehouseDto | null;
  transport?: ShowAllTransportDto | null;
  pieces?: number | null;
  gross_weight?: number | null;
  volume_cbm?: number | null;
  etd?: string | null;
  eta?: string | null;
  /** Jobs: job_date · Shipments: maps to shipment_date on BE */
  job_date?: string | null;
  mbl_number?: string | null;
  hbl_number?: string | null;
  /** Alias — prefers writing MBL when set. */
  bl_number?: string | null;
  rotation_number?: string | null;
  /** Syncs to primary JobContainer number. */
  container_number?: string | null;
  /** Primary JobContainer status (EMPTY, PICKED, …). */
  container_status?: string | null;
  vessel_name?: string | null;
  /** Alias for vessel_name. */
  vessel_number?: string | null;
  voyage_number?: string | null;
  /** VGM cutoff date (customs EDI) — Fresa Documentation parity. */
  vgm_cutoff?: string | null;
  vgm_cutoff_date?: string | null;
  /** Shipping line code. */
  line_code?: string | null;
  /** Alias for line_code. */
  line_no?: string | null;
  /** Depot / terminal / location — appears on track & trace history. */
  location_terminal?: string | null;
  /** Alias for location_terminal. */
  terminal?: string | null;
  /** Alias for location_terminal. */
  location?: string | null;
  /** EDI / CSDP company code. */
  company_code?: string | null;
  origin_port_name?: string | null;
  origin_port_code?: string | null;
  origin_port_id?: string | null;
  dest_port_name?: string | null;
  dest_port_code?: string | null;
  dest_port_id?: string | null;
  shipper_name?: string | null;
  shipper_code?: string | null;
  shipper_id?: string | null;
  consignee_name?: string | null;
  consignee_code?: string | null;
  consignee_id?: string | null;
  billing_party_name?: string | null;
  billing_party_code?: string | null;
  billing_party_id?: string | null;
  agent_name?: string | null;
  agent_code?: string | null;
  agent_id?: string | null;
  carrier_name?: string | null;
  carrier_code?: string | null;
  carrier_id?: string | null;
  customer_name?: string | null;
  customer_code?: string | null;
  customer_id?: string | null;
  /**
   * Nested party/port bags from show_all GET — BE reads `.id` when flat *_id omitted.
   * Prefer flat *_id / *_name / *_code on PATCH; nested kept for round-trip.
   */
  origin_port?: { id?: string; name?: string; code?: string } | null;
  dest_port?: { id?: string; name?: string; code?: string } | null;
  destination_port?: { id?: string; name?: string; code?: string } | null;
  shipper?: { id?: string; name?: string; code?: string } | null;
  consignee?: { id?: string; name?: string; code?: string } | null;
  billing_party?: { id?: string; name?: string; code?: string } | null;
  agent?: { id?: string; name?: string; code?: string } | null;
  carrier?: { id?: string; name?: string; code?: string } | null;
  customer?: { id?: string; name?: string; code?: string } | null;
  /** Air / MAWB — same fields as PUT /jobs/:id/detail/mawb (clear with null or ""). */
  flight_no?: string | null;
  flight_number?: string | null;
  flight_status?: string | null;
  flight_date?: string | null;
  arrival_flight_number?: string | null;
  airline_name?: string | null;
  mawb_no?: string | null;
  mawb_number?: string | null;
  hawb_no?: string | null;
  hawb_number?: string | null;
  /**
   * Shared date alias: air cargo date, or shipment show_all date (not air-only).
   * Sea jobs may also echo this; BE maps without tripping air-only gate.
   */
  shipment_date?: string | null;
  pallet_count?: number | null;
  air_pallet?: AirPalletLineDto[] | null;
  /** Alias of volume_cbm for MAWB dimensions. */
  dimensions?: number | null;
  /** Alias of gross_weight for MAWB weight kg. */
  weight?: number | null;
  /** Nested MAWB bag — BE also accepts `{ mawb: { flight_no, mawb_no, … } }`. */
  mawb?: UpdateAirMawbDto | null;
}

export interface JobEdiTypeOption {
  code: string;
  label: string;
  description?: string;
}

export interface JobEdiSubmission {
  id: string;
  edi_type?: string;
  status?: string;
  file_name?: string;
  /** Generate/list now return application/pdf for printable EDI download. */
  mime_type?: string;
  /** Relative download path when present (Bearer blob — not an S3 URL). */
  download?: string;
  created_at?: string;
  raw?: Record<string, unknown>;
}

/** PUT /jobs/:id/references · PUT .../references/:type */
export type UpsertJobReferencesDto = {
  references?: Record<string, string>;
} & Record<string, unknown>;

/** PATCH /jobs/:id/closed-overrides — allowlisted fields when closed + permission */
export type PatchJobClosedOverridesDto = {
  delivery_date?: string;
  actual_delivery_date?: string;
  do_remarks?: string;
  return_to_terminal?: string;
  load_onboard?: string;
  commodity_note?: string;
  reason?: string;
} & Record<string, unknown>;

export interface CreateJobNoteDto {
  note: string;
  is_private?: boolean;
  is_pinned?: boolean;
}

export type UpdateJobNoteDto = Partial<CreateJobNoteDto>;

export interface CreateCustomMilestoneDto {
  milestone: string;
  planned_date?: string;
  actual_date?: string;
   description?: string;
  notes?: string;
}

export interface UpdateJobMilestoneDto {
  actual_date?: string;
  planned_date?: string;
  completed_at?: string;
  description?: string;
  notes?: string;

}

export type UpdateAirJobDetailDto = Partial<JobAirDetail>;
export type UpdateSeaFclJobDetailDto = Partial<JobSeaFclDetail>;
export type UpdateSeaLclJobDetailDto = Partial<JobSeaLclDetail>;
export type UpdateCourierJobDetailDto = Partial<JobCourierDetail>;
export type UpdateLandJobDetailDto = Partial<JobLandDetail>;
export type UpdateRoadFreightJobDetailDto = Partial<JobRoadFreightDetail>;

export interface AssignLandTruckerDto {
  trucker_id: string;
  vehicle_number?: string;
  vehicle_type?: 'TRUCK' | 'TRAILER' | 'VAN' | string;
  driver_name?: string;
  driver_license?: string;
}

export interface AssignRoadFreightTruckerDto extends AssignLandTruckerDto {
  trailer_number?: string;
}

export interface RecordLandPickupDto {
  picked_up_at?: string;
}

export type RecordRoadFreightPickupDto = RecordLandPickupDto;

export interface RecordLandBorderCrossingDto {
  border_declaration_number?: string;
  crossed_at?: string;
  milestone?: 'AT_BORDER' | 'CUSTOMS_CLEARED_BORDER' | string;
}

export type RecordRoadFreightBorderCrossingDto = RecordLandBorderCrossingDto;

export interface CreateLandPodDto {
  actual_delivery_date: string;
  delivered_by?: string;
  received_by?: string;
  signature_image_path?: string;
  remarks?: string;
}

export type CreateRoadFreightPodDto = CreateLandPodDto;

export interface CreateJobContainerDto {
  /** Prefer container_type_code / iso_size — type UUID optional. */
  container_type_id?: string;
  container_type_code?: string;
  iso_size?: string;
  container_kind?: JobContainerKind;
  container_number?: string;
  seal_number?: string;
  tare_weight?: number;
  max_payload?: number;
  cubic_capacity?: number;
  gross_weight?: number;
  vgm_weight?: number;
  cbm?: number;
  /** Catalog / enum code — any active catalog value (BE rejects status_code on write). */
  status?: ContainerStatus | string;
  gate_in_at?: string;
  is_soc?: boolean;
}

export type UpdateJobContainerDto = Partial<CreateJobContainerDto>;

export interface CreateJobCargoDto {
  /** Prefer container_number over container_id. */
  container_id?: string;
  container_number?: string;
  consignee_id?: string;
  commodity?: string;
  hs_code?: string;
  description?: string;
  marks_numbers?: string;
  packages?: number;
  gross_weight?: number;
  measurement?: number;
}

export type UpdateJobCargoDto = Partial<CreateJobCargoDto>;

export interface CreateJobDocumentDto {
  document_type: JobDocumentType | string;
  file_name: string;
  file_url: string;
  reference_number?: string;
  s3_key?: string;
  file_size?: number;
  mime_type?: string;
}

export type UpdateJobDocumentDto = Partial<CreateJobDocumentDto>;

export interface FinalizeJobDocumentDto {
  is_finalized?: boolean;
}

export interface GenerateJobDocumentDto {
  layout_variant?: string;
  is_original?: boolean;
  bl_id?: string;
  number_of_originals?: number;
  rider_terms?: string;
  switched_from_bl_number?: string;
  switch_consignee_id?: string;
  switch_notify_id?: string;
  proxy_forwarder_name?: string;
  proxy_forwarder_address?: string;
  transhipment_port?: string;
}

export interface SendPreAlertDto {
  to_email: string;
  message?: string;
}

export interface SchedulePreAlertDto {
  to_email: string;
  scheduled_at: string;
  message?: string;
}

export interface SendWhatsAppStatusDto {
  to_phone: string;
  message: string;
}

/** POST /jobs/:id/vouchers/generate — GenerateJobVoucherDto */
export interface GenerateJobVoucherDto {
  voucher_type:
    | 'JOURNAL'
    | 'BANK_PAYMENT'
    | 'CASH_PAYMENT'
    | 'BANK_RECEIPT'
    | 'CASH_RECEIPT'
    | 'CONTRA'
    | 'PURCHASE_INVOICE'
    | 'PURCHASE_CREDIT_NOTE'
    | 'OPENING_BALANCE'
    | 'RECURRING'
    | string;
  charge_ids: string[];
  side?: 'SALE' | 'COST' | string;
  narration?: string;
  currency_code?: string;
  auto_post?: boolean;
}

export interface SubmitLclSiDto {
  si_submitted_at?: string;
  si_version?: number;
}

export interface LinkCourierJobDto {
  linked_job_id: string;
}

export interface ConfirmCourierBookingDto {
  tracking_number?: string;
  service_type?: string;
  label_format?: string;
}

export interface ScanCourierCheckpointDto {
  checkpoint?: string;
  location?: string;
  scanned_at?: string;
  barcode_scanned?: string;
  notes?: string;
}

/** POST /jobs/scan — ScanJobBarcodeDto */
export interface ScanJobBarcodeDto {
  barcode: string;
  location?: string;
  notes?: string;
}

export interface CreateCourierPodDto {
  actual_delivery_date?: string;
  delivered_by?: string;
  received_by?: string;
  signature_image_path?: string;
  remarks?: string;
}

/** POST /jobs/:id/house-jobs — create house under LCL consolidation master. */
export interface CreateHouseJobDto {
  shipper_id: string;
  consignee_id?: string;
  billing_party_id?: string;
  agent_id?: string;
  salesperson_id?: string;
  commodity?: string;
  hs_code?: string;
  gross_weight?: number;
  chargeable_weight?: number;
  volume_cbm?: number;
  pieces?: number;
  hbl_number?: string;
  notes?: string;
  customer_remarks?: string;
}

export interface AttachLclHouseDto {
  house_job_id: string;
}

export interface LinkLclTranshipmentDto {
  export_job_id: string;
}

export interface LinkLclWmsStorageDto {
  wms_storage_charge_id: string;
}

export interface LclCfsStorageCalculationDto {
  as_of_date?: string;
}

export interface CreateTransportRequestDto {
  request_type?: string;
  pickup_address?: string;
  delivery_address?: string;
  cargo_details?: string;
  distance_km?: number;
  zip_distance_id?: string;
  scheduled_pickup_datetime?: string;
  scheduled_delivery_datetime?: string;
}

export interface SubmitSiDto {
  si_submitted_at?: string;
  si_version?: number;
}

export interface SubmitVgmDto {
  vgm_submitted_at?: string;
  vgm_method?: 'SM1' | 'SM2';
}

export interface AssignCargoToContainerDto {
  cargo_id: string;
}

export interface ContainerSplitPortionDto {
  consignee_id: string;
  packages?: number;
  gross_weight?: number;
  measurement?: number;
  commodity?: string;
  marks_numbers?: string;
}

export interface SplitContainerDto {
  portions: ContainerSplitPortionDto[];
}

export interface ReturnContainerDto {
  returned_at?: string;
  return_condition?: string;
}

export interface CreateBillOfLadingDto {
  bl_type: string;
  bl_number?: string;
  shipper_id?: string;
  consignee_id?: string;
  notify_id?: string;
  pol?: string;
  pod?: string;
  place_of_receipt?: string;
  place_of_delivery?: string;
  vessel_name?: string;
  voyage_number?: string;
  etd?: string;
  eta?: string;
  description_of_goods?: string;
  marks_numbers?: string;
  packages?: number;
  gross_weight?: number;
  measurement?: number;
  freight_payable_at?: string;
  freight_terms?: string;
  number_of_originals?: number;
  bl_conditions?: string;
  rider_terms?: string;
  switched_from_bl_number?: string;
  switch_consignee_id?: string;
  switch_notify_id?: string;
  proxy_forwarder_name?: string;
  proxy_forwarder_address?: string;
  paired_bl_id?: string;
  is_draft?: boolean;
  is_original?: boolean;
  is_surrendered?: boolean;
  is_express_release?: boolean;
}

export type UpdateBillOfLadingDto = Partial<CreateBillOfLadingDto>;

export interface CreateStuffingRecordDto {
  supervisor_name: string;
  stuffing_date: string;
  container_id?: string;
  location?: string;
  goods_condition?: string;
  notes?: string;
}

export type UpdateStuffingRecordDto = Partial<CreateStuffingRecordDto>;

export interface CreateJobDepositDto {
  deposit_type: string;
  deposit_amount: number;
  currency_code?: string;
  deposit_receipt_number?: string;
  deposit_expiry_date?: string;
  remarks?: string;
}

export type UpdateJobDepositDto = Partial<CreateJobDepositDto>;

export interface UpsertContainerFreeDaysDto {
  /** Prefer container_number; UUID still accepted by API. */
  container_id?: string;
  container_number?: string;
  free_days_allowed?: number;
  last_free_day_date?: string;
  demurrage_start_date?: string;
  detention_start_date?: string;
  demurrage_rate_per_day?: number;
  detention_rate_per_day?: number;
}

export interface CreateDamageReportDto {
  damage_description: string;
  container_id?: string;
  photo_urls?: string[];
  survey_report_number?: string;
  reported_at?: string;
}

export interface CreatePartDeliveryDto {
  delivery_date: string;
  packages_delivered: number;
  container_id?: string;
  consignee_id?: string;
  remarks?: string;
}

export interface CreateProofOfDeliveryDto {
  actual_delivery_date: string;
  container_id?: string;
  delivered_by?: string;
  received_by?: string;
  signature_image_path?: string;
  remarks?: string;
}

/** Delivery acknowledgement (extends ProofOfDelivery; 1:N per container). */
export type DeliveryAcknowledgementStatus =
  | 'DRAFT'
  | 'SENT_TO_CUSTOMER'
  | 'SUBMITTED'
  | 'ACKNOWLEDGED_BY_CUSTOMER'
  | 'RECEIVED_BY_ADMIN'
  | string;

export interface DeliveryAcknowledgementAttachment {
  id: string;
  file_name?: string;
  file_url?: string;
  mime_type?: string;
}

/** One job container with its acknowledgement row (GET acknowledgement envelope). */
export interface JobAcknowledgementContainerEntry {
  id: string;
  container_number?: string;
  acknowledgement: DeliveryAcknowledgement | null;
}

/**
 * Staff GET …/detail/acknowledgement — containers[] each with nested acknowledgement,
 * or a single job-level acknowledgement when the job has no containers.
 */
export interface JobAcknowledgementView {
  job_id?: string;
  job_number?: string;
  containers: JobAcknowledgementContainerEntry[];
  /** Job-level ack when container_id is null (no containers on the job). */
  acknowledgement?: DeliveryAcknowledgement | null;
  raw?: Record<string, unknown>;
}

export interface DeliveryAcknowledgement {
  id?: string;
  job_id?: string;
  job_number?: string;
  container_id?: string;
  status: DeliveryAcknowledgementStatus;
  /** Admin written text shown to the customer. */
  admin_message?: string;
  /** True after customer marks received (ACKNOWLEDGED_BY_CUSTOMER). */
  customer_marked_received?: boolean;
  customer_acknowledged_at?: string;
  acknowledged_at?: string;
  receiver_name?: string;
  receiver_title?: string;
  goods_condition?: string;
  remarks?: string;
  signature_s3_key?: string;
  signature_url?: string;
  template_snapshot?: string | Record<string, unknown>;
  /** Template.message from GET acknowledgement envelope. */
  template_message?: string;
  submitted_by_party_id?: string;
  received_by_user_id?: string;
  sent_at?: string;
  received_at?: string;
  actual_delivery_date?: string;
  attachments?: DeliveryAcknowledgementAttachment[];
  /** After first send — message + container locked. */
  fields_locked?: boolean;
  /** May POST …/acknowledgement/attachments. */
  can_attach_proof?: boolean;
  /** May resend with file only on …/send (notifies customer again). */
  can_resend_with_proof?: boolean;
  has_proof?: boolean;
  path_hints?: Record<string, string> | string[];
  raw?: Record<string, unknown>;
}

export interface SubmitDeliveryAcknowledgementDto {
  receiver_name: string;
  /** Required when the job has multiple containers. */
  container_id?: string;
  receiver_title?: string;
  goods_condition?: string;
  remarks?: string;
  acknowledged_at?: string;
  actual_delivery_date?: string;
}

export interface SendDeliveryAcknowledgementDto {
  /** Required on first send; omit when resending proof only. */
  message?: string;
  remarks?: string;
  container_id?: string;
  /** Optional single multipart attachment (backward compatible). */
  file?: File;
  /** Optional multi multipart attachments (`files` field; max 10 × 25MB). */
  files?: File[];
  /**
   * FE-only: resend with file(s) and no message after fields are locked.
   * Never sent on the wire — BE ValidationPipe rejects `proof_only`.
   */
  proof_only?: boolean;
}

export interface CreatePaymentRequestFromJobDto {
  party_id?: string;
  remarks?: string;
  amount?: number;
  currency_code?: string;
}

export interface CreateSubJobDto {
  job_type?: JobType | string;
  shipper_id?: string;
  consignee_id?: string;
  agent_id?: string;
  commodity?: string;
  notes?: string;
}

export interface CalculateCfsStorageDto {
  as_of_date?: string;
}

export interface UpdateCustomsStatusDto {
  customs_status: 'PENDING' | 'FILED' | 'QUERY' | 'CLEARED' | 'RELEASED' | string;
  customs_clearance_date?: string;
}

export interface LinkTranshipmentDto {
  export_job_id: string;
}

export type LinkAirTranshipmentDto = LinkTranshipmentDto;

export interface CreateCustomsExaminationDto {
  examination_date: string;
  result: 'HELD' | 'RELEASED' | 'SEIZED' | 'QUERY';
  examining_officer?: string;
  items_examined?: string;
  remarks?: string;
}

export interface StorageCalculationParams {
  as_of_date?: string;
}

export interface SendImportNoticeDto {
  to_email?: string;
  cc?: string;
  message?: string;
  schedule_at?: string;
}

export interface MasterOption {
  value: string;
  label: string;
}
