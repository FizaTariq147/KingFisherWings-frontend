import type { ReactNode } from 'react';
import { QuotationWizardNav } from '@/features/quotations/components/quotation-wizard';
import { D2D_CREATE_WIZARD_STEPS } from '../../constants/jobWizard.constants';
import { JobWizardStepper } from '../job-wizard';

/** Shared Create-Job-looking shell for Door-to-Door field wizards. */
export function D2dWizardShell({
  step,
  totalSteps = D2D_CREATE_WIZARD_STEPS.length,
  onPrevious,
  onNext,
  onCancel,
  isSubmitting,
  nextLabel,
  disableNext,
  children,
}: {
  step: number;
  totalSteps?: number;
  onPrevious: () => void;
  onNext: () => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  nextLabel?: string;
  disableNext?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <JobWizardStepper currentStep={step} steps={D2D_CREATE_WIZARD_STEPS} />
      <div className="rounded-xl bg-white p-5 sm:p-6 space-y-5">{children}</div>
      <QuotationWizardNav
        currentStep={step}
        totalSteps={totalSteps}
        onPrevious={onPrevious}
        onCancel={onCancel}
        onNext={onNext}
        isSubmitting={isSubmitting}
        nextLabel={nextLabel}
        disableNext={disableNext}
      />
    </div>
  );
}

export const d2dWizardLabel =
  'text-xs font-medium text-[var(--color-neutral-500)]';

export const d2dWizardSelect =
  'h-9 w-full rounded-md border border-[var(--color-neutral-200)] bg-white px-3 text-sm focus:outline-none focus:border-[var(--color-primary-500)]';

export const d2dWizardInput =
  'h-9 w-full rounded-md border border-[var(--color-neutral-200)] bg-white px-3 text-sm focus:outline-none focus:border-[var(--color-primary-500)]';

export const d2dWizardTextarea =
  'w-full min-h-[72px] rounded-md border border-[var(--color-neutral-200)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-primary-500)]';
