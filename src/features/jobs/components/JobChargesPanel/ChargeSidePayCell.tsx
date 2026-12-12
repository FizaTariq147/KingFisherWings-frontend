import type { ChargeSidePayStatus } from '../../utils/chargeSidePaymentStatus';
import { chargeSidePayStatusLabel } from '../../utils/chargeSidePaymentStatus';

type Props = {
  status: ChargeSidePayStatus;
  tone: 'sale' | 'cost';
  /** Line / side total amount. */
  totalAmount?: number | null;
  /** Amount already paid (from API paid_amount). */
  paidAmount?: number | null;
  disabled?: boolean;
  onMarkPaid: () => void;
  onMarkUnpaid: () => void;
};

const toneBtn = {
  sale: {
    idle: 'border-[#FFB380] bg-white text-[#9A3412] hover:bg-[#FFF7ED]',
    activePaid: 'border-[#E55F00] bg-[#FF751F] text-white',
    activeUnpaid: 'border-[#94A3B8] bg-[#F1F5F9] text-[#334155]',
  },
  cost: {
    idle: 'border-[#7DD3FC] bg-white text-[#075985] hover:bg-[#F0F9FF]',
    activePaid: 'border-[#0284C7] bg-[#38BDF8] text-white',
    activeUnpaid: 'border-[#94A3B8] bg-[#F1F5F9] text-[#334155]',
  },
} as const;

const badgeClass: Record<ChargeSidePayStatus, string> = {
  PAID: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  PARTIALLY_PAID: 'bg-amber-50 text-amber-900 ring-amber-200',
  UNPAID: 'bg-slate-50 text-slate-600 ring-slate-200',
};

function formatMoney(n: number): string {
  return Number.isFinite(n)
    ? n.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      })
    : '—';
}

/**
 * Costing grid Sale/Cost payment cell — auto status badge + amounts + manual Paid / Unpaid.
 */
export function ChargeSidePayCell({
  status,
  tone,
  totalAmount,
  paidAmount,
  disabled,
  onMarkPaid,
  onMarkUnpaid,
}: Props) {
  const colors = toneBtn[tone];
  const total =
    totalAmount != null && Number.isFinite(Number(totalAmount))
      ? Number(totalAmount)
      : null;
  const paid =
    paidAmount != null && Number.isFinite(Number(paidAmount))
      ? Number(paidAmount)
      : status === 'PAID' && total != null
        ? total
        : status === 'UNPAID'
          ? 0
          : null;

  const showAmounts =
    status === 'PARTIALLY_PAID' ||
    status === 'PAID' ||
    (status === 'UNPAID' && total != null && total > 0 && paid != null && paid > 0);

  return (
    <div className="flex min-w-[8.5rem] flex-col items-stretch gap-1 py-0.5">
      <span
        className={`inline-flex justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${badgeClass[status]}`}
      >
        {chargeSidePayStatusLabel(status)}
      </span>
      {showAmounts ? (
        <div className="space-y-0.5 text-[10px] leading-tight tabular-nums text-[#334155]">
          {total != null ? (
            <div className="flex justify-between gap-2">
              <span className="text-[#64748b]">Total</span>
              <span className="font-medium">{formatMoney(total)}</span>
            </div>
          ) : null}
          {paid != null ? (
            <div className="flex justify-between gap-2">
              <span className="text-[#64748b]">Paid</span>
              <span className="font-semibold">{formatMoney(paid)}</span>
            </div>
          ) : null}
          {status === 'PARTIALLY_PAID' &&
          total != null &&
          paid != null &&
          total - paid > 0.009 ? (
            <div className="flex justify-between gap-2">
              <span className="text-[#64748b]">Due</span>
              <span className="font-medium">{formatMoney(total - paid)}</span>
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="flex gap-0.5">
        <button
          type="button"
          disabled={disabled}
          title="Mark unpaid"
          className={`h-6 flex-1 rounded-sm border px-1 text-[10px] font-semibold disabled:opacity-45 ${
            status === 'UNPAID' ? colors.activeUnpaid : colors.idle
          }`}
          onClick={onMarkUnpaid}
        >
          Unpaid
        </button>
        <button
          type="button"
          disabled={disabled}
          title="Mark paid (proof required)"
          className={`h-6 flex-1 rounded-sm border px-1 text-[10px] font-semibold disabled:opacity-45 ${
            status === 'PAID' || status === 'PARTIALLY_PAID'
              ? colors.activePaid
              : colors.idle
          }`}
          onClick={onMarkPaid}
        >
          Paid
        </button>
      </div>
    </div>
  );
}
