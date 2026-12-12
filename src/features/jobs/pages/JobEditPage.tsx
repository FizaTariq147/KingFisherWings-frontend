import { useMemo } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { FormPageHeader } from '@/components/ui/FormPageHeader';
import { useAuth } from '@/hooks/useAuth';
import { useReturnNavigation } from '@/lib/navigation/returnNavigation';
import {
  isOpsUnrestrictedRole,
  isTenantUserManagerRole,
  resolveAuthRoleSlug,
  TENANT_USER_MANAGER_ROLE_SLUGS,
} from '@/features/users/constants/userPermissions';
import { JobForm } from '../components/JobForm';
import {
  JOB_TYPE_WIZARD_OPTIONS,
  type JobSegmentKey,
  type JobType,
} from '../constants/job.constants';
import { useJob, useUpdateJob } from '../hooks/useJobs';
import type { UpdateJobFormValues } from '../types/job.types';
import { canEditJob } from '../utils/canDeleteJob';
import { filterJobTypesByStaffAccess } from '../utils/filterJobTypesByStaffAccess';
import { getErrorMessage } from '../utils/getErrorMessage';
import { isHandoffLimitedJob, isJobHardClosed } from '../utils/isHandoffLimitedJob';
import { jobDetailPath, jobRoutePrefix, segmentFromPath } from '../utils/jobRoute';
import { jobToFormValues } from '../utils/prepareJobPayload';

export default function JobEditPage() {
  const { id = '' } = useParams();
  const { pathname } = useLocation();
  const { user, hasRole, hasEnabledModule } = useAuth();
  const segment = (segmentFromPath(pathname) ?? 'air-export') as JobSegmentKey;
  const prefix = jobRoutePrefix(segment);
  const detailPath = `${prefix}/${id}`;
  const { goBack } = useReturnNavigation(detailPath);
  const { data: job, isLoading, isError, error } = useJob(id);
  const update = useUpdateJob(id);

  const roleSlug = resolveAuthRoleSlug(user?.role);
  const isTenantAdmin =
    isTenantUserManagerRole(roleSlug) ||
    TENANT_USER_MANAGER_ROLE_SLUGS.some((s) => hasRole(s));
  const opsUnrestricted =
    Boolean(user?.unrestrictedOps) ||
    isOpsUnrestrictedRole(roleSlug) ||
    isTenantAdmin;

  const allowedJobTypes = useMemo(() => {
    const filtered = filterJobTypesByStaffAccess({
      permissions: user?.permissions ?? [],
      visibleJobTypes: user?.visibleJobTypes,
      writableJobTypes: user?.writableJobTypes,
      unrestrictedOps: opsUnrestricted,
      isTenantAdmin: isTenantAdmin || isOpsUnrestrictedRole(roleSlug),
      isModuleEnabled: hasEnabledModule,
      candidates: JOB_TYPE_WIZARD_OPTIONS,
      mode: 'create',
    });
    const current = job?.job_type as JobType | undefined;
    if (current && !filtered.includes(current)) {
      return [...filtered, current];
    }
    return filtered;
  }, [
    user?.permissions,
    user?.visibleJobTypes,
    user?.writableJobTypes,
    opsUnrestricted,
    isTenantAdmin,
    roleSlug,
    hasEnabledModule,
    job?.job_type,
  ]);

  if (isLoading) {
    return <p className="text-sm text-[var(--color-neutral-400)]">Loading…</p>;
  }
  if (isError || !job) {
    return (
      <p className="text-sm text-[var(--color-danger-600)]">
        {getErrorMessage(error) || 'Job not found.'}
      </p>
    );
  }

  const statusUpper = String(job.status ?? '').trim().toUpperCase();
  // OpenAPI PATCH /jobs/:id — not allowed once COMPLETED, CLOSED, or CANCELLED.
  // COMPLETED stays workable on job detail (change-status, charges, …); header PATCH is blocked.
  const patchBlockedByStatus =
    statusUpper === 'COMPLETED' ||
    statusUpper === 'CLOSED' ||
    statusUpper === 'CANCELLED';

  if (
    isJobHardClosed(job) ||
    patchBlockedByStatus ||
    isHandoffLimitedJob(job, user) ||
    !canEditJob(job, user)
  ) {
    const detailHref = jobDetailPath(job);
    return (
      <div className="space-y-3">
        <FormPageHeader title="Edit job" onBack={goBack} backLabel="Back to job" />
        <p className="text-sm text-[var(--color-danger-600)]">
          {isJobHardClosed(job) || statusUpper === 'CLOSED'
            ? 'Job is closed. Request reopen and wait for Tenant Admin approval before editing.'
            : statusUpper === 'COMPLETED'
              ? 'Completed jobs stay workable on the job detail (status, charges, docs). Header PATCH /jobs/:id is not allowed — use change-status or reopen if you need a full header edit.'
              : statusUpper === 'CANCELLED'
                ? 'Cancelled jobs are read-only until reopened.'
            : isHandoffLimitedJob(job, user)
              ? 'Handoff-limited view — full edit is not available. Use containers, assign trucker, or port token on the job detail.'
              : 'You do not have permission to edit this job.'}
        </p>
        <Link to={detailHref} className="text-sm font-medium text-[var(--color-primary-700)] underline">
          Open job detail
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <FormPageHeader title="Edit job" onBack={goBack} backLabel="Back to job" />
      <JobForm
        mode="edit"
        jobTypeOptions={allowedJobTypes}
        defaultValues={jobToFormValues(job) as UpdateJobFormValues}
        isSubmitting={update.isPending}
        onCancel={goBack}
        onSubmit={async (values) => {
          await update.mutateAsync(values as UpdateJobFormValues);
          goBack();
        }}
      />
    </div>
  );
}
