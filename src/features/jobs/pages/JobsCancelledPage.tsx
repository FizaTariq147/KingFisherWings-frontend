import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { appType, listShell, erpTable } from '@/lib/erpTypography';
import { Button } from '@/components/ui/Button';
import { PageBackLink } from '@/components/ui/PageBackLink';
import { EmptyState, ErrorState, OperationTypeBadge } from '@/components/erp';
import { useAuthStore } from '@/store/authStore';
import { JobInvoiceCell } from '../components/JobTable/JobInvoiceCell';
import { JobStaffLockedModal } from '../components/JobStaffLockedModal';
import { jobService } from '../services/job.service';
import { jobStatusDisplayLabel } from '../constants/job.constants';
import type { Job } from '../types/job.types';
import { jobDetailPath, jobDisplayNumber } from '../utils/jobRoute';
import { getErrorMessage } from '../utils/getErrorMessage';

function formatWhen(value?: string): string {
  if (!value?.trim()) return '—';
  const d = Date.parse(value);
  if (!Number.isFinite(d)) return value;
  return new Date(d).toLocaleString();
}

function jobCancelReason(job: Job): string {
  return job.cancel_reason?.trim() || job.close_reason?.trim() || '';
}

/** Dashboard header “Cancelled” tab — jobs with status CANCELLED only. */
export default function JobsCancelledPage() {
  const navigate = useNavigate();
  const accessToken = useAuthStore((s) => s.accessToken);
  const [page, setPage] = useState(1);
  const [lockedJob, setLockedJob] = useState<Job | null>(null);

  const query = useQuery({
    queryKey: ['jobs', 'cancelled', page] as const,
    queryFn: () =>
      jobService.list({
        page,
        limit: 25,
        order: 'desc',
        status: 'CANCELLED',
        skip_client_hydrate: true,
      }),
    enabled: Boolean(accessToken),
  });

  const jobs = query.data?.jobs ?? [];
  const meta = query.data?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const rows = useMemo(
    () =>
      jobs.filter(
        (job) => String(job.status ?? '').trim().toUpperCase() === 'CANCELLED',
      ),
    [jobs],
  );

  return (
    <div className={listShell.page}>
      <PageBackLink to="/dashboard" label="Back to dashboard" />
      <div className={listShell.card}>
        <div className={listShell.header}>
          <div className="min-w-0">
            <h2 className={appType.pageTitle}>Cancelled jobs</h2>
            <p className="mt-1 text-[13px] text-[#64748b]">
              Jobs with status CANCELLED. Mutations stay locked until a reopen is approved.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<RefreshCw className={query.isFetching ? 'animate-spin' : undefined} />}
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Refresh
          </Button>
        </div>

        {query.isLoading ? (
          <p className="p-4 text-[13px] text-[#64748b]">Loading cancelled jobs…</p>
        ) : query.isError ? (
          <ErrorState
            message={getErrorMessage(query.error) || 'Failed to load cancelled jobs.'}
            onRetry={() => void query.refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No cancelled jobs"
            description="Jobs cancelled from ops will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className={erpTable.table}>
              <thead>
                <tr>
                  <th className={erpTable.th}>Job</th>
                  <th className={erpTable.th}>Type</th>
                  <th className={erpTable.th}>Invoice</th>
                  <th className={erpTable.th}>Reason</th>
                  <th className={erpTable.th}>Status</th>
                  <th className={erpTable.th}>Updated</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((job) => (
                  <tr
                    key={job.id}
                    className={`${erpTable.row} cursor-pointer`}
                    onClick={() => setLockedJob(job)}
                  >
                    <td className={erpTable.td}>
                      <button
                        type="button"
                        className="font-medium text-[var(--color-primary-700)] underline-offset-2 hover:underline"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLockedJob(job);
                        }}
                      >
                        {jobDisplayNumber(job)}
                      </button>
                    </td>
                    <td className={erpTable.td}>
                      <OperationTypeBadge code={job.job_type} />
                    </td>
                    <td className={erpTable.td}>
                      <JobInvoiceCell job={job} />
                    </td>
                    <td className={`${erpTable.td} max-w-[240px]`}>
                      <span className="whitespace-normal break-words text-[12px] text-[var(--color-neutral-700)]">
                        {jobCancelReason(job) || '—'}
                      </span>
                    </td>
                    <td className={erpTable.td}>{jobStatusDisplayLabel(job)}</td>
                    <td className={erpTable.td}>{formatWhen(job.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-between gap-2 border-t border-[var(--fresa-border,#E8EEF5)] px-4 py-3 text-[12px] text-[#64748B]">
            <span>
              Page {meta?.page ?? page} of {totalPages}
              {meta?.total != null ? ` · ${meta.total} total` : ''}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={page <= 1 || query.isFetching}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={page >= totalPages || query.isFetching}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <JobStaffLockedModal
        open={Boolean(lockedJob)}
        job={lockedJob}
        onClose={() => setLockedJob(null)}
        onViewReadOnly={() => {
          if (!lockedJob) return;
          const path = jobDetailPath(lockedJob);
          setLockedJob(null);
          navigate(path);
        }}
      />
    </div>
  );
}
