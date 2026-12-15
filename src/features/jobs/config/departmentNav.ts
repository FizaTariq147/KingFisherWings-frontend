import type { JobType } from '../constants/job.constants';

/**
 * Operations departments shown in the sidebar.
 * Clicking a department (except NVOCC) opens a tile hub for Jobs / Quotations /
 * Enquiries / Shipments scoped to that mode. NVOCC keeps its own module menu.
 * Door to Door uses a mode picker (Air / Sea) instead of the 4-tile hub.
 */
export type DepartmentNavKey =
  | 'air-export'
  | 'air-import'
  | 'sea-export'
  | 'sea-import'
  | 'consolidation'
  | 'road-freight'
  | 'courier'
  | 'door-to-door'
  | 'customs-clearance'
  | 'service-job'
  | 'nvocc';

export type DepartmentHubTile = {
  id: string;
  title: string;
  description: string;
  path: string;
  iconColor: string;
};

export type DepartmentNavDef = {
  key: DepartmentNavKey;
  label: string;
  /** Sidebar / hub entry path. */
  hubPath: string;
  /** Job list route. */
  jobsPath: string;
  jobTypes: JobType[];
  /** Primary type when list APIs accept a single job_type / service_type. */
  primaryType: JobType;
  /** When true, sidebar opens the existing NVOCC module menu (not the 4-tile hub). */
  useNativeMenu?: boolean;
  /**
   * Custom hub tiles (e.g. Door to Door → Air / Sea).
   * When set, replaces the standard Jobs / Shipments / Enquiries / Quotations grid.
   */
  hubTiles?: DepartmentHubTile[];
};

export const DEPARTMENT_NAV: DepartmentNavDef[] = [
  {
    key: 'air-export',
    label: 'Air Export',
    hubPath: '/departments/air-export',
    jobsPath: '/jobs/air-export',
    jobTypes: ['AIR_EXPORT'],
    primaryType: 'AIR_EXPORT',
  },
  {
    key: 'air-import',
    label: 'Air Import',
    hubPath: '/departments/air-import',
    jobsPath: '/jobs/air-import',
    jobTypes: ['AIR_IMPORT'],
    primaryType: 'AIR_IMPORT',
  },
  {
    key: 'sea-export',
    label: 'Sea Export',
    hubPath: '/departments/sea-export',
    jobsPath: '/jobs/sea-export',
    jobTypes: ['SEA_FCL_EXPORT', 'SEA_LCL_EXPORT'],
    primaryType: 'SEA_FCL_EXPORT',
  },
  {
    key: 'sea-import',
    label: 'Sea Import',
    hubPath: '/departments/sea-import',
    jobsPath: '/jobs/sea-import',
    jobTypes: ['SEA_FCL_IMPORT', 'SEA_LCL_IMPORT'],
    primaryType: 'SEA_FCL_IMPORT',
  },
  {
    key: 'consolidation',
    label: 'Consolidation',
    hubPath: '/departments/consolidation',
    jobsPath: '/jobs/consolidation',
    /** Master consol jobs — houses sit under these via parent_job_id. */
    jobTypes: ['SEA_CONSOLIDATION', 'SEA_LCL_EXPORT', 'SEA_LCL_IMPORT'],
    primaryType: 'SEA_CONSOLIDATION',
  },
  {
    key: 'road-freight',
    label: 'Road Freight',
    hubPath: '/departments/road-freight',
    jobsPath: '/jobs/road-freight',
    jobTypes: ['ROAD_FREIGHT', 'LAND'],
    primaryType: 'ROAD_FREIGHT',
  },
  {
    key: 'courier',
    label: 'Courier',
    hubPath: '/departments/courier',
    jobsPath: '/jobs/courier',
    jobTypes: ['COURIER'],
    primaryType: 'COURIER',
  },
  {
    key: 'door-to-door',
    label: 'Door to Door',
    hubPath: '/departments/door-to-door',
    /** Prefix — highlights sidebar for both `/jobs/door-to-door-air` and `-sea`. */
    jobsPath: '/jobs/door-to-door',
    jobTypes: ['DOOR_TO_DOOR_AIR', 'DOOR_TO_DOOR_SEA'],
    primaryType: 'DOOR_TO_DOOR_AIR',
    hubTiles: [
      {
        id: 'door-air',
        title: 'Air jobs',
        description: 'List door-to-door air bookings — create from the list.',
        path: '/jobs/door-to-door-air',
        iconColor: 'bg-sky-500',
      },
      {
        id: 'door-sea',
        title: 'Sea jobs',
        description: 'List door-to-door sea bookings (FCL / LCL) — create from the list.',
        path: '/jobs/door-to-door-sea',
        iconColor: 'bg-teal-500',
      },
    ],
  },
  {
    key: 'customs-clearance',
    label: 'Customs Clearance',
    hubPath: '/departments/customs-clearance',
    jobsPath: '/jobs/customs-clearance',
    jobTypes: ['CUSTOMS_CLEARANCE'],
    primaryType: 'CUSTOMS_CLEARANCE',
  },
  {
    key: 'service-job',
    label: 'Service Job',
    hubPath: '/departments/service-job',
    jobsPath: '/jobs/service-job',
    jobTypes: ['SERVICE_JOB'],
    primaryType: 'SERVICE_JOB',
  },
  {
    key: 'nvocc',
    label: 'NVOCC',
    hubPath: '/nvocc',
    jobsPath: '/nvocc/all-jobs',
    jobTypes: ['NVOCC_EXPORT', 'NVOCC_IMPORT'],
    primaryType: 'NVOCC_EXPORT',
    useNativeMenu: true,
  },
];

/** Departments that use the shared hub (excludes NVOCC). */
export const DEPARTMENT_HUB_KEYS = DEPARTMENT_NAV.filter((d) => !d.useNativeMenu).map(
  (d) => d.key,
);

export function departmentByKey(key: string | null | undefined): DepartmentNavDef | undefined {
  if (!key) return undefined;
  return DEPARTMENT_NAV.find((d) => d.key === key);
}

export function departmentChildPaths(dept: DepartmentNavDef) {
  const q = `dept=${encodeURIComponent(dept.key)}`;
  return {
    jobs: dept.jobsPath,
    quotations: `/quotations/all?${q}`,
    enquiries: `/sales/enquiries?${q}`,
    shipments: `/operations/shipments?${q}`,
  };
}
