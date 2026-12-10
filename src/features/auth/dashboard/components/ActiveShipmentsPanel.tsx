import { useEffect, useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Check,
  ChevronRight,
  DoorOpen,
  FileClock,
  Filter,
  Gavel,
  Landmark,
  Layers,
  Percent,
  Plane,
  RefreshCw,
  Settings2,
  Ship,
  ShieldAlert,
  User,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { DashCard, DashEmpty, DashSkeleton } from './DashCard';
import { jobKeys } from '@/features/jobs/hooks/useJobs';
import { jobService } from '@/features/jobs/services/job.service';
import type { Job } from '@/features/jobs/types/job.types';
import { isAirwayBillJobType } from '@/features/jobs/utils/jobDetailTabs';
import { effectiveJobListType } from '@/features/jobs/utils/effectiveJobListType';
import { jobDetailPath, jobDisplayNumber } from '@/features/jobs/utils/jobRoute';
import { listJobContainerDisplays } from '@/features/jobs/utils/normalizeJobContainers';
import { invoiceService } from '@/features/invoices/services/invoice.service';
import { purchaseInvoiceService } from '@/features/purchaseInvoices/services/purchaseInvoice.service';
import {
  pickOrgByType,
  resolveOrgPartyDisplay,
} from '@/features/shared/organizations/pickOrgByType';
import { isUuid } from '@/lib/isUuid';
import { useAuthStore } from '@/store/authStore';
import {
  deptBadgeClass,
  deptForStatus,
  durationInDept,
  formatShortDate,
  isCustomsHold,
  isDocsPending,
  jobClient,
  jobInitials,
  formatInvoiceStatusLabel,
  invoiceStatusToneClass,
  jobBlMbl,
  jobInvoiceFlags,
  jobMawbHawb,
  jobMetaHints,
  jobMode,
  jobModeDetail,
  jobPortCode,
  pickPrimaryInvoiceStatus,
  relativeTime,
  routeProgressInfo,
  shipmentStatusChip,
  shipmentStatusClass,
  shipmentStatusLabel,
  type ShipmentStatusChip,
} from '../utils/dashboardFormat';
import { cn } from '@/lib/utils';

type JobInvoicePresence = {
  sale: boolean;
  purchase: boolean;
  saleStatus?: string;
  purchaseStatus?: string;
};

type ViewKey =
  | 'all'
  | 'mine'
  | 'customs'
  | 'docs'
  | 'air'
  | 'sea'
  | 'consol'
  | 'door_to_door';

/** "All jobs" = every open job in staff's granted departments (any creator). "My jobs" = own only. */
const SAVED_VIEWS: { id: ViewKey; label: string; icon: LucideIcon }[] = [
  { id: 'all', label: 'All jobs', icon: Briefcase },
  { id: 'mine', label: 'My jobs', icon: User },
  { id: 'customs', label: 'Customs holds', icon: ShieldAlert },
  { id: 'docs', label: 'Docs missing', icon: FileClock },
  { id: 'air', label: 'Air freight', icon: Plane },
  { id: 'sea', label: 'Sea freight', icon: Ship },
  { id: 'consol', label: 'Consolidation', icon: Layers },
  { id: 'door_to_door', label: 'Door to door', icon: DoorOpen },
];

const STATUS_CHIPS: { id: ShipmentStatusChip; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'in_transit', label: 'In transit' },
  { id: 'customs', label: 'Customs' },
  { id: 'docs_due', label: 'Docs due' },
  { id: 'booked', label: 'Booked' },
  { id: 'delivered', label: 'Delivered' },
];

const AVATAR_COLORS = ['#E8EEF4', '#FCE8EA', '#EDE8F4', '#E8F4F8', '#FDECDC', '#E7F6EC'];

function isOwnJob(job: Job, userId?: string): boolean {
  if (!userId) return false;
  return (
    job.ops_user_id === userId ||
    job.salesperson_id === userId ||
    job.created_by === userId
  );
}

/** Master consol jobs (not house children) — consol type, LCL masters, consol #, houses, or air Consol AWB. */
function isConsolidationMaster(job: Job): boolean {
  if (job.parent_job_id) return false;
  const jt = String(job.job_type || '').toUpperCase();
  if (jt === 'SEA_CONSOLIDATION' || jt === 'CONSOLIDATION') return true;
  if (jt === 'SEA_LCL_EXPORT' || jt === 'SEA_LCL_IMPORT') return true;
  if (job.sea_lcl_details?.consolidation_number?.trim()) return true;
  if ((job.house_jobs?.length ?? 0) > 0) return true;
  if (String(job.air_details?.awb_type || '').toLowerCase() === 'consol') return true;
  return false;
}

/** Door-to-door bookings (FE type, tag, or service_scope) — incl. mapped AIR/SEA rows. */
function isDoorToDoorJob(job: Job): boolean {
  const resolved = effectiveJobListType(job);
  return resolved === 'DOOR_TO_DOOR_AIR' || resolved === 'DOOR_TO_DOOR_SEA';
}

function matchesView(job: Job, view: ViewKey, userId?: string): boolean {
  switch (view) {
    case 'mine':
      // Staff/admin: only jobs they created or are assigned to.
      return isOwnJob(job, userId);
    case 'customs':
      return isCustomsHold(job);
    case 'docs':
      return isDocsPending(job);
    case 'air':
      return jobMode(job.job_type) === 'Air';
    case 'sea':
      return jobMode(job.job_type) === 'Sea';
    case 'consol':
      return isConsolidationMaster(job);
    case 'door_to_door':
      return isDoorToDoorJob(job);
    default:
      // All jobs: every in-scope department job (any creator).
      return true;
  }
}

function matchesChip(job: Job, chip: ShipmentStatusChip): boolean {
  if (chip === 'all') return true;
  return shipmentStatusChip(job) === chip;
}

function DeptIcon({ dept }: { dept: string }) {
  if (dept === 'Customs') return <Gavel className="h-3 w-3" aria-hidden />;
  if (dept === 'Documentation') return <FileClock className="h-3 w-3" aria-hidden />;
  if (dept === 'Sales') return <Percent className="h-3 w-3" aria-hidden />;
  if (dept === 'Accounts') return <Landmark className="h-3 w-3" aria-hidden />;
  return <Settings2 className="h-3 w-3" aria-hidden />;
}

export function ActiveShipmentsPanel({
  jobs,
  isLoading,
  isError,
  onRefresh,
  userId,
  lastUpdated,
  isFetching,
  /** Shared open-ops total (KPI / header) — keeps All jobs badge aligned across roles. */
  activeTotal: _activeTotal,
  /** Tenant dashboard always defaults to All jobs (any creator). */
  defaultView = 'all',
  /** Staff → /jobs/all; admin → All Jobs-MIS. */
  viewAllTo = '/jobs/all',
}: {
  jobs: Job[];
  isLoading: boolean;
  isError: boolean;
  onRefresh: () => void;
  userId?: string;
  lastUpdated?: number;
  isFetching?: boolean;
  /** @deprecated Badge uses loaded row count so grid and All jobs stay aligned. */
  activeTotal?: number;
  defaultView?: ViewKey;
  viewAllTo?: string;
}) {
  void _activeTotal;
  const navigate = useNavigate();
  const [view, setView] = useState<ViewKey>(defaultView);
  const [chip, setChip] = useState<ShipmentStatusChip>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  // Keep staff on All jobs when the dashboard mounts with that default (not My jobs).
  useEffect(() => {
    setView(defaultView);
  }, [defaultView]);

  useEffect(() => {
    setPage(1);
  }, [view, chip, query, defaultView]);

  // Same set as Total jobs / job_count — include completed & cancelled (do not drop).
  const catalog = jobs;

  const viewCounts = useMemo(
    () => ({
      // Badge = rows in the grid (full grant set for All jobs).
      all: catalog.length,
      mine: catalog.filter((job) => matchesView(job, 'mine', userId)).length,
      customs: catalog.filter((job) => matchesView(job, 'customs')).length,
      docs: catalog.filter((job) => matchesView(job, 'docs')).length,
      air: catalog.filter((job) => matchesView(job, 'air')).length,
      sea: catalog.filter((job) => matchesView(job, 'sea')).length,
      consol: catalog.filter((job) => matchesView(job, 'consol')).length,
      door_to_door: catalog.filter((job) => matchesView(job, 'door_to_door')).length,
    }),
    [catalog, userId],
  );

  const chipCounts = useMemo(() => {
    const counts: Record<ShipmentStatusChip, number> = {
      all: catalog.length,
      in_transit: 0,
      customs: 0,
      docs_due: 0,
      booked: 0,
      delivered: 0,
    };
    for (const job of catalog) {
      const key = shipmentStatusChip(job);
      if (key !== 'all') counts[key] += 1;
    }
    return counts;
  }, [catalog]);

  const accessToken = useAuthStore((s) => s.accessToken);

  /**
   * Client under job number = organizations CLIENT (same as job detail), not shipper.
   * Hydrate when list payload omitted client_name.
   */
  const jobsNeedingClient = useMemo(
    () =>
      catalog
        .filter((job) => isUuid(job.id) && !job.client_name?.trim())
        .slice(0, 40),
    [catalog],
  );
  const clientOrgQueries = useQueries({
    queries: jobsNeedingClient.map((job) => ({
      queryKey: [...jobKeys.organizations(job.id), 'dashboard-client'] as const,
      queryFn: () => jobService.listOrganizations(job.id),
      enabled: Boolean(accessToken) && isUuid(job.id),
      staleTime: 60_000,
    })),
  });
  const clientNameByJobId = useMemo(() => {
    const map = new Map<string, string>();
    jobsNeedingClient.forEach((job, i) => {
      const rows = clientOrgQueries[i]?.data;
      if (!rows) return;
      const label = resolveOrgPartyDisplay(pickOrgByType(rows, 'CLIENT')).label;
      if (label && label !== '—') map.set(job.id, label);
    });
    return map;
  }, [jobsNeedingClient, clientOrgQueries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((job) => {
      if (!matchesView(job, view, userId)) return false;
      if (!matchesChip(job, chip)) return false;
      if (!q) return true;
      const awb = jobMawbHawb(job);
      const blm = jobBlMbl(job);
      const containerNos = [
        job.primary_container_number,
        ...(job.containers ?? []).map((c) => c.container_number),
      ]
        .map((v) => v?.trim())
        .filter(Boolean);
      const hay = [
        jobDisplayNumber(job),
        jobClient(job, clientNameByJobId.get(job.id)),
        jobPortCode(job.origin_port_code),
        jobPortCode(job.dest_port_code),
        job.status,
        awb.mawb,
        awb.hawb,
        blm.bl,
        blm.mbl,
        ...containerNos,
        job.primary_container_status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [catalog, view, chip, query, userId, clientNameByJobId]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);
  // Paginate filtered rows — 10 jobs per page.
  const visibleRows = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  );

  /**
   * Exact Shipper = organizations SHIPPER (same as job detail).
   * job.shipper_name is often the commercial client — do not trust it alone.
   */
  const visibleOrgJobs = useMemo(
    () => visibleRows.filter((job) => isUuid(job.id)),
    [visibleRows],
  );
  const visibleOrgQueries = useQueries({
    queries: visibleOrgJobs.map((job) => ({
      queryKey: [...jobKeys.organizations(job.id), 'dashboard-shipper'] as const,
      queryFn: () => jobService.listOrganizations(job.id),
      enabled: Boolean(accessToken) && isUuid(job.id),
      staleTime: 60_000,
    })),
  });
  const shipperNameByJobId = useMemo(() => {
    const map = new Map<string, string>();
    visibleOrgJobs.forEach((job, i) => {
      const rows = visibleOrgQueries[i]?.data;
      if (!rows) return;
      const label = resolveOrgPartyDisplay(
        pickOrgByType(rows, 'SHIPPER'),
        job.shipper_name,
        job.shipper_id,
      ).label;
      if (label && label !== '—') map.set(job.id, label);
    });
    return map;
  }, [visibleOrgJobs, visibleOrgQueries]);

  /**
   * Hydrate doc numbers from GET /jobs/:id/detail (+ bills of lading for sea).
   * List payloads often alias bl_number = MBL; detail/BoL has real HBL vs MBL.
   */
  const jobsNeedingDocDetail = useMemo(
    () =>
      visibleRows
        .filter((job) => {
          if (!isUuid(job.id)) return false;
          if (isAirwayBillJobType(job.job_type)) {
            const awb = jobMawbHawb(job);
            return !awb.mawb && !awb.hawb;
          }
          // Sea / other: always load job detail for BL + MBL columns.
          return true;
        })
        .slice(0, 25),
    [visibleRows],
  );
  const docDetailQueries = useQueries({
    queries: jobsNeedingDocDetail.map((job) => ({
      queryKey: [...jobKeys.detail(job.id), 'dashboard-bl-mbl'] as const,
      queryFn: async (): Promise<Job> => {
        const detail = await jobService.getDetail(job.id);
        if (isAirwayBillJobType(job.job_type)) return detail;
        try {
          const rawBol = await jobService.listBillsOfLading(job.id);
          const bills = rawBol
            .map((row) => {
              if (!row || typeof row !== 'object') return null;
              const r = row as Record<string, unknown>;
              const id = String(r.id ?? '').trim();
              if (!id) return null;
              return {
                id,
                bl_type: String(r.bl_type ?? r.blType ?? '').trim() || 'BL',
                bl_number:
                  String(r.bl_number ?? r.blNumber ?? '').trim() || undefined,
                is_original: Boolean(r.is_original ?? r.isOriginal),
                is_surrendered: Boolean(r.is_surrendered ?? r.isSurrendered),
                is_draft: Boolean(r.is_draft ?? r.isDraft),
                is_express_release: Boolean(
                  r.is_express_release ?? r.isExpressRelease,
                ),
              };
            })
            .filter((b): b is NonNullable<typeof b> => Boolean(b));
          if (bills.length) {
            return {
              ...detail,
              bills_of_lading: bills,
            };
          }
        } catch {
          /* keep detail without BoL */
        }
        return detail;
      },
      enabled: Boolean(accessToken) && isUuid(job.id),
      staleTime: 60_000,
    })),
  });
  const docDetailById = useMemo(() => {
    const map = new Map<string, Job>();
    jobsNeedingDocDetail.forEach((job, i) => {
      const detail = docDetailQueries[i]?.data;
      if (detail) map.set(job.id, detail);
    });
    return map;
  }, [jobsNeedingDocDetail, docDetailQueries]);
  const docDetailLoadingIds = useMemo(() => {
    const set = new Set<string>();
    jobsNeedingDocDetail.forEach((job, i) => {
      if (docDetailQueries[i]?.isLoading || docDetailQueries[i]?.isFetching) {
        set.add(job.id);
      }
    });
    return set;
  }, [jobsNeedingDocDetail, docDetailQueries]);

  /**
   * Hydrate containers for visible rows so multi-container jobs show every number.
   * Skip when the list payload already looks complete (matches container_count, or
   * has 2+ numbers when count is unknown).
   */
  const jobsNeedingContainers = useMemo(
    () =>
      visibleRows
        .filter((job) => {
          if (!isUuid(job.id)) return false;
          const numbered =
            job.containers?.filter((c) => Boolean(c.container_number?.trim())) ?? [];
          const count = Number(job.container_count);
          if (Number.isFinite(count) && count > 0) {
            return numbered.length < count;
          }
          // No count: list often only has primary — fetch unless we already have 2+.
          return numbered.length <= 1;
        })
        .slice(0, 40),
    [visibleRows],
  );
  const containerQueries = useQueries({
    queries: jobsNeedingContainers.map((job) => ({
      queryKey: [...jobKeys.containers(job.id), 'dashboard-container'] as const,
      queryFn: () => jobService.listContainers(job.id),
      enabled: Boolean(accessToken) && isUuid(job.id),
      staleTime: 60_000,
    })),
  });
  const containersByJobId = useMemo(() => {
    const map = new Map<string, NonNullable<Job['containers']>>();
    jobsNeedingContainers.forEach((job, i) => {
      const rows = containerQueries[i]?.data;
      if (rows?.length) map.set(job.id, rows);
    });
    return map;
  }, [jobsNeedingContainers, containerQueries]);
  const containerLoadingIds = useMemo(() => {
    const set = new Set<string>();
    jobsNeedingContainers.forEach((job, i) => {
      if (containerQueries[i]?.isLoading || containerQueries[i]?.isFetching) {
        set.add(job.id);
      }
    });
    return set;
  }, [jobsNeedingContainers, containerQueries]);

  /**
   * Invoice ticks + status: prefer job.has_* / *_invoice_status from BE.
   * Else hydrate visible rows via GET /invoices?job_id= + purchase-invoices?job_id=.
   */
  const jobsNeedingInvoiceFlags = useMemo(
    () =>
      visibleRows
        .filter((job) => {
          if (!isUuid(job.id)) return false;
          const flags = jobInvoiceFlags(job);
          // Need hydrate when presence or status is missing.
          return !flags.known || !flags.statusKnown;
        })
        .slice(0, 25),
    [visibleRows],
  );
  const invoiceFlagQueries = useQueries({
    queries: jobsNeedingInvoiceFlags.map((job) => ({
      queryKey: [...jobKeys.detail(job.id), 'dashboard-invoice-flags'] as const,
      queryFn: async (): Promise<JobInvoicePresence> => {
        const [saleRes, purchaseRes] = await Promise.allSettled([
          invoiceService.list({ job_id: job.id, page: 1, limit: 10 }),
          purchaseInvoiceService.list({ job_id: job.id, page: 1, limit: 10 }),
        ]);
        const saleList =
          saleRes.status === 'fulfilled' ? saleRes.value.invoices ?? [] : [];
        const purchaseList =
          purchaseRes.status === 'fulfilled'
            ? purchaseRes.value.purchaseInvoices ?? []
            : [];
        const saleInvoices = saleList.filter((inv) => {
          const t = String(inv.invoice_type ?? '').toUpperCase();
          return (
            !t ||
            t.includes('CUSTOMER') ||
            t.includes('SALE') ||
            (t === 'INVOICE' && !t.includes('PURCHASE'))
          );
        });
        const purchaseFromSaleApi = saleList.filter((inv) =>
          String(inv.invoice_type ?? '')
            .toUpperCase()
            .includes('PURCHASE'),
        );
        const purchaseInvoices = [...purchaseList, ...purchaseFromSaleApi];
        return {
          sale: saleInvoices.length > 0,
          purchase: purchaseInvoices.length > 0,
          saleStatus: pickPrimaryInvoiceStatus(
            saleInvoices.map((inv) => inv.status),
          ),
          purchaseStatus: pickPrimaryInvoiceStatus(
            purchaseInvoices.map((inv) => inv.status),
          ),
        };
      },
      enabled: Boolean(accessToken) && isUuid(job.id),
      staleTime: 60_000,
    })),
  });
  const invoiceFlagsByJobId = useMemo(() => {
    const map = new Map<string, JobInvoicePresence>();
    jobsNeedingInvoiceFlags.forEach((job, i) => {
      const data = invoiceFlagQueries[i]?.data;
      if (data) map.set(job.id, data);
    });
    return map;
  }, [jobsNeedingInvoiceFlags, invoiceFlagQueries]);
  const invoiceFlagsLoadingIds = useMemo(() => {
    const set = new Set<string>();
    jobsNeedingInvoiceFlags.forEach((job, i) => {
      if (invoiceFlagQueries[i]?.isLoading || invoiceFlagQueries[i]?.isFetching) {
        set.add(job.id);
      }
    });
    return set;
  }, [jobsNeedingInvoiceFlags, invoiceFlagQueries]);

  const loadingRowCount = Math.min(8, Math.max(1, catalog.length || 3));

  const inTransitCount = chipCounts.in_transit + chipCounts.customs;
  const docsNeedCount = viewCounts.docs;

  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <DashCard padding={false} className="h-auto w-full self-start overflow-hidden">
      <div className="border-b border-[var(--color-neutral-100)] px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[var(--color-neutral-900)]">Active shipments</h3>
            <p className="mt-0.5 text-[11px] text-[var(--color-neutral-500)]">
              {inTransitCount} in transit · {docsNeedCount} need documents
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--color-neutral-400)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-success-500)]" />
              {lastUpdated ? `Updated ${relativeTime(new Date(lastUpdated).toISOString())}` : 'Live'}
            </span>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-neutral-200)] text-[var(--color-neutral-500)] hover:bg-[var(--color-neutral-50)]"
              aria-label="Refresh shipments"
            >
              <RefreshCw size={14} className={cn(isFetching && 'animate-spin')} />
            </button>
            <button
              type="button"
              onClick={() => navigate(viewAllTo)}
              className="rounded-lg bg-[var(--dash-tone-orange-bg)] px-3 py-1.5 text-[11px] font-semibold text-[var(--dash-tone-orange-text)] hover:opacity-90"
            >
              View all
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-neutral-400)]">
            Saved views
          </span>
          {SAVED_VIEWS.map((item) => {
            const Icon = item.icon;
            const count = viewCounts[item.id];
            const activeView = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium',
                  activeView
                    ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                    : 'border border-[var(--color-neutral-200)] bg-[var(--color-surface)] text-[var(--color-neutral-600)] hover:bg-[var(--color-neutral-50)]',
                )}
              >
                <Icon size={12} strokeWidth={2.25} className="shrink-0" aria-hidden />
                {item.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0 text-[10px] tabular-nums',
                    activeView
                      ? 'bg-[var(--btn-primary-text)]/10 text-[var(--btn-primary-text)]'
                      : 'bg-[var(--color-neutral-100)] text-[var(--color-neutral-500)]',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Filter
              size={13}
              strokeWidth={2.25}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-neutral-400)]"
              aria-hidden
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by job, customer, port"
              aria-label="Filter by job, customer, port"
              className="h-9 w-full rounded-full border border-[var(--color-neutral-200)] bg-[var(--color-neutral-100)] py-0 pl-8 pr-3 text-xs text-[var(--color-neutral-800)] outline-none placeholder:text-[var(--color-neutral-400)] focus:border-[var(--color-primary-500)]"
            />
          </div>
          {STATUS_CHIPS.map((item) => {
            const count = chipCounts[item.id];
            const activeChip = chip === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setChip(item.id)}
                className={cn(
                  'rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums',
                  activeChip
                    ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                    : 'text-[var(--color-neutral-500)] hover:bg-[var(--color-neutral-50)]',
                )}
              >
                {item.label} ({count})
              </button>
            );
          })}
          <span className="ml-auto text-[11px] text-[var(--color-neutral-400)]">
            {filtered.length} shipment{filtered.length === 1 ? '' : 's'}
            {filtered.length > PAGE_SIZE
              ? ` · page ${safePage}/${totalPages}`
              : ''}
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2 p-5">
          {Array.from({ length: loadingRowCount }).map((_, i) => (
            <DashSkeleton key={i} className="h-16" />
          ))}
        </div>
      ) : isError ? (
        <div className="p-5">
          <DashEmpty>Unable to load active shipments.</DashEmpty>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-5">
          <DashEmpty>No active shipments match this view.</DashEmpty>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1800px] text-left">
            <thead className="bg-[var(--color-neutral-100)]">
              <tr className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-neutral-400)]">
                <th className="w-10 px-4 py-2.5" />
                <th className="px-3 py-2.5 font-semibold">Job</th>
                <th className="px-3 py-2.5 font-semibold">Route</th>
                <th className="px-3 py-2.5 font-semibold">Mode</th>
                <th className="px-3 py-2.5 font-semibold">Client</th>
                <th className="px-3 py-2.5 font-semibold">Shipper</th>
                <th className="px-3 py-2.5 font-semibold">Consignee</th>
                <th className="px-3 py-2.5 font-semibold">MAWB / HAWB</th>
                <th className="px-3 py-2.5 font-semibold">BL</th>
                <th className="px-3 py-2.5 font-semibold">MBL</th>
                <th className="px-3 py-2.5 font-semibold">Invoice</th>
                <th className="px-3 py-2.5 font-semibold">Container</th>
                <th className="px-3 py-2.5 font-semibold">Container status</th>
                <th className="px-3 py-2.5 font-semibold">With dept</th>
                <th className="px-3 py-2.5 font-semibold">ETD</th>
                <th className="px-3 py-2.5 font-semibold">ETA</th>
                <th className="px-3 py-2.5 font-semibold">Commodity</th>
                <th className="px-3 py-2.5 font-semibold">Job status</th>
                <th className="w-10 px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((job, index) => {
                const path = jobDetailPath(job);
                const client = jobClient(job, clientNameByJobId.get(job.id));
                const route = routeProgressInfo(job);
                const dept = deptForStatus(job.status);
                const d2dType = isDoorToDoorJob(job) ? effectiveJobListType(job) : null;
                const mode = d2dType
                  ? d2dType === 'DOOR_TO_DOOR_SEA'
                    ? 'Sea'
                    : 'Air'
                  : jobMode(job.job_type);
                const modeLabel = d2dType
                  ? d2dType === 'DOOR_TO_DOOR_SEA'
                    ? 'Door to door sea'
                    : 'Door to door air'
                  : jobModeDetail(job);
                const hints = jobMetaHints(job);
                const visibleHints = hints.slice(0, 2);
                const extraHints = hints.length - visibleHints.length;
                const etd = formatShortDate(job.etd || job.sea_fcl_details?.etd);
                const eta = formatShortDate(job.eta || job.sea_fcl_details?.eta);
                const shipper =
                  shipperNameByJobId.get(job.id) ||
                  job.shipper_name?.trim() ||
                  '—';
                const consignee = job.consignee_name?.trim() || '—';
                const commodity =
                  job.commodity?.trim() ||
                  job.commodity_description?.trim() ||
                  '—';
                const listContainers = job.containers?.length
                  ? job.containers
                  : undefined;
                const fetchedContainers = containersByJobId.get(job.id);
                // Prefer the larger set so multi-container jobs are never truncated to primary.
                const hydratedContainers =
                  (fetchedContainers?.length ?? 0) > (listContainers?.length ?? 0)
                    ? fetchedContainers
                    : listContainers ?? fetchedContainers;
                const jobContainerStatus =
                  job.primary_container_status ||
                  job.primary_container_status_code ||
                  '';
                const containerRows = listJobContainerDisplays(hydratedContainers, {
                  number: job.primary_container_number,
                  status: jobContainerStatus,
                });
                const containerNumbers = containerRows
                  .map((row) => row.number)
                  .filter(Boolean);
                const containerStatuses = containerRows.map((row, i) => {
                  // Prefer job-level primary status only for the first row when row status empty.
                  const status =
                    row.status ||
                    (i === 0 ? jobContainerStatus : '') ||
                    '';
                  return status;
                });
                const hasContainerStatus = containerStatuses.some(Boolean);
                const containerPending =
                  containerNumbers.length === 0 &&
                  !hasContainerStatus &&
                  containerLoadingIds.has(job.id);
                const hydrated = docDetailById.get(job.id);
                const source = hydrated ?? job;
                const awb = jobMawbHawb(source);
                const blm = jobBlMbl(source);
                const docsPending = docDetailLoadingIds.has(job.id);
                const awbPending =
                  isAirwayBillJobType(job.job_type) &&
                  !awb.mawb &&
                  !awb.hawb &&
                  docsPending;
                const blMblPending =
                  !isAirwayBillJobType(job.job_type) &&
                  !blm.bl &&
                  !blm.mbl &&
                  docsPending;
                const fromJobFlags = jobInvoiceFlags(source);
                const hydratedFlags = invoiceFlagsByJobId.get(job.id);
                const saleStatus =
                  fromJobFlags.saleStatus || hydratedFlags?.saleStatus;
                const purchaseStatus =
                  fromJobFlags.purchaseStatus || hydratedFlags?.purchaseStatus;
                const invoicePresence: JobInvoicePresence = {
                  sale:
                    fromJobFlags.sale === true ||
                    hydratedFlags?.sale === true ||
                    Boolean(saleStatus),
                  purchase:
                    fromJobFlags.purchase === true ||
                    hydratedFlags?.purchase === true ||
                    Boolean(purchaseStatus),
                  saleStatus,
                  purchaseStatus,
                };
                const invoicePending =
                  (!fromJobFlags.known || !fromJobFlags.statusKnown) &&
                  !hydratedFlags &&
                  invoiceFlagsLoadingIds.has(job.id);

                return (
                  <tr
                    key={job.id}
                    className={cn(
                      'border-t border-[var(--color-neutral-200)] hover:bg-[var(--color-neutral-100)]/60',
                      job.status === 'CLOSED' &&
                        'bg-[var(--dash-tone-success-bg)] hover:bg-[var(--dash-tone-success-bg)]',
                    )}
                  >
                    <td className="px-4 py-3 align-top">
                      <input
                        type="checkbox"
                        checked={selected.has(job.id)}
                        onChange={() => toggleRow(job.id)}
                        className="mt-1 h-3.5 w-3.5 rounded border-[var(--color-neutral-300)]"
                        aria-label={`Select ${jobDisplayNumber(job)}`}
                      />
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="flex items-start gap-2.5">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-[var(--color-primary-900)]"
                          style={{ background: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
                        >
                          {jobInitials(client)}
                        </span>
                        <div className="min-w-0">
                          <Link
                            to={path}
                            className="text-sm font-semibold text-[var(--color-neutral-900)] hover:underline"
                          >
                            {jobDisplayNumber(job)}
                          </Link>
                          {visibleHints.length > 0 ? (
                            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px]">
                              {visibleHints.map((hint) => (
                                <span
                                  key={hint.text}
                                  className={cn(
                                    'inline-flex items-center gap-1',
                                    hint.tone === 'success'
                                      ? 'text-[var(--dash-tone-success-soft)]'
                                      : 'text-[var(--dash-tone-warning-text)]',
                                  )}
                                >
                                  <span className="h-1 w-1 rounded-full bg-current" />
                                  {hint.text}
                                </span>
                              ))}
                              {extraHints > 0 ? (
                                <span className="text-[var(--color-neutral-400)]">+{extraHints} more</span>
                              ) : null}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="min-w-[170px]">
                        <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--color-neutral-800)]">
                          <span>{route.origin}</span>
                          <div className="relative h-1.5 min-w-[72px] flex-1 overflow-hidden rounded-full bg-[var(--color-neutral-100)]">
                            <span
                              className="absolute inset-y-0 left-0 rounded-full"
                              style={{ width: `${route.pct}%`, background: route.barColor }}
                            />
                          </div>
                          <span>{route.dest}</span>
                        </div>
                        <p className="mt-1 text-[10px] text-[var(--color-neutral-400)]">{route.caption}</p>
                      </div>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--color-neutral-700)]">
                        {mode === 'Air' ? (
                          <Plane className="h-3.5 w-3.5 text-[var(--color-secondary)]" aria-hidden />
                        ) : (
                          <Ship className="h-3.5 w-3.5 text-[var(--dash-tone-teal-text)]" aria-hidden />
                        )}
                        {modeLabel}
                      </div>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <p className="min-w-[120px] max-w-[200px] whitespace-normal break-words text-[11px] text-[var(--color-neutral-700)]">
                        {client}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <p className="min-w-[120px] max-w-[200px] whitespace-normal break-words text-[11px] text-[var(--color-neutral-700)]">
                        {shipper}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <p className="min-w-[120px] max-w-[200px] whitespace-normal break-words text-[11px] text-[var(--color-neutral-700)]">
                        {consignee}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top">
                      {awb.mawb || awb.hawb ? (
                        <div className="min-w-[110px] space-y-0.5">
                          {awb.mawb ? (
                            <p className="text-[11px] font-semibold text-[var(--color-neutral-800)]">
                              MAWB {awb.mawb}
                            </p>
                          ) : null}
                          {awb.hawb ? (
                            <p className="text-[10px] text-[var(--color-neutral-500)]">
                              HAWB {awb.hawb}
                            </p>
                          ) : null}
                        </div>
                      ) : awbPending ? (
                        <span className="text-[11px] text-[var(--color-neutral-400)]">…</span>
                      ) : (
                        <span className="text-[11px] text-[var(--color-neutral-400)]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top">
                      {blm.bl ? (
                        <p className="min-w-[90px] text-[11px] font-semibold text-[var(--color-neutral-800)]">
                          {blm.bl}
                        </p>
                      ) : blMblPending ? (
                        <span className="text-[11px] text-[var(--color-neutral-400)]">…</span>
                      ) : (
                        <span className="text-[11px] text-[var(--color-neutral-400)]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top">
                      {blm.mbl ? (
                        <p className="min-w-[90px] text-[11px] font-semibold text-[var(--color-neutral-800)]">
                          {blm.mbl}
                        </p>
                      ) : blMblPending ? (
                        <span className="text-[11px] text-[var(--color-neutral-400)]">…</span>
                      ) : (
                        <span className="text-[11px] text-[var(--color-neutral-400)]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top">
                      {invoicePending ? (
                        <span className="text-[11px] text-[var(--color-neutral-400)]">…</span>
                      ) : (
                        <div className="min-w-[132px] space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="w-14 shrink-0 text-[var(--color-neutral-500)]">
                              Sale
                            </span>
                            {invoicePresence.sale ? (
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-[var(--dash-tone-success-soft)]"
                                  strokeWidth={2.5}
                                  aria-label="Sale invoice created"
                                />
                                {invoicePresence.saleStatus ? (
                                  <span
                                    className={cn(
                                      'truncate rounded-full px-2 py-0.5 text-[10px] font-semibold',
                                      invoiceStatusToneClass(invoicePresence.saleStatus),
                                    )}
                                  >
                                    {formatInvoiceStatusLabel(invoicePresence.saleStatus)}
                                  </span>
                                ) : null}
                              </span>
                            ) : (
                              <span className="text-[var(--color-neutral-400)]">—</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="w-14 shrink-0 text-[var(--color-neutral-500)]">
                              Purchase
                            </span>
                            {invoicePresence.purchase ? (
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-[var(--dash-tone-success-soft)]"
                                  strokeWidth={2.5}
                                  aria-label="Purchase invoice created"
                                />
                                {invoicePresence.purchaseStatus ? (
                                  <span
                                    className={cn(
                                      'truncate rounded-full px-2 py-0.5 text-[10px] font-semibold',
                                      invoiceStatusToneClass(invoicePresence.purchaseStatus),
                                    )}
                                  >
                                    {formatInvoiceStatusLabel(
                                      invoicePresence.purchaseStatus,
                                    )}
                                  </span>
                                ) : null}
                              </span>
                            ) : (
                              <span className="text-[var(--color-neutral-400)]">—</span>
                            )}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top">
                      {containerNumbers.length > 0 ? (
                        <div className="min-w-[100px] space-y-0.5">
                          {containerNumbers.map((number) => (
                            <p
                              key={number}
                              className="text-[11px] font-semibold text-[var(--color-neutral-800)]"
                            >
                              {number}
                            </p>
                          ))}
                        </div>
                      ) : containerPending ? (
                        <span className="text-[11px] text-[var(--color-neutral-400)]">…</span>
                      ) : (
                        <span className="text-[11px] text-[var(--color-neutral-400)]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top">
                      {hasContainerStatus ? (
                        <div className="flex min-w-[100px] flex-col items-start gap-1">
                          {containerStatuses.map((status, i) =>
                            status ? (
                              <span
                                key={`${containerNumbers[i] || i}-${status}`}
                                className="inline-flex rounded-full bg-[var(--dash-tone-muted-bg)] px-2.5 py-1 text-[11px] font-semibold capitalize text-[var(--dash-tone-muted-text)]"
                              >
                                {String(status).replace(/_/g, ' ').toLowerCase()}
                              </span>
                            ) : (
                              <span
                                key={`${containerNumbers[i] || i}-empty`}
                                className="text-[11px] text-[var(--color-neutral-400)]"
                              >
                                —
                              </span>
                            ),
                          )}
                        </div>
                      ) : containerPending ? (
                        <span className="text-[11px] text-[var(--color-neutral-400)]">…</span>
                      ) : (
                        <span className="text-[11px] text-[var(--color-neutral-400)]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          deptBadgeClass(dept),
                        )}
                      >
                        <DeptIcon dept={dept} />
                        {dept}
                      </span>
                      <p className="mt-1 text-[10px] text-[var(--color-neutral-400)]">
                        {durationInDept(job.updated_at || job.created_at)}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top text-sm text-[var(--color-neutral-700)]">
                      {etd || '—'}
                    </td>
                    <td className="px-3 py-3 align-top text-sm text-[var(--color-neutral-700)]">
                      {eta || '—'}
                    </td>
                    <td className="px-3 py-3 align-top">
                      <p className="max-w-[160px] truncate text-[11px] text-[var(--color-neutral-700)]">
                        {commodity}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold',
                          shipmentStatusClass(job.status),
                        )}
                      >
                        {shipmentStatusLabel(job.status)}
                      </span>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <Link
                        to={path}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--color-neutral-400)] hover:bg-[var(--color-neutral-100)] hover:text-[var(--color-neutral-600)]"
                        aria-label={`Open ${jobDisplayNumber(job)}`}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && !isError && filtered.length > PAGE_SIZE ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-neutral-100)] px-5 py-3">
          <p className="text-[11px] text-[var(--color-neutral-500)]">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-[var(--color-neutral-200)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-neutral-700)] disabled:cursor-not-allowed disabled:opacity-40 hover:bg-[var(--color-neutral-50)]"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-md border border-[var(--color-neutral-200)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-neutral-700)] disabled:cursor-not-allowed disabled:opacity-40 hover:bg-[var(--color-neutral-50)]"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </DashCard>
  );
}
