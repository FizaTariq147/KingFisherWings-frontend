import { Link } from 'react-router-dom';
import { DashSkeleton } from './DashCard';
import { formatMoney } from '../utils/dashboardFormat';
import { cn } from '@/lib/utils';
import { dashType } from '@/lib/dashboardTypography';
import { DashboardKpiMiniBars } from '@/lib/DashboardKpiMiniBars';
import { DASHBOARD_KPI_THEMES } from '@/lib/dashboardKpiThemes';

const KPI_THEMES = {
  jobs: DASHBOARD_KPI_THEMES.orange,
  quotes: DASHBOARD_KPI_THEMES.gold,
  receivables: DASHBOARD_KPI_THEMES.navy,
  delivered: DASHBOARD_KPI_THEMES.green,
} as const;

function TrendPill({
  children,
  tone,
}: {
  children: string;
  tone: 'positive' | 'warning';
}) {
  return (
    <span
      className={cn(
        dashType.kpi.badge,
        tone === 'warning'
          ? 'bg-[color-mix(in_srgb,var(--kpi-orange-value)_18%,transparent)] text-[var(--kpi-orange-unit)]'
          : 'bg-[color-mix(in_srgb,var(--kpi-green-value)_18%,transparent)] text-[var(--kpi-green-unit)]',
      )}
    >
      {children}
    </span>
  );
}

export function DashboardKpiRow({
  activeJobs,
  inTransit,
  atOrigin,
  newJobs,
  openJobs,
  jobBars,
  pendingQuotes,
  agingQuotes,
  oldestQuoteDays,
  quoteBars,
  receivables,
  receivablesCurrency,
  overdue30,
  agingBars,
  payables,
  payablesCurrency,
  payablesOverdue30,
  payableBars,
  loadingJobs,
  loadingQuotes,
  loadingReceivables,
  loadingPayables,
  /** Admin → All Jobs-MIS; staff → /jobs/all (their visible departments). */
  totalJobsTo = '/jobs/all',
  payablesTo = '/gl/ap/aging',
}: {
  /** data.job_count from GET /jobs/dashboard-counts (same as list meta.total). */
  activeJobs: number;
  inTransit: number;
  atOrigin: number;
  newJobs: number;
  /** data.open — open-status bucket only; shown in caption, not the headline. */
  openJobs?: number;
  jobBars: number[];
  pendingQuotes: number;
  agingQuotes: number;
  oldestQuoteDays: number;
  quoteBars: number[];
  receivables: number;
  /** Same currency as AR Aging (e.g. AED) so the KPI matches the report total. */
  receivablesCurrency?: string;
  overdue30: number;
  agingBars: number[];
  /** Vendor payables total from GET /gl/ap/aging. */
  payables: number;
  payablesCurrency?: string;
  payablesOverdue30: number;
  payableBars: number[];
  loadingJobs: boolean;
  loadingQuotes: boolean;
  loadingReceivables: boolean;
  loadingPayables: boolean;
  totalJobsTo?: string;
  payablesTo?: string;
}) {
  const overdueShare =
    receivables > 0 ? Math.round((overdue30 / receivables) * 100) : 0;
  const payableOverdueShare =
    payables > 0 ? Math.round((payablesOverdue30 / payables) * 100) : 0;
  const openLabel =
    typeof openJobs === 'number' && Number.isFinite(openJobs)
      ? `${openJobs} open`
      : `${inTransit} in transit, ${atOrigin} at origin`;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        to={totalJobsTo}
        label="Total jobs"
        value={loadingJobs ? null : String(activeJobs)}
        unit="jobs"
        caption={openLabel}
        badge={newJobs > 0 ? `+${newJobs}` : null}
        bars={jobBars}
        theme={KPI_THEMES.jobs}
        loading={loadingJobs}
      />
      <KpiCard
        to="/quotations/all?status=DRAFT"
        label="Pending quotations"
        value={loadingQuotes ? null : String(pendingQuotes)}
        unit="awaiting"
        caption={
          oldestQuoteDays > 0
            ? `Oldest open ${oldestQuoteDays} day${oldestQuoteDays === 1 ? '' : 's'}`
            : 'No aging quotations'
        }
        badge={agingQuotes > 0 ? `${agingQuotes} aging` : null}
        badgeTone="warning"
        bars={quoteBars}
        theme={KPI_THEMES.quotes}
        loading={loadingQuotes}
      />
      <KpiCard
        to="/gl/ar/aging"
        label="Receivables"
        value={
          loadingReceivables
            ? null
            : formatMoney(receivables, receivablesCurrency)
        }
        unit="outstanding"
        caption={`${formatMoney(overdue30, receivablesCurrency)} overdue past 30 days`}
        badge={overdueShare > 0 ? `-${overdueShare}%` : null}
        bars={agingBars}
        theme={KPI_THEMES.receivables}
        loading={loadingReceivables}
      />
      <KpiCard
        to={payablesTo}
        label="Payable"
        value={
          loadingPayables ? null : formatMoney(payables, payablesCurrency)
        }
        unit="outstanding"
        caption={`${formatMoney(payablesOverdue30, payablesCurrency)} overdue past 30 days`}
        badge={payableOverdueShare > 0 ? `-${payableOverdueShare}%` : null}
        badgeTone="warning"
        bars={payableBars}
        theme={KPI_THEMES.delivered}
        loading={loadingPayables}
      />
    </div>
  );
}

function KpiCard({
  to,
  label,
  value,
  unit,
  caption,
  badge,
  badgeTone = 'positive',
  bars,
  theme,
  muted,
  loading,
}: {
  to: string;
  label: string;
  value: string | null;
  unit: string;
  caption: string;
  badge?: string | null;
  badgeTone?: 'positive' | 'warning';
  bars: number[];
  theme: (typeof KPI_THEMES)[keyof typeof KPI_THEMES];
  muted?: boolean;
  loading?: boolean;
}) {
  return (
    <Link to={to} className="block min-w-0">
      <article className={cn(dashType.kpi.card, theme.card)}>
        <div className="flex items-start justify-between gap-3">
          <p className={cn(dashType.kpi.label, theme.label)}>{label}</p>
          {!loading && badge ? <TrendPill tone={badgeTone}>{badge}</TrendPill> : null}
        </div>
        {value == null ? (
          <DashSkeleton className="mt-3 h-8 w-20" />
        ) : (
          <div className="mt-2 flex items-baseline gap-1.5">
            <p
              className={cn(
                dashType.kpi.value,
                muted ? 'text-[#9AA8B5]' : theme.value,
              )}
            >
              {value}
            </p>
            <p className={cn(dashType.kpi.unit, theme.unit)}>{unit}</p>
          </div>
        )}
        <DashboardKpiMiniBars values={bars} palette={theme.bars} loading={loading} />
        <p className={cn(dashType.kpi.caption, theme.caption)}>
          {loading ? 'Loading…' : caption}
        </p>
      </article>
    </Link>
  );
}
