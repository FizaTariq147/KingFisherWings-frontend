import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import type { Job } from '../../types/job.types';
import { jobDisplayNumber } from '../../utils/jobRoute';
import type { JobConfirmAction } from '../../hooks/useJobConfirmState';
import { useJobCloseChecklist } from '../../hooks/useJobCloseChecklist';
import type { JobCloseBlocker } from '../../utils/normalizeJobCloseChecklist';

const CONFIG: Record<
  JobConfirmAction,
  {
    title: string;
    description: (label: string) => string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    reasonLabel: string;
    reasonHint: string;
  }
> = {
  cancel: {
    title: 'Cancel job?',
    description: (label) => `${label} will be marked CANCELLED.`,
    confirmLabel: 'Cancel job',
    variant: 'danger',
    reasonLabel: 'Cancellation reason',
    reasonHint: 'Required — explain why this job is being cancelled.',
  },
  close: {
    title: 'Close job?',
    description: (label) =>
      `${label} will be marked CLOSED. Use Complete when ops are finished — that sets COMPLETED without closing.`,
    confirmLabel: 'Close job',
    variant: 'primary',
    reasonLabel: 'Close reason',
    reasonHint: 'Required — explain why this job is being closed.',
  },
  complete: {
    title: 'Complete job?',
    description: (label) =>
      `${label} will be marked COMPLETED (ops finished). This does not close the job — Close is a separate step.`,
    confirmLabel: 'Mark completed',
    variant: 'primary',
    reasonLabel: 'Reason',
    reasonHint: '',
  },
  delete: {
    title: 'Delete job?',
    description: (label) => `${label} will be soft-deleted.`,
    confirmLabel: 'Delete',
    variant: 'danger',
    reasonLabel: 'Reason',
    reasonHint: '',
  },
};

export type JobConfirmOpts = {
  force?: boolean;
  /** User-entered reason for close / cancel (min 3 chars). */
  reason?: string;
};

interface JobConfirmModalProps {
  open: boolean;
  action: JobConfirmAction;
  job: Job;
  isPending?: boolean;
  /** Tenant Admin / Branch Manager may force-close past checklist blockers. */
  allowForceClose?: boolean;
  onConfirm: (opts?: JobConfirmOpts) => void;
  onClose: () => void;
  /** Navigate to clear a blocker (costing / vouchers / shipments). */
  onResolveBlocker?: (hint: NonNullable<JobCloseBlocker['resolveHint']>) => void;
}

export function JobConfirmModal({
  open,
  action,
  job,
  isPending,
  allowForceClose = false,
  onConfirm,
  onClose,
  onResolveBlocker,
}: JobConfirmModalProps) {
  const checklistQuery = useJobCloseChecklist(
    job.id,
    open && action === 'close',
  );
  const checklist = checklistQuery.data;
  const blockers = checklist?.blockers ?? [];
  const blocked = action === 'close' && blockers.length > 0;
  const needsReason = action === 'close' || action === 'cancel';
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setReason('');
    setReasonError(null);
  }, [open, action, job.id]);

  if (!open) return null;
  const cfg = CONFIG[action];
  const label = jobDisplayNumber(job);
  const reasonOk = !needsReason || reason.trim().length >= 3;

  const submit = (opts?: { force?: boolean }) => {
    if (needsReason && reason.trim().length < 3) {
      setReasonError('Enter at least 3 characters.');
      return;
    }
    setReasonError(null);
    onConfirm({
      ...opts,
      ...(needsReason ? { reason: reason.trim() } : {}),
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={cfg.title}>
      <div className="space-y-4">
        <div className="flex gap-3 rounded-lg border border-[var(--color-warning-200,#FDE68A)] bg-[var(--color-warning-50,#FFFBEB)] px-3 py-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning-600,#D97706)]" />
          <p className="text-sm text-[var(--color-neutral-800)]">
            {cfg.description(label)}
          </p>
        </div>

        {needsReason ? (
          <label className="block space-y-1.5">
            <span className="text-[12px] font-medium text-[var(--color-neutral-800)]">
              {cfg.reasonLabel}
              <span className="text-[var(--color-danger-600)]"> *</span>
            </span>
            <textarea
              className="min-h-[88px] w-full rounded-md border border-[var(--fresa-border,#C9D3DF)] bg-[var(--color-bg,#FFFFFF)] px-3 py-2 text-[13px] text-[var(--color-neutral-900)] outline-none focus:ring-2 focus:ring-[var(--color-primary,#2563EB)]/20"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (reasonError) setReasonError(null);
              }}
              placeholder={cfg.reasonHint}
              disabled={isPending}
              required
              aria-invalid={Boolean(reasonError)}
              aria-describedby={reasonError ? 'job-confirm-reason-error' : undefined}
            />
            {reasonError ? (
              <p
                id="job-confirm-reason-error"
                role="alert"
                className="text-[12px] text-[var(--color-danger-600)]"
              >
                {reasonError}
              </p>
            ) : (
              <p className="text-[11px] text-[var(--color-neutral-500)]">{cfg.reasonHint}</p>
            )}
          </label>
        ) : null}

        {action === 'close' ? (
          <div className="space-y-2 text-[13px]">
            {checklistQuery.isLoading ? (
              <p className="text-[var(--color-neutral-500)]">Checking close checklist…</p>
            ) : checklistQuery.isError ? (
              <p className="text-[var(--color-danger-600)]">
                Could not load close checklist. You can still try to close; the
                server will reject if blockers remain.
              </p>
            ) : blocked ? (
              <div className="rounded-sm border border-[var(--color-danger-100,#FEE2E2)] bg-[var(--color-danger-50,#FEF2F2)] px-3 py-2 text-[var(--color-neutral-800)]">
                <p className="font-medium">
                  Job cannot be closed until checklist blockers are cleared
                </p>
                <ul className="mt-2 list-disc space-y-1.5 pl-4">
                  {blockers.map((b) => (
                    <li key={`${b.code}-${b.message}`}>
                      <span>{b.message}</span>
                      {b.resolveHint && onResolveBlocker ? (
                        <>
                          {' '}
                          <button
                            type="button"
                            className="font-medium text-[var(--color-neutral-900)] underline-offset-2 hover:underline"
                            onClick={() => onResolveBlocker(b.resolveHint!)}
                          >
                            {b.resolveHint === 'costing'
                              ? 'Open Costing'
                              : b.resolveHint === 'vouchers'
                                ? 'Open Vouchers'
                                : 'Open Shipments'}
                          </button>
                        </>
                      ) : null}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[12px] text-[var(--color-neutral-600)]">
                  Clear these on the job (invoice sale charges, post vouchers,
                  finish open shipments), then close again.
                </p>
              </div>
            ) : (
              <p className="text-[var(--color-success-700)]">
                Close checklist is clear — no blockers.
              </p>
            )}
          </div>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          {action === 'close' && blocked && allowForceClose ? (
            <Button
              type="button"
              variant="danger"
              disabled={isPending || !reasonOk}
              onClick={() => submit({ force: true })}
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Force close
            </Button>
          ) : null}
          <Button
            type="button"
            variant={cfg.variant}
            disabled={isPending || (action === 'close' && blocked) || !reasonOk}
            onClick={() => submit()}
            title={
              blocked
                ? 'Clear checklist blockers before closing'
                : !reasonOk
                  ? 'Reason is required'
                  : undefined
            }
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {cfg.confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
