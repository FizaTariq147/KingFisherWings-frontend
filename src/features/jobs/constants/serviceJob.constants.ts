/**
 * Service Job (job_type = SERVICE_JOB) — local/ops services without freight schedules.
 * Number series expected from BE: SRV-YYYY-#### (see docs/be-brief-service-job.md).
 */

export const SERVICE_JOB_CATEGORIES = [
  'CUSTOMS_CLEARANCE_ONLY',
  'LOCAL_TRANSPORT_HAULAGE',
  'WAREHOUSING_VAS',
  'DOCUMENTATION_INSPECTION_FUMIGATION',
] as const;

export type ServiceJobCategory = (typeof SERVICE_JOB_CATEGORIES)[number];

export const SERVICE_JOB_CATEGORY_LABELS: Record<ServiceJobCategory, string> = {
  CUSTOMS_CLEARANCE_ONLY: 'Customs Clearance Only',
  LOCAL_TRANSPORT_HAULAGE: 'Local Transportation / Haulage',
  WAREHOUSING_VAS: 'Warehousing & Value-Added Services',
  DOCUMENTATION_INSPECTION_FUMIGATION: 'Documentation / Inspection / Fumigation',
};

/** Ops + finance lifecycle for Service Jobs (maps onto JOB_STATUSES where possible). */
export const SERVICE_JOB_WORKFLOW_STAGES = [
  'OPEN_DRAFT',
  'IN_PROGRESS',
  'SERVICE_COMPLETED',
  'BILLED_INVOICED',
  'CLOSED',
] as const;

export type ServiceJobWorkflowStage = (typeof SERVICE_JOB_WORKFLOW_STAGES)[number];

export const SERVICE_JOB_WORKFLOW_LABELS: Record<ServiceJobWorkflowStage, string> = {
  OPEN_DRAFT: 'Open / Draft',
  IN_PROGRESS: 'In Progress',
  SERVICE_COMPLETED: 'Service Completed',
  BILLED_INVOICED: 'Billed / Invoiced',
  CLOSED: 'Closed',
};

/** Map workflow stage → existing job status codes (until BE adds dedicated service statuses). */
export const SERVICE_JOB_STAGE_TO_STATUS: Record<ServiceJobWorkflowStage, string> = {
  OPEN_DRAFT: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  SERVICE_COMPLETED: 'COMPLETED',
  BILLED_INVOICED: 'COMPLETED',
  CLOSED: 'CLOSED',
};

export const SERVICE_CLEARANCE_TYPES = [
  'IMPORT_CLEARANCE',
  'EXPORT_CLEARANCE',
  'TRANSIT_BONDED',
] as const;

export type ServiceClearanceType = (typeof SERVICE_CLEARANCE_TYPES)[number];

export const SERVICE_CLEARANCE_TYPE_LABELS: Record<ServiceClearanceType, string> = {
  IMPORT_CLEARANCE: 'Import Clearance',
  EXPORT_CLEARANCE: 'Export Clearance',
  TRANSIT_BONDED: 'Transit / Bonded',
};

export const SERVICE_PORT_LOCATION_OPTIONS = [
  { value: 'KARACHI_KICT', label: 'Karachi Port (KICT)' },
  { value: 'KARACHI_PICT', label: 'Karachi Port (PICT)' },
  { value: 'KARACHI_SAPT', label: 'Karachi Port (SAPT)' },
  { value: 'PORT_QASIM_QICT', label: 'Port Qasim (QICT)' },
  { value: 'LAHORE_DRY_PORT', label: 'Lahore Dry Port' },
  { value: 'FAISALABAD_DRY_PORT_FDPT', label: 'Faisalabad Dry Port (FDPT)' },
  { value: 'ALLAMA_IQBAL_AIRPORT', label: 'Allama Iqbal Airport' },
  { value: 'OTHER', label: 'Other' },
] as const;

export const SERVICE_VEHICLE_TYPES = [
  'CHASSIS_20',
  'CHASSIS_40',
  'FLATBED',
  'MAZDA_SHEHZORE',
  'BOX_TRUCK',
  'LOW_BED_TRAILER',
] as const;

export type ServiceVehicleType = (typeof SERVICE_VEHICLE_TYPES)[number];

export const SERVICE_VEHICLE_TYPE_LABELS: Record<ServiceVehicleType, string> = {
  CHASSIS_20: "20' Container Chassis",
  CHASSIS_40: "40' Container Chassis",
  FLATBED: 'Flatbed',
  MAZDA_SHEHZORE: 'Mazda / Shehzore',
  BOX_TRUCK: 'Box Truck',
  LOW_BED_TRAILER: 'Low-Bed Trailer',
};

export const SERVICE_WAREHOUSE_TASKS = [
  'PALLETIZING',
  'SHRINK_WRAPPING',
  'LABELING_BARCODING',
  'RE_PACKING',
  'CROSS_DOCKING',
  'LOADING_UNLOADING_LABOR',
] as const;

export type ServiceWarehouseTask = (typeof SERVICE_WAREHOUSE_TASKS)[number];

export const SERVICE_WAREHOUSE_TASK_LABELS: Record<ServiceWarehouseTask, string> = {
  PALLETIZING: 'Palletizing',
  SHRINK_WRAPPING: 'Shrink Wrapping',
  LABELING_BARCODING: 'Labeling / Barcoding',
  RE_PACKING: 'Re-packing',
  CROSS_DOCKING: 'Cross-Docking',
  LOADING_UNLOADING_LABOR: 'Loading/Unloading Labor',
};

export const SERVICE_DOCUMENT_CERTIFICATE_TYPES = [
  'CERTIFICATE_OF_ORIGIN',
  'SGS_PSI_INSPECTION',
  'FUMIGATION_CERTIFICATE',
  'PHYTOSANITARY_HEALTH_CERT',
  'EMBASSY_LEGALIZATION',
] as const;

export type ServiceDocumentCertificateType =
  (typeof SERVICE_DOCUMENT_CERTIFICATE_TYPES)[number];

export const SERVICE_DOCUMENT_CERTIFICATE_LABELS: Record<
  ServiceDocumentCertificateType,
  string
> = {
  CERTIFICATE_OF_ORIGIN: 'Certificate of Origin (COO)',
  SGS_PSI_INSPECTION: 'SGS / PSI Inspection',
  FUMIGATION_CERTIFICATE: 'Fumigation Certificate',
  PHYTOSANITARY_HEALTH_CERT: 'Phytosanitary / Health Cert',
  EMBASSY_LEGALIZATION: 'Embassy Legalization',
};

export const SERVICE_PACKAGE_TYPES = [
  'CARTONS',
  'PALLETS',
  'CONTAINERS',
  'LOOSE',
] as const;

export type ServicePackageType = (typeof SERVICE_PACKAGE_TYPES)[number];

export const SERVICE_PACKAGE_TYPE_LABELS: Record<ServicePackageType, string> = {
  CARTONS: 'Cartons',
  PALLETS: 'Pallets',
  CONTAINERS: 'Containers',
  LOOSE: 'Loose',
};

export function isServiceJobType(jobType?: string | null): boolean {
  const t = String(jobType ?? '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  return t === 'SERVICE_JOB' || t === 'SERVICE';
}
