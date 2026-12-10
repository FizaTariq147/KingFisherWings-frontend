import { z } from 'zod';
import { newLocalId } from '../utils/d2dCalculations';

const addressSchema = z.object({
  street: z.string().optional(),
  city: z.string().optional(),
  postal_code: z.string().optional(),
  country: z.string().optional(),
});

const partySchema = z.object({
  company: z.string().optional(),
  contact_person: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  tax_id: z.string().optional(),
  /** Required for CreateJobDto.shipper_id until BE accepts inline shipper on d2d_bookings. */
  party_id: z.string().uuid('Select a shipper / consignee party').optional().or(z.literal('')),
});

const airPackageSchema = z.object({
  local_id: z.string(),
  pieces: z.coerce.number().min(1, 'Pieces required'),
  pkg_type: z.enum(['CARTON', 'PALLET', 'CRATE', 'BAG', 'OTHER']),
  length_cm: z.coerce.number().min(0.1, 'Length required'),
  width_cm: z.coerce.number().min(0.1, 'Width required'),
  height_cm: z.coerce.number().min(0.1, 'Height required'),
  gross_wt_per_piece_kg: z.coerce.number().min(0, 'Weight required'),
});

/** Soft row shape — FCL bookings keep default LCL stubs; enforce dims only when LCL. */
const seaPackageSchema = z.object({
  local_id: z.string(),
  packages: z.coerce.number().min(0).optional(),
  pkg_type: z.enum(['CARTON', 'PALLET', 'CRATE', 'BAG', 'OTHER']).optional(),
  length_cm: z.coerce.number().min(0).optional(),
  width_cm: z.coerce.number().min(0).optional(),
  height_cm: z.coerce.number().min(0).optional(),
  gross_weight_kg: z.coerce.number().min(0).optional(),
});

/** Empty / NaN from `<input type="number">` → null (avoids silent Zod submit failure). */
const optionalNullableNumber = z.preprocess((raw) => {
  if (raw === '' || raw === null || raw === undefined) return null;
  if (typeof raw === 'number' && !Number.isFinite(raw)) return null;
  if (typeof raw === 'string' && raw.trim() === '') return null;
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? n : null;
}, z.number().nullable().optional());

const seaContainerSchema = z.object({
  local_id: z.string(),
  /** Master container-types `code` (or legacy enum like 40HC). */
  size_type: z.string().trim().min(1, 'Size / type required').max(40),
  quantity: z.coerce.number().min(1),
  estimated_cargo_weight_kg: z.coerce.number().min(0).optional(),
  temperature_c: optionalNullableNumber,
});

export const d2dAirFormSchema = z
  .object({
    mode: z.literal('AIR'),
    job_type: z.literal('DOOR_TO_DOOR_AIR'),
    branch_id: z.string().optional(),
    company_id: z.string().optional(),
    master_console_id: z.string().optional(),
    incoterms: z.enum(['EXW', 'FCA', 'CPT', 'CIP', 'DAP', 'DDP']).optional().or(z.literal('')),
    air_service_level: z
      .enum(['EXPRESS_NFO', 'STANDARD_AIR', 'DEFERRED_CONSOLIDATION'])
      .optional(),
    origin_port_id: z.string().min(1, 'Origin airport required'),
    dest_port_id: z.string().min(1, 'Destination airport required'),
    etd: z.string().optional(),
    shipper: partySchema,
    consignee: partySchema,
    pickup_address: addressSchema,
    delivery_address: addressSchema,
    pickup_date: z.string().optional(),
    pickup_time_window: z.string().optional(),
    first_mile_vehicle: z.enum(['VAN', 'BOX_TRUCK']).optional(),
    first_mile_tail_lift: z.boolean().optional(),
    first_mile_no_loading_dock: z.boolean().optional(),
    first_mile_airport_screening: z.boolean().optional(),
    last_mile_tail_lift: z.boolean().optional(),
    last_mile_residential: z.boolean().optional(),
    last_mile_appointment_required: z.boolean().optional(),
    last_mile_inside_delivery: z.boolean().optional(),
    packages: z.array(airPackageSchema).min(1, 'Add at least one package line'),
    commodity: z.string().min(1, 'Commodity description required'),
    hs_code: z.string().optional(),
    customs_value: z.coerce.number().optional(),
    currency_code: z.string().optional(),
    known_shipper: z.boolean().nullable().optional(),
    lithium_batteries: z.enum(['NONE', 'PI965', 'PI966', 'PI967']).optional(),
    is_dg: z.boolean().optional(),
    dg_un_number: z.string().optional(),
    dg_class: z.string().optional(),
    dg_packing_group: z.string().optional(),
    stackable: z.boolean().nullable().optional(),
    origin_export_clearance: z.enum(['INCLUDED', 'BY_SHIPPER', 'BY_CONSIGNEE']).optional(),
    destination_import_clearance: z
      .enum(['INCLUDED', 'BY_SHIPPER', 'BY_CONSIGNEE'])
      .optional(),
    cargo_insurance: z.boolean().optional(),
    notes: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.shipper?.party_id?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a shipper party',
        path: ['shipper', 'party_id'],
      });
    }
    if (data.origin_port_id && data.dest_port_id && data.origin_port_id === data.dest_port_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Origin and destination must differ',
        path: ['dest_port_id'],
      });
    }
    if (data.is_dg) {
      if (!data.dg_un_number?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'UN number required for DG',
          path: ['dg_un_number'],
        });
      }
      if (!data.dg_class?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'DG class required',
          path: ['dg_class'],
        });
      }
    }
  });

export const d2dSeaFormSchema = z
  .object({
    mode: z.literal('SEA'),
    job_type: z.literal('DOOR_TO_DOOR_SEA'),
    load_type: z.enum(['FCL', 'LCL']),
    branch_id: z.string().optional(),
    company_id: z.string().optional(),
    master_console_id: z.string().optional(),
    incoterms: z
      .enum(['EXW', 'FCA', 'FOB', 'CFR', 'CIF', 'DAP', 'DDP'])
      .optional()
      .or(z.literal('')),
    origin_port_id: z.string().min(1, 'POL required'),
    dest_port_id: z.string().min(1, 'POD required'),
    shipping_line_id: z.string().optional(),
    etd: z.string().optional(),
    cargo_cutoff: z.string().optional(),
    shipper: partySchema,
    consignee: partySchema,
    pickup_address: addressSchema,
    delivery_address: addressSchema,
    cargo_ready_date: z.string().optional(),
    cargo_ready_time_window: z.string().optional(),
    origin_drayage_fcl: z
      .enum(['FACTORY_LIVE_LOAD', 'FACTORY_DROP_PICK', 'CFS_PORT_STUFFING'])
      .optional(),
    origin_drayage_lcl: z.enum(['BOX_TRUCK_TO_CFS', 'FLATBED_TO_CFS']).optional(),
    origin_liftgate: z.boolean().optional(),
    origin_forklift_available: z.boolean().optional(),
    dest_drayage_fcl: z.enum(['LIVE_UNLOAD', 'DROP_PICK', 'DESTUFF_CFS_LOOSE']).optional(),
    dest_drayage_lcl: z.enum(['DECONSOL_CFS_BOX_TRUCK']).optional(),
    dest_liftgate: z.boolean().optional(),
    dest_appointment_required: z.boolean().optional(),
    dest_residential: z.boolean().optional(),
    containers: z.array(seaContainerSchema),
    packages: z.array(seaPackageSchema),
    commodity: z.string().min(1, 'Commodity description required'),
    hs_code: z.string().optional(),
    customs_value: z.coerce.number().optional(),
    currency_code: z.string().optional(),
    is_imdg: z.boolean().optional(),
    imdg_un_number: z.string().optional(),
    imdg_class: z.string().optional(),
    imdg_flashpoint: z.string().optional(),
    oog_overweight_permit: z.boolean().optional(),
    fumigation_ispm15: z.boolean().optional(),
    origin_export_clearance: z.enum(['INCLUDED', 'BY_SHIPPER', 'BY_CONSIGNEE']).optional(),
    destination_import_clearance: z
      .enum(['INCLUDED', 'BY_SHIPPER', 'BY_CONSIGNEE'])
      .optional(),
    cargo_insurance: z.boolean().optional(),
    notes: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.shipper?.party_id?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a shipper party',
        path: ['shipper', 'party_id'],
      });
    }
    if (data.origin_port_id && data.dest_port_id && data.origin_port_id === data.dest_port_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'POL and POD must differ',
        path: ['dest_port_id'],
      });
    }
    if (data.load_type === 'FCL') {
      if (!data.containers || data.containers.length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Add at least one container row for FCL',
          path: ['containers'],
        });
      }
    }
    if (data.load_type === 'LCL') {
      if (!data.packages || data.packages.length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Add at least one package row for LCL',
          path: ['packages'],
        });
      }
      (data.packages ?? []).forEach((row, i) => {
        if (!(Number(row.packages) > 0)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Packages required',
            path: ['packages', i, 'packages'],
          });
        }
        if (!(Number(row.length_cm) > 0)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Length required',
            path: ['packages', i, 'length_cm'],
          });
        }
        if (!(Number(row.width_cm) > 0)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Width required',
            path: ['packages', i, 'width_cm'],
          });
        }
        if (!(Number(row.height_cm) > 0)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Height required',
            path: ['packages', i, 'height_cm'],
          });
        }
      });
    }
    if (data.is_imdg) {
      if (!data.imdg_un_number?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'UN number required for IMDG',
          path: ['imdg_un_number'],
        });
      }
      if (!data.imdg_class?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'IMO class required',
          path: ['imdg_class'],
        });
      }
    }
  });

export type D2dAirFormSchema = z.infer<typeof d2dAirFormSchema>;
export type D2dSeaFormSchema = z.infer<typeof d2dSeaFormSchema>;

export function defaultD2dAirFormValues(): D2dAirFormSchema {
  return {
    mode: 'AIR',
    job_type: 'DOOR_TO_DOOR_AIR',
    origin_port_id: '',
    dest_port_id: '',
    shipper: {},
    consignee: {},
    pickup_address: {},
    delivery_address: {},
    packages: [
      {
        local_id: newLocalId('pkg'),
        pieces: 1,
        pkg_type: 'CARTON',
        length_cm: 0,
        width_cm: 0,
        height_cm: 0,
        gross_wt_per_piece_kg: 0,
      },
    ],
    commodity: '',
    lithium_batteries: 'NONE',
    currency_code: 'USD',
    first_mile_vehicle: 'VAN',
    air_service_level: 'STANDARD_AIR',
  };
}

export function defaultD2dSeaFormValues(): D2dSeaFormSchema {
  return {
    mode: 'SEA',
    job_type: 'DOOR_TO_DOOR_SEA',
    load_type: 'FCL',
    origin_port_id: '',
    dest_port_id: '',
    shipper: {},
    consignee: {},
    pickup_address: {},
    delivery_address: {},
    containers: [
      {
        local_id: newLocalId('ctr'),
        size_type: '40HC',
        quantity: 1,
        estimated_cargo_weight_kg: 0,
        temperature_c: null,
      },
    ],
    packages: [
      {
        local_id: newLocalId('pkg'),
        packages: 1,
        pkg_type: 'PALLET',
        length_cm: 0,
        width_cm: 0,
        height_cm: 0,
        gross_weight_kg: 0,
      },
    ],
    commodity: '',
    currency_code: 'USD',
  };
}
