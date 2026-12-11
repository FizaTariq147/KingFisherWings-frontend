import { Archive, Ban, CheckCircle2, Eye, Pencil, Trash2, XCircle } from 'lucide-react';
import { KebabMenu, MenuItem } from '@/components/ui/KebabMenu';
import { useAuth } from '@/hooks/useAuth';
import type { Job } from '../../types/job.types';
import {
  canCancelJob,
  canDeleteJob,
  canEditJob,
} from '../../utils/canDeleteJob';

interface JobActionMenuProps {
  job: Job;
  disabled?: boolean;
  onView: (j: Job) => void;
  onEdit: (j: Job) => void;
  onCancel: (j: Job) => void;
  /** Ops finished → COMPLETED (change-status). */
  onComplete?: (j: Job) => void;
  /** Finance/ops close → CLOSED (POST /close). */
  onClose: (j: Job) => void;
  onDelete: (j: Job) => void;
}

export function JobActionMenu({
  job,
  disabled,
  onView,
  onEdit,
  onCancel,
  onComplete,
  onClose,
  onDelete,
}: JobActionMenuProps) {
  const { user } = useAuth();
  const editable = canEditJob(job, user);
  const canDelete = canDeleteJob(job, user);
  // Complete → COMPLETED; not available once already completed/closed/cancelled.
  const canComplete =
    onComplete != null &&
    job.actions?.can_change_status !== false &&
    job.status !== 'COMPLETED' &&
    job.status !== 'CLOSED' &&
    job.status !== 'CANCELLED' &&
    job.status !== 'ENQUIRY';
  // Close → CLOSED; allowed from any non-CLOSED/CANCELLED (incl. COMPLETED).
  const canClose =
    job.actions?.can_close === false
      ? false
      : job.status !== 'CLOSED' &&
        job.status !== 'CANCELLED' &&
        job.status !== 'ENQUIRY';
  const canCancel = canCancelJob(job, user);

  return (
    <KebabMenu disabled={disabled} aria-label="Job actions">
      {(close) => (
        <>
          <MenuItem
            label="View"
            icon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => {
              close();
              onView(job);
            }}
          />
          {editable && (
            <MenuItem
              label="Edit"
              icon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => {
                close();
                onEdit(job);
              }}
            />
          )}
          {canComplete && (
            <MenuItem
              label="Complete job"
              icon={<CheckCircle2 className="h-3.5 w-3.5" />}
              onClick={() => {
                close();
                onComplete?.(job);
              }}
            />
          )}
          {canClose && (
            <MenuItem
              label="Close job"
              icon={<Archive className="h-3.5 w-3.5" />}
              onClick={() => {
                close();
                onClose(job);
              }}
            />
          )}
          {canCancel && (
            <MenuItem
              label="Cancel job"
              icon={<XCircle className="h-3.5 w-3.5" />}
              danger
              onClick={() => {
                close();
                onCancel(job);
              }}
            />
          )}
          {canDelete && (
            <MenuItem
              label="Delete"
              icon={<Trash2 className="h-3.5 w-3.5" />}
              danger
              onClick={() => {
                close();
                onDelete(job);
              }}
            />
          )}
          {!editable && !canDelete && !canComplete && !canClose && (
            <p className="px-3 py-2 text-xs text-[var(--color-neutral-400)]">
              <Ban className="inline h-3 w-3 mr-1" />
              No actions available
            </p>
          )}
        </>
      )}
    </KebabMenu>
  );
}
