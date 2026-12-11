import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { appType, listShell } from '@/lib/erpTypography';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PageBackLink } from '@/components/ui/PageBackLink';
import { EmptyState, ErrorState } from '@/components/erp';
import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store/authStore';
import { JobConfirmModal } from '../components/JobConfirmModal';
import { isOpsUnrestrictedUser } from '../utils/isOpsUnrestrictedUser';
import {
  JobMisFilters,
  jobMisDraftFromSearch,
  jobMisFilterDraftToListParams,
  useJobMisFilterDraft,
} from '../components/JobFilters/JobMisFilters';
import { JobTable } from '../components/JobTable';
import {
  DEFAULT_JOB_PAGE_SIZE,
  JOB_SEGMENTS,
  type JobSegmentKey,
  type JobType,
} from '../constants/job.constants';
import { useJobLifecycleMutations } from '../hooks/useJobActions';
import { useJobConfirmState } from '../hooks/useJobConfirmState';
import { useVisibleJobListScope } from '../hooks/useVisibleJobListParams';
import { jobService } from '../services/job.service';
import type { Job } from '../types/job.types';
import { canonicalizeJobType } from '../utils/canonicalizeJobType';
import {
  effectiveJobListType,
  inferJobTypeFromJobNumber,
} from '../utils/effectiveJobListType';
import { getErrorMessage } from '../utils/getErrorMessage';
import { resolveListProbesFromCounts } from '../utils/resolveListProbesFromCounts';
import { staffAlignedJobListParams } from '../utils/staffAlignedJobListParams';
import { jobDetailPath, jobRoutePrefix, segmentFromPath } from '../utils/jobRoute';

/** Stamp job_type from job-number mid-code when it maps into this department. */
function stampJobForSegment(
  job: Job,
  segmentTypes: ReadonlySet<JobType>,
): Job | null {
  const resolved = effectiveJobListType(job);
  if (segmentTypes.has(resolved)) {
    return job.job_type === resolved ? job : { ...job, job_type: resolved };
  }
  const fromNum = inferJobTypeFromJobNumber(job.job_number);
  if (fromNum && segmentTypes.has(fromNum)) {
    return { ...job, job_type: fromNum };
  }
  return null;
}

/**
 * Operation department job list (staff + admin) — same rules for both:
 * - ACL = job type grants for this department OR org-dept handoff OR assignee
 *   (not org department_id query — BE uses actor User.department_id)
 * - Show every job of those types created by admin or staff
 * - Staff with any grant in the segment sees the full department type set
 *   (e.g. Sea Export = FCL+LCL), matching admin department pages
 */
export default function JobListPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const accessToken = useAuthStore((s) => s.accessToken);
  const { pathname } = location;
  const segment = segmentFromPath(pathname) ?? 'air-export';
  const segmentConfig = JOB_SEGMENTS[segment as JobSegmentKey];

  const [page, setPage] = useState(1);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const { confirm, requestConfirm, closeConfirm } = useJobConfirmState();
  const { draft, setDraft, applied, submit, setApplied } = useJobMisFilterDraft(
    DEFAULT_JOB_PAGE_SIZE,
    () => jobMisDraftFromSearch(location.search, DEFAULT_JOB_PAGE_SIZE),
  );

  useEffect(() => {
    const seeded = jobMisDraftFromSearch(location.search, applied.rows || DEFAULT_JOB_PAGE_SIZE);
    if (!seeded.status && !seeded.category) return;
    if (seeded.status === applied.status && seeded.category === applied.category) return;
    setDraft((prev) => ({ ...prev, status: seeded.status, category: seeded.category }));
    setApplied((prev) => ({ ...prev, status: seeded.status, category: seeded.category }));
    setPage(1);
  }, [location.search, applied.status, applied.category, applied.rows, setDraft, setApplied]);

  useEffect(() => {
    setPage(1);
  }, [segment, applied]);

  const allowedSegmentTypes = segmentConfig.jobTypes;
  const listApiJobTypes = segmentConfig.listApiJobTypes ?? allowedSegmentTypes;
  const segmentTypeSet = useMemo(
    () => new Set<JobType>(allowedSegmentTypes),
    [allowedSegmentTypes],
  );

  const fullScope = useVisibleJobListScope();
  const segmentScope = useVisibleJobListScope({
    candidates: [...new Set([...allowedSegmentTypes, ...listApiJobTypes])],
    fullSegmentIfAnyAccess: true,
  });

  const currentUserId = useAuthStore((s) => s.user?.id);

  const filterParams = useMemo(() => {
    const params = jobMisFilterDraftToListParams(applied, 1, {
      segmentJobTypes: allowedSegmentTypes,
      currentUserId,
    });
    // Department pages scope to segment job types; never org department_id.
    // Transport handoff-only: assignee queue — no job_type fan-out.
    if (fullScope.assigneeOnly) {
      params.job_type = undefined;
      params.job_types = undefined;
    } else if (!applied.jobType?.trim()) {
      params.job_type = undefined;
      params.job_types = [...listApiJobTypes];
    }
    if (segmentConfig.mastersOnly) {
      params.masters_only = true;
    }
    return staffAlignedJobListParams(params, {
      isStaff: true,
      allowAdminDepartment: false,
      assigneeOnly: Boolean(fullScope.assigneeOnly),
      assigneeUserId: fullScope.assigneeUserId ?? currentUserId,
    });
  }, [
    applied,
    allowedSegmentTypes,
    listApiJobTypes,
    currentUserId,
    fullScope.assigneeOnly,
    fullScope.assigneeUserId,
    segmentConfig.mastersOnly,
  ]);

  const listQuery = useQuery({
    queryKey: [
      'tenant',
      'jobs',
      'department-segment-v14',
      segment,
      filterParams,
      fullScope.kind,
      segmentScope.probeTypes.slice().sort().join(','),
      fullScope.probeTypes.slice().sort().join(','),
    ],
    queryFn: async () => {
      let expectedTotal = 0;
      let countVisible: string[] | null | undefined;
      try {
        const counts = await jobService.dashboardCounts(
          filterParams.branch_id ? { branch_id: filterParams.branch_id } : {},
        );
        expectedTotal = Number(counts.jobCount ?? 0) || 0;
        countVisible = counts.visibleJobTypes;
      } catch {
        expectedTotal = 0;
      }

      const byId = new Map<string, Job>();
      const takeSegment = (jobs: Job[] | undefined) => {
        for (const job of jobs ?? []) {
          if (!job?.id) continue;
          const stamped = stampJobForSegment(job, segmentTypeSet);
          if (stamped) byId.set(stamped.id, stamped);
        }
      };

      const selectedType = applied.jobType?.trim() as JobType | undefined;
      // Same department type set admin uses when staff has any grant in this segment.
      const segmentTypes =
        segmentScope.probeTypes.length > 0
          ? segmentScope.probeTypes
          : [...allowedSegmentTypes];

      const staffProbes =
        fullScope.probeTypes.length > 0 ? fullScope.probeTypes : segmentTypes;

      const { scopeTypes: listScope, probeTypes: listProbes } =
        resolveListProbesFromCounts({
          staffScopeTypes: fullScope.scopeTypes,
          staffProbeTypes: staffProbes,
          countVisible,
        });

      // 1) Department list like admin: this segment’s job types, any creator.
      //    No org department_id / invented created_by.
      const typedFirst = await jobService.list({
        ...filterParams,
        page: 1,
        limit: 100,
        order: filterParams.order ?? 'desc',
        department_id: undefined,
        created_by: filterParams.created_by,
        salesperson_id: filterParams.salesperson_id,
        job_types: selectedType ? undefined : [...segmentTypes],
        job_type: selectedType || undefined,
      });
      takeSegment(typedFirst.jobs);

      const typedTotal = Math.max(typedFirst.meta?.total ?? 0, byId.size);
      const typedPages = Math.min(10, Math.ceil(Math.max(typedTotal, 1) / 100));
      for (let pageNum = 2; pageNum <= typedPages; pageNum += 1) {
        const more = await jobService.list({
          ...filterParams,
          page: pageNum,
          limit: 100,
          order: filterParams.order ?? 'desc',
          department_id: undefined,
          job_types: selectedType ? undefined : [...segmentTypes],
          job_type: selectedType || undefined,
        });
        takeSegment(more.jobs);
        if ((more.jobs?.length ?? 0) === 0) break;
      }

      // 2) Merge full visible list (admin+staff creates) then keep this segment.
      const visible = await jobService.listVisibleJobs(
        {
          page: 1,
          limit: 100,
          order: filterParams.order ?? 'desc',
          status: filterParams.status,
          search: filterParams.search,
          branch_id: filterParams.branch_id,
          shipper_id: filterParams.shipper_id,
          consignee_id: filterParams.consignee_id,
          from_date: filterParams.from_date,
          to_date: filterParams.to_date,
          date_field: filterParams.date_field,
          department_id: undefined,
          created_by: filterParams.created_by,
          salesperson_id: filterParams.salesperson_id,
          ops_user_id: filterParams.ops_user_id,
        },
        {
          scopeTypes: listScope,
          scopeConfident: false,
          probeTypes: listProbes,
          expectedTotal,
        },
      );
      takeSegment(visible.jobs);

      const visTotal = Math.max(visible.meta?.total ?? 0, expectedTotal);
      if (visTotal > 100) {
        const pages = Math.min(10, Math.ceil(visTotal / 100));
        for (let pageNum = 2; pageNum <= pages; pageNum += 1) {
          const more = await jobService.listVisibleJobs(
            {
              page: pageNum,
              limit: 100,
              order: filterParams.order ?? 'desc',
              status: filterParams.status,
              search: filterParams.search,
              branch_id: filterParams.branch_id,
              department_id: undefined,
              ops_user_id: filterParams.ops_user_id,
            },
            {
              scopeTypes: listScope,
              scopeConfident: false,
              probeTypes: listProbes,
              expectedTotal,
            },
          );
          takeSegment(more.jobs);
          if ((more.jobs?.length ?? 0) === 0) break;
        }
      }

      return {
        jobs: [...byId.values()],
        visibleJobTypes: visible.meta?.visible_job_types ?? countVisible,
        expectedTotal,
      };
    },
    enabled: Boolean(accessToken),
    staleTime: 15_000,
  });

  const lifecycle = useJobLifecycleMutations();
  const prefix = jobRoutePrefix(segment as JobSegmentKey);

  const filteredJobs = useMemo(() => {
    const rows = listQuery.data?.jobs ?? [];
    const selectedType = applied.jobType?.trim() as JobType | undefined;

    const stamped: Job[] = [];
    for (const job of rows) {
      if (selectedType) {
        const type = effectiveJobListType(job);
        const fromNum = inferJobTypeFromJobNumber(job.job_number);
        if (type === selectedType || fromNum === selectedType) {
          stamped.push(
            job.job_type === (fromNum === selectedType ? fromNum : type)
              ? job
              : {
                  ...job,
                  job_type: fromNum === selectedType ? fromNum : type,
                },
          );
        }
        continue;
      }
      const kept = stampJobForSegment(job, segmentTypeSet);
      if (kept) stamped.push(kept);
    }

    // Segment filter blanked a non-empty list — keep mid-code matches only (never other depts).
    if (stamped.length === 0 && rows.length > 0 && !selectedType) {
      for (const job of rows) {
        const fromNum = inferJobTypeFromJobNumber(job.job_number);
        if (fromNum && segmentTypeSet.has(fromNum)) {
          stamped.push({ ...job, job_type: fromNum });
        }
      }
    }

    return stamped;
  }, [listQuery.data?.jobs, applied.jobType, segmentTypeSet]);

  const pageSize = applied.rows || DEFAULT_JOB_PAGE_SIZE;
  const jobs = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredJobs.slice(start, start + pageSize);
  }, [filteredJobs, page, pageSize]);

  const meta = useMemo(
    () => ({
      page,
      limit: pageSize,
      total: filteredJobs.length,
      totalPages: Math.max(1, Math.ceil(filteredJobs.length / pageSize) || 1),
    }),
    [filteredJobs.length, page, pageSize],
  );

  const isLoading = listQuery.isLoading;
  const isFetching = listQuery.isFetching;
  const isError = listQuery.isError;
  const error = listQuery.error;
  const refetch = () => void listQuery.refetch();

  useEffect(() => {
    void listQuery.refetch();
  }, [segment]); // eslint-disable-line react-hooks/exhaustive-deps -- refresh on department change

  const run = async (job: Job, fn: () => Promise<unknown>, successMsg: string) => {
    setActionError(null);
    setActionMessage(null);
    setPendingId(job.id);
    try {
      await fn();
      closeConfirm();
      setActionMessage(successMsg);
      refetch();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className={listShell.page}>
      <PageBackLink to="/dashboard" label="Back" />
      <div className={listShell.card}>
        <div className={listShell.header}>
          <div className="min-w-0">
            <h2 className={appType.pageTitle}>{segmentConfig.label} Jobs</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="create"
              size="sm"
              leftIcon={<Plus />}
              onClick={() => navigate(`${prefix}/new`)}
            >
              {segment === 'door-to-door-air'
                ? 'New air booking'
                : segment === 'door-to-door-sea'
                  ? 'New sea booking'
                  : 'Create'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={isFetching ? 'animate-spin' : undefined} />}
              onClick={() => refetch()}
              disabled={isFetching}
            >
              Refresh
            </Button>
          </div>
        </div>

        <JobMisFilters
          draft={draft}
          onDraftChange={setDraft}
          onSubmit={() => {
            setPage(1);
            submit();
          }}
          isSubmitting={isFetching}
          jobTypeOptions={allowedSegmentTypes}
          jobTypeAllLabel={`All ${segmentConfig.label} types`}
          showOrgDepartmentFilter={false}
          showUserFilters={false}
        />

        {actionError ? (
          <div
            role="alert"
            className="mx-3 mt-2 rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700"
          >
            {actionError}
          </div>
        ) : null}
        {actionMessage ? (
          <div
            role="status"
            className="mx-3 mt-2 rounded-sm border border-green-200 bg-green-50 px-3 py-2 text-[13px] text-green-700"
          >
            {actionMessage}
          </div>
        ) : null}

        {isError ? (
          <div className="px-3 py-3">
            <ErrorState
              message={getErrorMessage(error) || 'Failed to load jobs.'}
              onRetry={() => refetch()}
            />
          </div>
        ) : isLoading ? (
          <div className="space-y-1.5 px-3 py-4" aria-busy>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-8 animate-pulse rounded-sm bg-[#eef2f6]" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <EmptyState
            title="No jobs found."
            description="Adjust filters and click Submit, or create a new job."
          />
        ) : (
          <JobTable
            jobs={jobs}
            isFetching={isFetching}
            meta={meta}
            onPage={setPage}
            pendingId={pendingId}
            showReasonColumn={
              applied.category === 'cancelled' ||
              applied.category === 'closed' ||
              String(applied.status ?? '').toUpperCase() === 'CANCELLED' ||
              String(applied.status ?? '').toUpperCase() === 'CLOSED'
            }
            onView={(j) => navigate(`${prefix}/${j.id}`)}
            onEdit={(j) =>
              navigate(`${prefix}/${j.id}/edit`, {
                state: { from: `${location.pathname}${location.search}` },
              })
            }
            onCancel={(j) => requestConfirm('cancel', j)}
            onComplete={(j) => requestConfirm('complete', j)}
            onClose={(j) => requestConfirm('close', j)}
            onDelete={(j) => requestConfirm('delete', j)}
          />
        )}
      </div>

      {confirm ? (
        <JobConfirmModal
          open
          action={confirm.action}
          job={confirm.job}
          isPending={Boolean(pendingId)}
          allowForceClose={isOpsUnrestrictedUser(user)}
          onClose={closeConfirm}
          onResolveBlocker={(hint) => {
            const j = confirm.job;
            closeConfirm();
            const base = jobDetailPath(j);
            if (hint === 'costing') {
              navigate(`${base}?tab=costing`);
              return;
            }
            if (hint === 'vouchers') {
              navigate(`${base}?tab=vouchers`);
              return;
            }
            navigate(base);
          }}
          onConfirm={(opts) => {
            const j = confirm.job;
            const reason = opts?.reason?.trim();
            if (confirm.action === 'cancel') {
              return run(
                j,
                () =>
                  lifecycle.cancel.mutateAsync({
                    id: j.id,
                    body: reason ? { reason } : undefined,
                  }),
                'Job cancelled.',
              );
            }
            if (confirm.action === 'complete') {
              return run(
                j,
                () =>
                  lifecycle.changeStatus.mutateAsync({
                    id: j.id,
                    dto: { status: 'COMPLETED' },
                  }),
                'Job marked completed.',
              );
            }
            if (confirm.action === 'close') {
              return run(
                j,
                () =>
                  lifecycle.close.mutateAsync({
                    id: j.id,
                    body: {
                      ...(opts?.force ? { force: true } : {}),
                      ...(reason ? { reason } : {}),
                    },
                  }),
                opts?.force ? 'Job force-closed.' : 'Job closed.',
              );
            }
            return run(j, () => lifecycle.remove.mutateAsync(j.id), 'Job deleted.');
          }}
        />
      ) : null}
    </div>
  );
}
