import type { JobChargeSideView } from '../types/job.types';

export type ChargeSidePayStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';

const MONEY_EPS = 0.009;

/**
 * Resolve sale/cost payment status for costing grid.
 * Prefers API payment_status / paid amounts; falls back to UNPAID.
 */
export function resolveChargeSidePayStatus(
  side: JobChargeSideView | undefined,
  lineAmount?: number | null,
  manualOverride?: ChargeSidePayStatus | null,
): ChargeSidePayStatus {
  if (manualOverride) return manualOverride;

  const raw = String(side?.payment_status ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  if (raw === 'PAID' || raw === 'FULLY_PAID' || raw === 'SETTLED') return 'PAID';
  if (raw === 'PARTIALLY_PAID' || raw === 'PARTIAL' || raw === 'PART_PAID') {
    return 'PARTIALLY_PAID';
  }
  if (raw === 'UNPAID' || raw === 'OPEN' || raw === 'DUE') return 'UNPAID';

  if (side?.marked_paid === true) return 'PAID';

  const total =
    lineAmount != null && Number.isFinite(lineAmount)
      ? Number(lineAmount)
      : side?.amount != null && Number.isFinite(side.amount)
        ? Number(side.amount)
        : side?.local_amount != null && Number.isFinite(side.local_amount)
          ? Number(side.local_amount)
          : undefined;

  const paid =
    side?.paid_amount != null && Number.isFinite(side.paid_amount)
      ? Math.max(0, Number(side.paid_amount))
      : undefined;
  const outstanding =
    side?.outstanding_amount != null && Number.isFinite(side.outstanding_amount)
      ? Math.max(0, Number(side.outstanding_amount))
      : undefined;

  if (paid != null && total != null && total > MONEY_EPS) {
    if (paid <= MONEY_EPS) return 'UNPAID';
    if (paid + MONEY_EPS >= total) return 'PAID';
    return 'PARTIALLY_PAID';
  }

  if (outstanding != null && total != null && total > MONEY_EPS) {
    if (outstanding <= MONEY_EPS) return 'PAID';
    if (outstanding + MONEY_EPS < total) return 'PARTIALLY_PAID';
    return 'UNPAID';
  }

  return 'UNPAID';
}

export function chargeSidePayStatusLabel(status: ChargeSidePayStatus): string {
  if (status === 'PAID') return 'Paid';
  if (status === 'PARTIALLY_PAID') return 'Partially paid';
  return 'Unpaid';
}
