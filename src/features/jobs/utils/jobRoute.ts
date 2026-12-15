import type { JobSegmentKey, JobType } from '../constants/job.constants';
import { DOOR_TO_DOOR_TAG, JOB_SEGMENTS } from '../constants/job.constants';
import { canonicalizeJobType } from './canonicalizeJobType';

export function segmentFromPath(pathname: string): JobSegmentKey | null {
  if (pathname.startsWith('/jobs/air-export')) return 'air-export';
  if (pathname.startsWith('/jobs/air-import')) return 'air-import';
  if (pathname.startsWith('/jobs/sea-export')) return 'sea-export';
  if (pathname.startsWith('/jobs/sea-import')) return 'sea-import';
  if (pathname.startsWith('/jobs/consolidation')) return 'consolidation';
  if (pathname.startsWith('/jobs/customs-clearance')) return 'customs-clearance';
  if (pathname.startsWith('/jobs/road-freight')) return 'road-freight';
  if (pathname.startsWith('/jobs/courier')) return 'courier';
  if (pathname.startsWith('/jobs/door-to-door-air')) return 'door-to-door-air';
  if (pathname.startsWith('/jobs/door-to-door-sea')) return 'door-to-door-sea';
  if (pathname.startsWith('/jobs/service-job')) return 'service-job';
  return null;
}

export function jobRoutePrefix(segment: JobSegmentKey): string {
  return JOB_SEGMENTS[segment].routePrefix;
}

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

export function segmentForJobType(
  jobType: JobType | string,
  opts?: { tags?: unknown; service_scope?: unknown },
): JobSegmentKey {
  const normalized = canonicalizeJobType(jobType);
  const doorToDoor =
    hasDoorToDoorTag(opts?.tags) ||
    String(opts?.service_scope ?? '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_') === 'DOOR_TO_DOOR';
  if (doorToDoor) {
    if (
      normalized === 'DOOR_TO_DOOR_SEA' ||
      normalized.startsWith('SEA_') ||
      normalized === 'NVOCC_EXPORT'
    ) {
      return 'door-to-door-sea';
    }
    return 'door-to-door-air';
  }
  for (const [key, seg] of Object.entries(JOB_SEGMENTS) as Array<
    [JobSegmentKey, (typeof JOB_SEGMENTS)[JobSegmentKey]]
  >) {
    if (seg.jobTypes.includes(normalized)) return key;
  }
  if (normalized === 'AIR_IMPORT') return 'air-import';
  if (normalized === 'CUSTOMS_CLEARANCE') return 'customs-clearance';
  if (normalized === 'SERVICE_JOB' || normalized === 'SERVICE') return 'service-job';
  if (normalized === 'WAREHOUSE') return 'road-freight';
  if (normalized === 'COURIER') return 'courier';
  if (normalized === 'DOOR_TO_DOOR_AIR') return 'door-to-door-air';
  if (normalized === 'DOOR_TO_DOOR_SEA') return 'door-to-door-sea';
  if (normalized === 'ROAD_FREIGHT' || normalized === 'LAND') {
    return 'road-freight';
  }
  if (normalized === 'SEA_CONSOLIDATION' || normalized === 'CONSOLIDATION') {
    return 'consolidation';
  }
  if (
    normalized === 'SEA_FCL_IMPORT' ||
    normalized === 'SEA_LCL_IMPORT' ||
    normalized === 'NVOCC_IMPORT'
  ) {
    return 'sea-import';
  }
  if (normalized.startsWith('SEA_') || normalized === 'NVOCC_EXPORT') return 'sea-export';
  return 'air-export';
}

export function jobDetailPath(
  job: {
    id: string;
    job_type: JobType | string;
    tags?: unknown;
    service_scope?: unknown;
  },
  opts?: { tab?: string },
): string {
  const jt = canonicalizeJobType(job.job_type);
  const base = `${jobRoutePrefix(
    segmentForJobType(jt, {
      tags: job.tags,
      service_scope: job.service_scope,
    }),
  )}/${job.id}`;
  // Default opens Show All on JobDetailPage; pass opts.tab for deep-links (e.g. booking_form).
  if (opts?.tab) return `${base}?tab=${encodeURIComponent(opts.tab)}`;
  return base;
}

/**
 * User-facing job reference — always prefer job number over UUID.
 * Never show a bare UUID; fall back to a short "Job …" stub only when number is missing.
 */
export function jobDisplayNumber(job: {
  job_number?: string | null;
  jobNumber?: string | null;
  id?: string | null;
  job_id?: string | null;
}): string {
  const number = String(job.job_number ?? job.jobNumber ?? '').trim();
  if (number) return number;
  const id = String(job.id ?? job.job_id ?? '').trim();
  if (id) return `Job ${id.slice(0, 8)}`;
  return '—';
}

/** Resolve display text from either a number or an id-only link field. */
export function jobRefLabel(opts: {
  job_number?: string | null;
  jobNumber?: string | null;
  job_id?: string | null;
  jobId?: string | null;
}): string {
  return jobDisplayNumber({
    job_number: opts.job_number ?? opts.jobNumber,
    id: opts.job_id ?? opts.jobId,
  });
}

/** True when status alone does not block job edits. COMPLETED stays workable. */
export function jobEditable(status: string): boolean {
  const s = String(status ?? '').trim().toUpperCase();
  return s !== 'CLOSED' && s !== 'CANCELLED';
}
