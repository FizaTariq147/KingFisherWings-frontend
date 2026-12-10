import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { OperationTypeBadge } from '@/components/erp';
import { jobStatusDisplayLabel } from '../constants/job.constants';
import type { Job } from '../types/job.types';
import { jobDisplayNumber } from '../utils/jobRoute';

type Props = {
  open: boolean;
  job: Job | null;
  onClose: () => void;
  /** Continue to read-only detail. */
  onViewReadOnly?: () => void;
};

/**
 * Shown when staff open a CLOSED / CANCELLED job.
 * Data is readable; changes require Tenant Admin reopen.
 */
export function JobStaffLockedModal({ open, job, onClose, onViewReadOnly }: Props) {
  if (!job) return null;
  const status = jobStatusDisplayLabel(job);
  const statusCode = String(job.status ?? '').trim().toUpperCase();
  const isCancelled = statusCode === 'CANCELLED';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isCancelled ? 'Cancelled job — read only' : 'Closed job — read only'}
      size="md"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={onClose}>
            Close
          </Button>
          {onViewReadOnly ? (
            <Button type="button" size="sm" variant="primary" onClick={onViewReadOnly}>
              View job data
            </Button>
          ) : null}
        </div>
      }
    >
      <div className="space-y-3 text-[13px] text-[var(--color-neutral-800)]">
        <div className="rounded-sm border border-[var(--fresa-border,#C9D3DF)] bg-[var(--fresa-page-bg,#F4F6F9)] px-3 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-neutral-500)]">
            Job status
          </p>
          <p className="mt-1 text-[16px] font-semibold text-[var(--fresa-header-text,#0A2942)]">
            {status}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="font-medium text-[var(--color-primary-700)]">
              {jobDisplayNumber(job)}
            </span>
            <OperationTypeBadge code={job.job_type} />
          </div>
        </div>
        <p>
          You can <strong>only read</strong> this job&apos;s data. Editing, status changes, and
          other ops actions are blocked while the job is {isCancelled ? 'cancelled' : 'closed'}.
        </p>
        <p className="text-[var(--color-neutral-600)]">
          To make changes, please <strong>reopen</strong> it (staff: submit a reopen request;
          Tenant Admin: approve or reopen directly).
        </p>
        {(job.close_reason || job.cancel_reason) && (
          <p className="rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-950">
            <span className="font-semibold">Reason: </span>
            {job.cancel_reason || job.close_reason}
          </p>
        )}
      </div>
    </Modal>
  );
}
