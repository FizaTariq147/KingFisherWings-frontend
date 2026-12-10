import {
  DOOR_TO_DOOR_TAG,
  type JobType,
} from '../constants/job.constants';
import type { Job } from '../types/job.types';
import { canonicalizeJobType } from './canonicalizeJobType';

function hasDoorToDoorTag(tags: unknown): boolean {
  if (!Array.isArray(tags)) return false;
  return tags.some(
    (t) =>
      String(t ?? '')
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, '_') === DOOR_TO_DOOR_TAG,
  );
}

/** Infer job_type from numbers like JOB/FI/11/26/00004 when list payload omits/mis-labels type. */
export function inferJobTypeFromJobNumber(jobNumber?: string): JobType | undefined {
  const n = String(jobNumber ?? '')
    .trim()
    .toUpperCase();
  if (!n) return undefined;
  if (n.includes('/FI/') || n.includes('-FI-')) return 'SEA_FCL_IMPORT';
  if (n.includes('/FE/') || n.includes('-FE-')) return 'SEA_FCL_EXPORT';
  if (n.includes('/LI/') || n.includes('-LI-')) return 'SEA_LCL_IMPORT';
  if (n.includes('/LE/') || n.includes('-LE-')) return 'SEA_LCL_EXPORT';
  if (n.includes('/AE/') || n.includes('-AE-')) return 'AIR_EXPORT';
  if (n.includes('/AI/') || n.includes('-AI-')) return 'AIR_IMPORT';
  if (n.includes('/RF/') || n.includes('-RF-')) return 'ROAD_FREIGHT';
  if (n.includes('/LD/') || n.includes('-LD-') || n.includes('/LN/') || n.includes('-LN-')) {
    return 'LAND';
  }
  if (n.includes('/CC/') || n.includes('-CC-')) return 'CUSTOMS_CLEARANCE';
  if (n.includes('/NI/') || n.includes('-NI-')) return 'NVOCC_IMPORT';
  if (n.includes('/NE/') || n.includes('-NE-') || n.includes('/NV/') || n.includes('-NV-')) {
    return 'NVOCC_EXPORT';
  }
  if (n.includes('/CR/') || n.includes('-CR-')) return 'COURIER';
  if (n.includes('/DDA/') || n.includes('-DDA-')) return 'DOOR_TO_DOOR_AIR';
  if (n.includes('/DDS/') || n.includes('-DDS-')) return 'DOOR_TO_DOOR_SEA';
  return undefined;
}

function isDoorToDoorScope(scope: unknown): boolean {
  return (
    String(scope ?? '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_') === 'DOOR_TO_DOOR'
  );
}

/**
 * Prefer job-number mid-code when normalize defaulted to AIR_EXPORT or type is missing.
 * Door-to-door bookings (mapped to AIR/SEA on create) remapped via tag or service_scope.
 * Used so staff department / Active shipments filters do not drop Sea/Road rows.
 */
export function effectiveJobListType(
  job: Pick<Job, 'job_type' | 'job_number' | 'tags' | 'service_scope'>,
): JobType {
  const fromNumber = inferJobTypeFromJobNumber(job.job_number);
  const fromField = canonicalizeJobType(String(job.job_type ?? ''));
  if (hasDoorToDoorTag(job.tags) || isDoorToDoorScope(job.service_scope)) {
    if (
      fromField === 'DOOR_TO_DOOR_SEA' ||
      fromField.startsWith('SEA_') ||
      fromNumber?.startsWith('SEA_')
    ) {
      return 'DOOR_TO_DOOR_SEA';
    }
    return 'DOOR_TO_DOOR_AIR';
  }
  if (fromNumber && (fromField === 'AIR_EXPORT' || !job.job_type)) return fromNumber;
  if (fromNumber && fromField !== fromNumber) return fromNumber;
  return fromField;
}
