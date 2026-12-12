import { useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useInvoices, useOverdueInvoices } from '@/features/invoices/hooks/useInvoices';
import { useApAging, useArAging } from '@/features/arApAging/hooks/useArApAging';
import { useCrmFollowUps, usePatchCrmFollowUp } from '@/features/crm/hooks/useCrmFollowUps';
import { useNotifications } from '@/features/notifications/hooks/useNotifications';
import { computeAgingTotals, resolveAgingBucketValues } from '@/features/arApAging/utils/normalizeArApAging';
import { resolveAccountsArApVisibility } from '@/features/chartOfAccounts/utils/accountsArApVisibility';
import { isOpsUnrestrictedUser } from '@/features/jobs/utils/isOpsUnrestrictedUser';
import { DashboardHeader, DashboardAlertPills } from '../components/DashboardHeader';
import { DashboardKpiRow } from '../components/DashboardKpiRow';
import { ActiveShipmentsPanel } from '../components/ActiveShipmentsPanel';
import { PendingQuotationsPanel, TodaysTasksPanel } from '../components/PendingQuotationsPanel';
import { RecentInvoicesPanel, ReceivablesAgingPanel } from '../components/RecentInvoicesPanel';
import { RevenueVsTargetPanel, TradeLanePanel } from '../components/RevenuePanels';
import { FavouritesPanel } from '../components/FavouritesPanel';
import { LiveActivityPanel, ReportsHubPanel, TeamWorkloadPanel } from '../components/LowerPanels';
import { useDashboardPeriod } from '../hooks/useDashboardPeriod';
import { useCrmReportQuery } from '../hooks/useCrmReportQuery';
import { useDashboardActiveJobs } from '../hooks/useDashboardActiveJobs';
import {
  useDashboardJobCounts,
  useDashboardPendingQuoteStats,
} from '../hooks/useDashboardJobCounts';
import { isoDate } from '../utils/dashboardFormat';
import { jobCountsFromJobs } from '../utils/jobCountsFromJobs';

export function DashboardPage() {
  const { user } = useAuth();
  const { period, setPeriod, range } = useDashboardPeriod();
  const today = isoDate(new Date());
  const isAdminOps = isOpsUnrestrictedUser(user);
  // Staff: department-scoped list matching Total jobs count. Admin: All Jobs-MIS.
  const totalJobsTo = isAdminOps ? '/management/all-jobs-mis' : '/jobs/all';

  const revenueRange = useMemo(() => {
    const end = new Date();
    const start = new Date(end.getFullYear(), end.getMonth() - 5, 1);
    return { from: isoDate(start), to: isoDate(end) };
  }, []);

  const tradeLaneRange = useMemo(() => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - 89);
    return { from: isoDate(start), to: isoDate(end) };
  }, []);

  // Open-bucket rows for Active shipments (any creator in staff dept grants).
  // BE must scope GET /jobs by visible_job_types only — FE never filters by creator.
  const activeJobsQuery = useDashboardActiveJobs({ rowLimit: 500 });
  const shipmentJobs = activeJobsQuery.data?.jobs ?? [];

  // job_count === GET /jobs meta.total for this user (includes delivered/completed).
  const jobCounts = useDashboardJobCounts(period);
  // Prefer COMPLETED/CLOSED derived from the same rows as Active shipments when loaded,
  // so the Completed pill never shows a BE bucket that mixes CLOSED in.
  const derivedStatusCounts = useMemo(
    () => jobCountsFromJobs(shipmentJobs),
    [shipmentJobs],
  );
  const jobCountsData = useMemo(() => {
    const base = jobCounts.data;
    if (!base) return base;
    if (!shipmentJobs.length) return base;
    return {
      ...base,
      completed: derivedStatusCounts.completed,
      closed: derivedStatusCounts.closed,
      cancelled: derivedStatusCounts.cancelled,
    };
  }, [jobCounts.data, shipmentJobs.length, derivedStatusCounts]);
  const jobCountsLoading = jobCounts.isLoading || activeJobsQuery.isLoading;
  const quoteStats = useDashboardPendingQuoteStats(period);
  const invoicesQuery = useInvoices({ page: 1, limit: 8 });
  const overdueQuery = useOverdueInvoices();
  const { canSeeAr, canSeeAp } = useMemo(
    () => resolveAccountsArApVisibility(user),
    [user],
  );
  // GET /gl/ar/aging · GET /gl/ap/aging — only when /auth/me grants that side.
  const agingQuery = useArAging({ as_of: range.to }, canSeeAr);
  const apAgingQuery = useApAging({ as_of: range.to }, canSeeAp);
  const monthlySales = useCrmReportQuery('monthly_sales', revenueRange);
  const topCustomers = useCrmReportQuery('top_customers', revenueRange);
  const customerRevenue = useCrmReportQuery('customer_revenue', revenueRange);
  const tradeLane = useCrmReportQuery('trade_lane', tradeLaneRange);

  const topCustomerRows = useMemo(() => {
    const primary = topCustomers.data?.rows ?? [];
    const secondary = customerRevenue.data?.rows ?? [];
    if (primary.length) return primary;
    if (secondary.length) return secondary;

    // Live fallback: roll up recent invoices by party (avoids hardcoded Customer 1/2/3).
    const invoices = invoicesQuery.data?.invoices ?? [];
    const byParty = new Map<
      string,
      { customer_name: string; party_id: string; revenue: number; jobs: number }
    >();
    for (const inv of invoices) {
      const partyId = String(inv.party_id || '').trim();
      const name = String(inv.party_name || '').trim();
      if (!partyId && !name) continue;
      const key = partyId || name;
      const prev = byParty.get(key);
      const amount = Number(inv.total_amount ?? 0) || 0;
      if (prev) {
        prev.revenue += amount;
        prev.jobs += 1;
        if (!prev.customer_name && name) prev.customer_name = name;
      } else {
        byParty.set(key, {
          party_id: partyId,
          customer_name: name || partyId,
          revenue: amount,
          jobs: 1,
        });
      }
    }
    return [...byParty.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
      .map((row) => ({
        customer_name: row.customer_name,
        party_id: row.party_id,
        customer_id: row.party_id,
        revenue: row.revenue,
        amount: row.revenue,
        jobs: row.jobs,
      }));
  }, [
    topCustomers.data?.rows,
    customerRevenue.data?.rows,
    invoicesQuery.data?.invoices,
  ]);
  const followUps = useCrmFollowUps({ page: 1, limit: 10, from: today, to: today });
  const patchFollowUp = usePatchCrmFollowUp();
  const notifications = useNotifications({ page: 1, limit: 8 });

  const agingTotals = useMemo(
    () => computeAgingTotals(agingQuery.data),
    [agingQuery.data],
  );
  const apAgingTotals = useMemo(
    () => computeAgingTotals(apAgingQuery.data),
    [apAgingQuery.data],
  );

  const receivables = agingTotals.total || 0;
  const agingBars = resolveAgingBucketValues(agingTotals);
  const payables = apAgingTotals.total || 0;
  const payableBars = resolveAgingBucketValues(apAgingTotals);

  const jobBars = jobCountsData?.bars ?? [];
  const quoteBars = quoteStats.data?.bars ?? [];

  // Headline total jobs — bind to job_count, never open / created_in_period.
  const totalJobsCount = jobCountsData?.jobCount ?? 0;
  // Active shipments must show the same set as job_count (all statuses).
  const openJobsCount = Math.max(
    totalJobsCount,
    activeJobsQuery.data?.expectedTotal ?? 0,
    shipmentJobs.length,
  );

  const agingQuoteStats = useMemo(() => {
    const quotations = quoteStats.data?.quotations ?? [];
    const ages = quotations.map((item) => {
      const ts = Date.parse(item.created_at || item.quotation_date || '');
      if (Number.isNaN(ts)) return 0;
      return Math.max(0, Math.round((Date.now() - ts) / 86_400_000));
    });
    return {
      count: ages.filter((days) => days >= 5).length,
      oldestDays: ages.length ? Math.max(...ages) : 0,
    };
  }, [quoteStats.data]);

  const agingReport = agingQuery.data
    ? { ...agingQuery.data, totals: agingTotals }
    : undefined;

  const tasks = (followUps.data?.items ?? []).map((item) => ({
    id: item.id,
    subject: item.subject,
    due_date: item.due_date,
    notes: item.notes,
    done: item.status === 'COMPLETED',
  }));

  return (
    <div className="pb-10">
      <div className="space-y-5">
        <DashboardHeader
          userName={user?.name}
          pendingQuotes={quoteStats.data?.totalPending ?? 0}
          customsHolds={jobCountsData?.customsHold ?? 0}
          period={period}
          onPeriodChange={setPeriod}
        />

        <DashboardAlertPills
          counts={jobCountsData}
          invoicesOverdue={overdueQuery.data?.length ?? 0}
          loading={jobCountsLoading}
          allJobsBase={totalJobsTo}
        />

        <DashboardKpiRow
          activeJobs={totalJobsCount}
          inTransit={jobCountsData?.inTransit ?? 0}
          atOrigin={jobCountsData?.atOrigin ?? 0}
          newJobs={jobCountsData?.newJobs ?? 0}
          openJobs={openJobsCount}
          jobBars={jobBars}
          pendingQuotes={quoteStats.data?.totalPending ?? 0}
          agingQuotes={agingQuoteStats.count}
          oldestQuoteDays={agingQuoteStats.oldestDays}
          quoteBars={quoteBars}
          receivables={receivables}
          receivablesCurrency={agingTotals.currency_code}
          overdue30={
            (agingTotals.days_31_60 || 0) +
            (agingTotals.days_61_90 || 0) +
            (agingTotals.days_over_90 || 0)
          }
          agingBars={agingBars}
          payables={payables}
          payablesCurrency={apAgingTotals.currency_code}
          payablesOverdue30={
            (apAgingTotals.days_31_60 || 0) +
            (apAgingTotals.days_61_90 || 0) +
            (apAgingTotals.days_over_90 || 0)
          }
          payableBars={payableBars}
          loadingJobs={jobCountsLoading}
          loadingQuotes={quoteStats.isLoading}
          loadingReceivables={agingQuery.isLoading}
          loadingPayables={apAgingQuery.isLoading}
          totalJobsTo={totalJobsTo}
          payablesTo="/gl/ap/aging"
        />

        <ActiveShipmentsPanel
          jobs={shipmentJobs}
          isLoading={activeJobsQuery.isLoading}
          isError={activeJobsQuery.isError}
          isFetching={activeJobsQuery.isFetching}
          lastUpdated={activeJobsQuery.dataUpdatedAt}
          onRefresh={() => {
            void activeJobsQuery.refetch();
            void jobCounts.refetch();
          }}
          userId={user?.id}
          defaultView="all"
          activeTotal={openJobsCount}
          viewAllTo={totalJobsTo}
        />

        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
          <PendingQuotationsPanel
            quotations={quoteStats.data?.quotations ?? []}
            pipelineValue={quoteStats.data?.pipelineValue ?? 0}
            isLoading={quoteStats.isLoading}
            isError={quoteStats.isError}
          />
          <TodaysTasksPanel
            items={tasks}
            isLoading={followUps.isLoading}
            isError={followUps.isError}
            pendingToggleId={patchFollowUp.isPending ? patchFollowUp.variables?.id : undefined}
            onToggle={(id: string, done: boolean) => {
              void patchFollowUp.mutateAsync({
                id,
                dto: { status: done ? 'COMPLETED' : 'PENDING' },
              });
            }}
          />
          <RecentInvoicesPanel
            invoices={invoicesQuery.data?.invoices ?? []}
            isLoading={invoicesQuery.isLoading}
            isError={invoicesQuery.isError}
          />
          <ReceivablesAgingPanel
            report={agingReport}
            isLoading={agingQuery.isLoading}
            isError={agingQuery.isError}
            isFetching={agingQuery.isFetching}
            onRefresh={() => void agingQuery.refetch()}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <RevenueVsTargetPanel
            monthlyRows={monthlySales.data?.rows ?? []}
            customerRows={topCustomerRows}
            isLoading={
              monthlySales.isLoading ||
              (topCustomers.isLoading && customerRevenue.isLoading)
            }
            isError={
              monthlySales.isError && topCustomers.isError && customerRevenue.isError
            }
          />
          <TradeLanePanel
            rows={tradeLane.data?.rows ?? []}
            isLoading={tradeLane.isLoading}
            isError={tradeLane.isError}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <TeamWorkloadPanel period={period} />
          <LiveActivityPanel
            items={notifications.data?.items ?? []}
            isLoading={notifications.isLoading}
            isError={notifications.isError}
          />
        </div>

        <FavouritesPanel />
        <ReportsHubPanel />
      </div>
    </div>
  );
}
