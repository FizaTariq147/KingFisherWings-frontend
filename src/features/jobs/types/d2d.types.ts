/**
 * Door-to-Door booking shapes (FE + proposed BE parent/child tables).
 * See chat BE contract: d2d_bookings + d2d_air_details / d2d_sea_details.
 */

export type D2dMode = 'AIR' | 'SEA';

export type D2dAirServiceLevel =
  | 'EXPRESS_NFO'
  | 'STANDARD_AIR'
  | 'DEFERRED_CONSOLIDATION';

export type D2dAirIncoterm = 'EXW' | 'FCA' | 'CPT' | 'CIP' | 'DAP' | 'DDP';

export type D2dSeaIncoterm = 'EXW' | 'FCA' | 'FOB' | 'CFR' | 'CIF' | 'DAP' | 'DDP';

export type D2dSeaLoadType = 'FCL' | 'LCL';

export type D2dBatteryCode = 'NONE' | 'PI965' | 'PI966' | 'PI967';

export type D2dClearanceParty = 'INCLUDED' | 'BY_SHIPPER' | 'BY_CONSIGNEE';

export type D2dPkgType =
  | 'CARTON'
  | 'PALLET'
  | 'CRATE'
  | 'BAG'
  | 'OTHER';

export type D2dAirFirstMileVehicle = 'VAN' | 'BOX_TRUCK';

export type D2dFclOriginDrayage =
  | 'FACTORY_LIVE_LOAD'
  | 'FACTORY_DROP_PICK'
  | 'CFS_PORT_STUFFING';

export type D2dLclOriginDrayage = 'BOX_TRUCK_TO_CFS' | 'FLATBED_TO_CFS';

export type D2dFclDestDrayage =
  | 'LIVE_UNLOAD'
  | 'DROP_PICK'
  | 'DESTUFF_CFS_LOOSE';

export type D2dLclDestDrayage = 'DECONSOL_CFS_BOX_TRUCK';

/** Container size/type code — prefer master `container-types.code` (e.g. 40HC). */
export type D2dContainerSizeType = string;

export type D2dPartyContact = {
  company?: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  /** Importer tax / VAT / EORI (air) or NTN / EIN (sea). */
  tax_id?: string;
  /** Linked party master when chosen. */
  party_id?: string;
};

export type D2dAddress = {
  street?: string;
  city?: string;
  postal_code?: string;
  country?: string;
};

export type D2dAirPackageLine = {
  local_id: string;
  pieces: number;
  pkg_type: D2dPkgType;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  gross_wt_per_piece_kg: number;
};

export type D2dSeaPackageLine = {
  local_id: string;
  packages: number;
  pkg_type: D2dPkgType;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  gross_weight_kg: number;
};

export type D2dSeaContainerLine = {
  local_id: string;
  size_type: D2dContainerSizeType;
  quantity: number;
  estimated_cargo_weight_kg?: number;
  temperature_c?: number | null;
};

export type D2dDocumentKind =
  | 'COMMERCIAL_INVOICE'
  | 'PACKING_LIST'
  | 'HAWB_DRAFT'
  | 'MSDS'
  | 'HBL_MBL_INSTRUCTIONS'
  | 'VGM_DECLARATION'
  | 'CERTIFICATE_OF_ORIGIN';

export type D2dDocumentAttachment = {
  kind: D2dDocumentKind;
  file_name?: string;
  /** Local File until upload after job create. */
  file?: File | null;
};

/** Shared parent booking fields (d2d_bookings). */
export type D2dBookingShared = {
  mode: D2dMode;
  job_type: 'DOOR_TO_DOOR_AIR' | 'DOOR_TO_DOOR_SEA';
  branch_id?: string;
  company_id?: string;
  master_console_id?: string;
  incoterms?: string;
  etd?: string;
  origin_port_id?: string;
  dest_port_id?: string;
  commodity?: string;
  hs_code?: string;
  customs_value?: number;
  currency_code?: string;
  shipper: D2dPartyContact;
  consignee: D2dPartyContact;
  pickup_address: D2dAddress;
  delivery_address: D2dAddress;
  origin_export_clearance?: D2dClearanceParty;
  destination_import_clearance?: D2dClearanceParty;
  cargo_insurance?: boolean;
  documents?: D2dDocumentAttachment[];
  notes?: string;
};

export type D2dAirFormValues = D2dBookingShared & {
  mode: 'AIR';
  job_type: 'DOOR_TO_DOOR_AIR';
  air_service_level?: D2dAirServiceLevel;
  pickup_date?: string;
  pickup_time_window?: string;
  first_mile_vehicle?: D2dAirFirstMileVehicle;
  first_mile_tail_lift?: boolean;
  first_mile_no_loading_dock?: boolean;
  first_mile_airport_screening?: boolean;
  last_mile_tail_lift?: boolean;
  last_mile_residential?: boolean;
  last_mile_appointment_required?: boolean;
  last_mile_inside_delivery?: boolean;
  packages: D2dAirPackageLine[];
  known_shipper?: boolean | null;
  lithium_batteries?: D2dBatteryCode;
  is_dg?: boolean;
  dg_un_number?: string;
  dg_class?: string;
  dg_packing_group?: string;
  stackable?: boolean | null;
};

export type D2dSeaFormValues = D2dBookingShared & {
  mode: 'SEA';
  job_type: 'DOOR_TO_DOOR_SEA';
  load_type: D2dSeaLoadType;
  shipping_line_id?: string;
  cargo_cutoff?: string;
  cargo_ready_date?: string;
  cargo_ready_time_window?: string;
  origin_drayage_fcl?: D2dFclOriginDrayage;
  origin_drayage_lcl?: D2dLclOriginDrayage;
  origin_liftgate?: boolean;
  origin_forklift_available?: boolean;
  dest_drayage_fcl?: D2dFclDestDrayage;
  dest_drayage_lcl?: D2dLclDestDrayage;
  dest_liftgate?: boolean;
  dest_appointment_required?: boolean;
  dest_residential?: boolean;
  containers: D2dSeaContainerLine[];
  packages: D2dSeaPackageLine[];
  is_imdg?: boolean;
  imdg_un_number?: string;
  imdg_class?: string;
  imdg_flashpoint?: string;
  oog_overweight_permit?: boolean;
  fumigation_ispm15?: boolean;
};

/** Nested payload for POST/PUT job + proposed child tables. */
export type D2dAirDetailsDto = {
  origin_airport_id?: string;
  dest_airport_id?: string;
  service_level?: D2dAirServiceLevel;
  chargeable_weight_kg?: number;
  total_gross_weight_kg?: number;
  total_volumetric_weight_kg?: number;
  total_pieces?: number;
  known_shipper?: boolean | null;
  battery_code?: D2dBatteryCode;
  is_dg?: boolean;
  dg_un_number?: string;
  dg_class?: string;
  dg_packing_group?: string;
  stackable?: boolean | null;
  pickup?: {
    address?: D2dAddress;
    date?: string;
    time_window?: string;
    vehicle?: D2dAirFirstMileVehicle;
    tail_lift?: boolean;
    no_loading_dock?: boolean;
    airport_screening?: boolean;
    shipper?: D2dPartyContact;
  };
  delivery?: {
    address?: D2dAddress;
    tail_lift?: boolean;
    residential?: boolean;
    appointment_required?: boolean;
    inside_delivery?: boolean;
    consignee?: D2dPartyContact;
  };
  packages?: Array<Omit<D2dAirPackageLine, 'local_id'>>;
  clearance?: {
    origin_export?: D2dClearanceParty;
    destination_import?: D2dClearanceParty;
    insurance?: boolean;
  };
};

export type D2dSeaDetailsDto = {
  load_type: D2dSeaLoadType;
  pol_port_id?: string;
  pod_port_id?: string;
  shipping_line_id?: string;
  cargo_cutoff?: string;
  total_cbm?: number;
  total_gross_weight_kg?: number;
  chargeable_revenue_tons?: number;
  total_containers?: number;
  total_teus?: number;
  origin_drayage_type?: string;
  dest_drayage_type?: string;
  cargo_ready_date?: string;
  cargo_ready_time_window?: string;
  is_imdg?: boolean;
  imdg_un_number?: string;
  imdg_class?: string;
  imdg_flashpoint?: string;
  oog_overweight_permit?: boolean;
  fumigation_ispm15?: boolean;
  pickup?: {
    address?: D2dAddress;
    shipper?: D2dPartyContact;
    liftgate?: boolean;
    forklift_available?: boolean;
  };
  delivery?: {
    address?: D2dAddress;
    consignee?: D2dPartyContact;
    liftgate?: boolean;
    appointment_required?: boolean;
    residential?: boolean;
  };
  containers?: Array<Omit<D2dSeaContainerLine, 'local_id'>>;
  packages?: Array<Omit<D2dSeaPackageLine, 'local_id'>>;
  clearance?: {
    origin_export?: D2dClearanceParty;
    destination_import?: D2dClearanceParty;
    insurance?: boolean;
  };
};
