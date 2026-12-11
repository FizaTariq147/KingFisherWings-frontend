import { useState } from 'react';
import type { Job } from '../types/job.types';

/** complete → COMPLETED via change-status; close → CLOSED via POST /close. */
export type JobConfirmAction = 'cancel' | 'close' | 'complete' | 'delete';

export function useJobConfirmState() {
  const [confirm, setConfirm] = useState<{
    action: JobConfirmAction;
    job: Job;
  } | null>(null);

  const requestConfirm = (action: JobConfirmAction, job: Job) => setConfirm({ action, job });
  const closeConfirm = () => setConfirm(null);

  return { confirm, requestConfirm, closeConfirm };
}
