import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  FileText,
  MapPin,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { OperationTypeBadge } from '@/components/erp/OperationTypeBadge';
import { DetailPageTemplate } from '@/components/templates/DetailPageTemplate';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { buildFclContinuumSteps } from '@/features/shared/continuum/buildFclContinuumSteps';
import { FclContinuumRail } from '@/features/shared/continuum/FclContinuumRail';
import { FavouriteToggle } from '@/features/favourites/components/FavouriteToggle';
import { OpsContinuumRail } from '@/features/ops-activity';
import { GenerateEdiPanel } from '@/features/shared/edi/GenerateEdiPanel';
import { EntitySectionFilesPanel } from '@/features/shared/section-attachments';
import { AddStatusCatalogModal } from '@/features/shared/status-catalog';
import { JobDetailApiTabPanel } from '../components/JobDetailApiTabPanel';
import {
  JobActionPanelContent,
  JOB_ACTION_BUTTON_STYLE,
} from '../components/JobActionPanelContent';
import { JobConfirmModal } from '../components/JobConfirmModal';
import { JobStaffLockedModal } from '../components/JobStaffLockedModal';
import { JobD2dDetailsPanel } from '../components/door-to-door';
import {
  defaultJobDetailTabKey,
  isJobActionPanelKey,
  isJobDetailTabKey,
  isJobTrackingTab,
  jobActionPanelLabel,
  jobDetailTabLabel,
  normalizeJobDetailTabKey,
  resolveJobActionPanels,
  resolveJobDetailTabs,
  type JobActionPanelKey,
} from '../utils/jobDetailTabs';
import {
  JOB_REOPENABLE_STATUSES,
  JOB_STATUS_LABELS,
  JOB_STATUSES,
  JOB_SEGMENTS,
  isJobClosedStatusCode,
  isJobCompletedStatusCode,
  isPassToTransportStatus,
  jobStatusDisplayLabel,
  type JobSegmentKey,
  type JobStatus,
} from '../constants/job.constants';
import { useJobActions } from '../hooks/useJobActions';
import { useJobConfirmState } from '../hooks/useJobConfirmState';
import { useCrmEnquiry } from '@/features/crm/hooks/useCrmEnquiries';
import { useQuotation } from '@/features/quotations/hooks/useQuotations';
import { useShipment } from '@/features/shipments/hooks/useShipments';
import { useJobResolvedLabels } from '../hooks/useJobResolvedLabels';
import {
  useJob,
  useJobEdiSubmissions,
  useJobEdiTypes,
  useJobHouseJobs,
  useJobOrganizations,
  useJobStatusOptions,
} from '../hooks/useJobs';
import {
  pickOrgByType,
  resolveOrgPartyDisplay,
} from '@/features/shared/organizations/pickOrgByType';
import { JobTrackTracePanel } from '../components/JobTrackTracePanel';
import { JobConsolidationChildrenPanel } from '../components/JobConsolidationChildrenPanel';
import { getErrorMessage } from '../utils/getErrorMessage';
import { canonicalizeJobType } from '../utils/canonicalizeJobType';
import {
  jobDetailPath,
  jobDisplayNumber,
  jobRoutePrefix,
  segmentForJobType,
  segmentFromPath,
} from '../utils/jobRoute';
import {
  buildDashboardHref,
  catalogFamiliesForJobType,
} from '@/features/reports/utils/moduleCatalogFamily';
import { useAuth } from '@/hooks/useAuth';
import { isUuid } from '@/lib/isUuid';
import {
  isTenantUserManagerRole,
  resolveAuthRoleSlug,
  TENANT_USER_MANAGER_ROLE_SLUGS,
} from '@/features/users/constants/userPermissions';
import {
  canCancelJob,
  canDeleteJob,
  canEditJob,
} from '../utils/canDeleteJob';
import {
  isHandoffLimitedJob,
  isJobHardClosed,
  isJobStaffLocked,
} from '../utils/isHandoffLimitedJob';
import { isOpsUnrestrictedUser } from '../utils/isOpsUnrestrictedUser';
import { isTransportHandoffOnly } from '../utils/isTransportHandoffOnly';
import { useJobLookupsDropdowns } from '../hooks/useJobs';
import { MASTER_PATHS } from '@/features/masters/api/masterPaths';
import { useMasterOptions } from '@/features/masters/hooks/useMasterResource';

function statusTone(status: string): 'emerald' | 'amber' | 'rose' | 'slate' {
  if (status === 'COMPLETED' || status === 'CLOSED' || status === 'DELIVERED') {
    return 'emerald';
  }
  if (status === 'CANCELLED') return 'rose';
  if (status === 'IN_PROGRESS' || status === 'DOCS_PENDING') return 'amber';
  return 'slate';
}

/** Prefer a human label; never surface a bare UUID. */
function displayValue(value?: string | number | null): string {
  if (value == null || value === '') return '';
  const raw = String(value).trim();
  if (!raw || isUuid(raw)) return '';
  return raw;
}

function formatDetailDate(value?: string | null): string | undefined {
  if (!value?.trim()) return undefined;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value.trim();
  return d.toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function FresaReadonlyField({
  label,
  value,
  href,
}: {
  label: string;
  value?: string | number | null;
  href?: string;
}) {
  const shown = displayValue(value);
  const text = shown || (href ? 'View' : '—');
  return (
    <div className="flex min-w-0 items-baseline gap-1.5 text-[13px] leading-5">
      <span className="shrink-0 font-semibold text-[var(--fresa-header-text,#0A2942)]">
        {label}:
      </span>
      {href ? (
        <Link
          className="min-w-0 truncate font-medium text-[var(--color-neutral-900)] hover:underline"
          to={href}
        >
          {text}
        </Link>
      ) : (
        <span className="min-w-0 truncate text-[var(--color-neutral-900)]">{text}</span>
      )}
    </div>
  );
}

/** Only render when the customer/ops value is present (or a continuum link exists). */
function OptionalFresaField({
  label,
  value,
  href,
}: {
  label: string;
  value?: string | number | null;
  href?: string;
}) {
  const shown = displayValue(value);
  if (!shown && !href) return null;
  return <FresaReadonlyField label={label} value={shown || undefined} href={href} />;
}

export default function JobDetailPage() {
  const { user, hasRole } = useAuth();
  const roleSlug = resolveAuthRoleSlug(user?.role);
  const isTenantAdmin =
    isTenantUserManagerRole(roleSlug) ||
    TENANT_USER_MANAGER_ROLE_SLUGS.some((s) => hasRole(s));
  const [requestReopenMode, setRequestReopenMode] = useState(false);
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { pathname } = location;
  const segment = (segmentFromPath(pathname) ?? 'air-export') as JobSegmentKey;
  const prefix = jobRoutePrefix(segment);
  const segmentLabel = JOB_SEGMENTS[segment].label;

  const { data: job, isLoading, isError, error, refetch } = useJob(id);
  const orgsQuery = useJobOrganizations(id, Boolean(id && isUuid(id)));
  const clientOrg = useMemo(
    () => pickOrgByType(orgsQuery.data, 'CLIENT'),
    [orgsQuery.data],
  );
  /** Deal customer — distinct from commercial CLIENT; only when BE linked CUSTOMER. */
  const customerOrg = useMemo(
    () => pickOrgByType(orgsQuery.data, 'CUSTOMER'),
    [orgsQuery.data],
  );
  const billingOrg = useMemo(
    () => pickOrgByType(orgsQuery.data, 'BILLING_PARTY'),
    [orgsQuery.data],
  );
  const shipperOrg = useMemo(
    () => pickOrgByType(orgsQuery.data, 'SHIPPER'),
    [orgsQuery.data],
  );
  const { data: houseJobsFromApi = [] } = useJobHouseJobs(
    id,
    Boolean(job && !job.parent_job_id),
  );
  const houseJobs = useMemo(() => {
    const pick = (...vals: Array<string | undefined | null>) => {
      for (const v of vals) {
        const t = typeof v === 'string' ? v.trim() : '';
        if (t) return t;
      }
      return undefined;
    };
    const byId = new Map<string, (typeof houseJobsFromApi)[number]>();
    for (const row of [...(job?.house_jobs ?? []), ...houseJobsFromApi]) {
      if (!row?.id || row.id === id) continue;
      const prev = byId.get(row.id);
      if (!prev) {
        byId.set(row.id, row);
        continue;
      }
      byId.set(row.id, {
        ...prev,
        ...row,
        client_name: pick(row.client_name, prev.client_name),
        billing_party_name: pick(row.billing_party_name, prev.billing_party_name),
        shipper_name: pick(row.shipper_name, prev.shipper_name),
        consignee_name: pick(row.consignee_name, prev.consignee_name),
        bl_number: pick(row.bl_number, prev.bl_number),
        sea_lcl_details: row.sea_lcl_details || prev.sea_lcl_details,
        sea_fcl_details: row.sea_fcl_details || prev.sea_fcl_details,
      });
    }
    return Array.from(byId.values()).sort((a, b) =>
      String(a.job_number || a.id).localeCompare(String(b.job_number || b.id)),
    );
  }, [houseJobsFromApi, job?.house_jobs, id]);
  const actions = useJobActions(id);
  const [ediOpen, setEdiOpen] = useState(false);
  const [staffLockedNoticeOpen, setStaffLockedNoticeOpen] = useState(false);
  const jobEdiTypesQuery = useJobEdiTypes(id, ediOpen);
  const jobEdiSubmissionsQuery = useJobEdiSubmissions(id, ediOpen);

  // After shipment→job, continuum numbers may live on the linked shipment (or quote/enquiry)
  // even when GET /jobs/:id only returns IDs.
  const needsShipmentLink = Boolean(
    job?.shipment_id &&
      isUuid(job.shipment_id) &&
      (!displayValue(job.shipment_number) ||
        !displayValue(job.enquiry_number) ||
        !displayValue(job.quotation_number) ||
        !job.enquiry_id ||
        !job.quotation_id),
  );
  const linkedShipmentQuery = useShipment(needsShipmentLink ? job!.shipment_id! : '');
  const linkedShipment = linkedShipmentQuery.data;

  const resolvedEnquiryId =
    (job?.enquiry_id && isUuid(job.enquiry_id) ? job.enquiry_id : undefined) ||
    (linkedShipment?.enquiry_id && isUuid(linkedShipment.enquiry_id)
      ? linkedShipment.enquiry_id
      : undefined);
  const resolvedQuotationId =
    (job?.quotation_id && isUuid(job.quotation_id) ? job.quotation_id : undefined) ||
    (linkedShipment?.quotation_id && isUuid(linkedShipment.quotation_id)
      ? linkedShipment.quotation_id
      : undefined);
  const resolvedShipmentId =
    job?.shipment_id && isUuid(job.shipment_id) ? job.shipment_id : undefined;

  const handoffLimited = isHandoffLimitedJob(job, user);
  const isServiceJob =
    String(job?.job_type || '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_') === 'SERVICE_JOB';
  // Local Service Jobs have no vessel/flight track — skip unless BE opts in.
  const canTracking =
    !handoffLimited &&
    job?.actions?.can_tracking !== false &&
    (!isServiceJob || job?.actions?.can_tracking === true);

  const openTrackTrace = () => {
    const params = new URLSearchParams(location.search);
    params.set('tab', 'tracking');
    navigate(
      { pathname: location.pathname, search: `?${params.toString()}` },
      { replace: true, state: location.state },
    );
  };

  const needsEnquiryLink = Boolean(
    resolvedEnquiryId && !displayValue(job?.enquiry_number) && !displayValue(linkedShipment?.enquiry_number),
  );
  const needsQuotationLink = Boolean(
    resolvedQuotationId &&
      !displayValue(job?.quotation_number) &&
      !displayValue(linkedShipment?.quotation_number),
  );
  const linkedEnquiryQuery = useCrmEnquiry(needsEnquiryLink ? resolvedEnquiryId! : '');
  const linkedQuotationQuery = useQuotation(needsQuotationLink ? resolvedQuotationId! : '');

  const enquiryNumber =
    displayValue(job?.enquiry_number) ||
    displayValue(linkedShipment?.enquiry_number) ||
    displayValue(linkedEnquiryQuery.data?.enquiry_number) ||
    '';
  const quotationNumber =
    displayValue(job?.quotation_number) ||
    displayValue(linkedShipment?.quotation_number) ||
    displayValue(linkedQuotationQuery.data?.quotation_number) ||
    displayValue(linkedQuotationQuery.data?.quote_no) ||
    '';
  const shipmentNumber =
    displayValue(job?.shipment_number) ||
    displayValue(linkedShipment?.shipment_number) ||
    displayValue(linkedShipment?.reference) ||
    '';
  const { confirm, requestConfirm, closeConfirm } = useJobConfirmState();
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [changeStatusOpen, setChangeStatusOpen] = useState(false);
  const [changeStatusValue, setChangeStatusValue] = useState('IN_PROGRESS');
  const [changeStatusReason, setChangeStatusReason] = useState('');
  const [passBranchId, setPassBranchId] = useState('');
  const [passBranchName, setPassBranchName] = useState('');
  const [passUserId, setPassUserId] = useState('');
  const [passUserName, setPassUserName] = useState('');
  const [addStatusOpen, setAddStatusOpen] = useState(false);
  const passToTransport = isPassToTransportStatus(changeStatusValue);
  const lookupsQuery = useJobLookupsDropdowns(changeStatusOpen && passToTransport);
  const { data: branchMasters = [] } = useMasterOptions(
    'branches',
    MASTER_PATHS.branches,
    changeStatusOpen && passToTransport,
  );
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenStatus, setReopenStatus] = useState('IN_PROGRESS');
  const [reopenReason, setReopenReason] = useState('');
  const [closedOverridesOpen, setClosedOverridesOpen] = useState(false);
  const [closedDeliveryDate, setClosedDeliveryDate] = useState('');
  const [closedDoRemarks, setClosedDoRemarks] = useState('');
  const [closedReturnToTerminal, setClosedReturnToTerminal] = useState('');
  const [closedLoadOnboard, setClosedLoadOnboard] = useState('');
  const [closedCommodityNote, setClosedCommodityNote] = useState('');
  const [closedOverrideReason, setClosedOverrideReason] = useState('');
  const [stopOpen, setStopOpen] = useState(false);
  const [stopReason, setStopReason] = useState('');
  const [stopHeldAt, setStopHeldAt] = useState('');
  const [stopExpectedRelease, setStopExpectedRelease] = useState('');
  const [stopConfirmed, setStopConfirmed] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [resumeReason, setResumeReason] = useState('');
  const [editHoldOpen, setEditHoldOpen] = useState(false);
  const [editHoldReason, setEditHoldReason] = useState('');
  const [editHoldHeldAt, setEditHoldHeldAt] = useState('');
  const [editHoldExpectedRelease, setEditHoldExpectedRelease] = useState('');
  const [actionPanel, setActionPanel] = useState<JobActionPanelKey | null>(null);
  const statusOptionsQuery = useJobStatusOptions(
    id,
    Boolean(id) && job?.actions?.can_status_options !== false,
  );

  // Keep URL segment aligned with job_type (e.g. converted ROAD_FREIGHT → /jobs/road-freight/:id).
  // Consolidation list may open LCL masters under /jobs/consolidation/:id — keep that segment.
  useEffect(() => {
    if (!job?.id || !isUuid(job.id)) return;
    const expected = segmentForJobType(canonicalizeJobType(job.job_type), {
      tags: job.tags,
    });
    const current = segmentFromPath(pathname);
    if (current === expected) return;
    if (
      current === 'consolidation' &&
      (expected === 'sea-export' || expected === 'sea-import') &&
      !job.parent_job_id
    ) {
      return;
    }
    if (
      (current === 'door-to-door-air' || current === 'door-to-door-sea') &&
      (expected === 'door-to-door-air' || expected === 'door-to-door-sea')
    ) {
      return;
    }
    const target = jobDetailPath(job);
    if (target !== pathname) {
      navigate(target, { replace: true, state: location.state });
    }
  }, [job, pathname, navigate, location.state]);

  // Surface partial costing failures from create wizard (POST /jobs/:id/charges).
  const costingWarnings = (location.state as { costingWarnings?: string[] } | null)?.costingWarnings;
  const costingWarningMessage = costingWarnings?.length
    ? `Job created, but some charge lines failed: ${costingWarnings.join(' · ')}`
    : null;
  useEffect(() => {
    if (!costingWarnings?.length) return;
    navigate(location.pathname, { replace: true, state: null });
  }, [costingWarnings, location.pathname, navigate]);

  const {
    shipperLabel,
    consigneeLabel,
    billingPartyLabel,
    originLabel,
    destinationLabel,
    branchLabel,
    departmentLabel,
    agentLabel,
    salespersonLabel,
    vesselLabel,
    shippingLineLabel,
    airlineLabel,
  } = useJobResolvedLabels(
    job ?? {
      id: '',
      job_type: 'AIR_EXPORT',
      status: 'DRAFT',
      shipper_id: '',
    },
  );

  // Parties tab orgs are source of truth — CLIENT ≠ CUSTOMER (deal customer).
  // Fall back through job embeds / related orgs when CLIENT row is missing (common on CLOSED).
  const clientDisplay = useMemo(() => {
    const fromClient = resolveOrgPartyDisplay(
      clientOrg,
      job?.client_name,
      job?.client_id,
    );
    if (fromClient.label !== '—') return fromClient;
    const fromCustomer = resolveOrgPartyDisplay(customerOrg);
    if (fromCustomer.label !== '—') return fromCustomer;
    return resolveOrgPartyDisplay(
      billingOrg,
      job?.billing_party_name || job?.shipper_name,
      job?.billing_party_id || job?.shipper_id,
    );
  }, [
    clientOrg,
    customerOrg,
    billingOrg,
    job?.client_name,
    job?.client_id,
    job?.billing_party_name,
    job?.billing_party_id,
    job?.shipper_name,
    job?.shipper_id,
  ]);
  const customerDisplay = useMemo(
    () =>
      resolveOrgPartyDisplay(
        customerOrg,
        job?.billing_party_name,
        job?.billing_party_id,
      ),
    [customerOrg, job?.billing_party_name, job?.billing_party_id],
  );
  const shipperDisplay = useMemo(
    () => resolveOrgPartyDisplay(shipperOrg, shipperLabel, job?.shipper_id),
    [shipperOrg, shipperLabel, job?.shipper_id],
  );
  const billingDisplay = useMemo(
    () =>
      resolveOrgPartyDisplay(billingOrg, billingPartyLabel, job?.billing_party_id),
    [billingOrg, billingPartyLabel, job?.billing_party_id],
  );

  const highlightInvoiceId = useMemo(() => {
    const state = location.state as { invoiceId?: string } | null;
    const fromState = state?.invoiceId;
    if (fromState && isUuid(fromState)) return fromState;
    const fromQuery = new URLSearchParams(location.search).get('invoice_id');
    return fromQuery && isUuid(fromQuery) ? fromQuery : undefined;
  }, [location.search, location.state]);

  /** Map legacy tab query aliases → API detail tabs or Actions panels. */
  const requestedTab = useMemo(() => {
    const fromQuery = new URLSearchParams(location.search).get('tab');
    const fromState = (location.state as { openTab?: string } | null)?.openTab;
    return (fromQuery || fromState || '').trim();
  }, [location.search, location.state]);

  useEffect(() => {
    if (!requestedTab) {
      if (highlightInvoiceId) setActionPanel('invoices');
      return;
    }
    const legacy: Record<string, string> = {
      overview: 'info',
      info: 'info',
      information: 'info',
      ops: 'booking_form',
      party: 'organization',
      charges: 'costing',
    };
    const mapped = legacy[requestedTab.toLowerCase()] || requestedTab;
    if (isJobActionPanelKey(mapped)) {
      setActionPanel(mapped);
      return;
    }
    if (isJobDetailTabKey(mapped)) {
      setActionPanel(null);
    }
  }, [requestedTab, highlightInvoiceId]);

  const handoffTabOpts = useMemo(
    () => ({ handoffLimited }),
    [handoffLimited],
  );

  const defaultTab = useMemo(() => {
    if (!job) return undefined;
    const available = resolveJobDetailTabs(job, handoffTabOpts);
    const availableKeys = new Set([
      ...available.map((t) => t.key),
      ...(!handoffLimited ? (['section-files', 'section_files'] as const) : []),
      ...(canTracking ? (['tracking'] as const) : []),
    ]);
    const pick = (key: string | undefined) =>
      key && availableKeys.has(key)
        ? key
        : defaultJobDetailTabKey(job, false, handoffTabOpts);

    if (requestedTab) {
      const legacy: Record<string, string> = {
        overview: 'info',
        info: 'info',
        information: 'info',
        showall: 'show_all',
        show_all: 'show_all',
        ops: 'booking_form',
        party: 'organization',
        charges: 'costing',
        'section-files': 'section-files',
        section_files: 'section-files',
        tracking: 'tracking',
        track_trace: 'tracking',
        tracktrace: 'tracking',
        handoff: 'handoff',
      };
      const mapped = legacy[requestedTab.toLowerCase()] || requestedTab;
      // Action keys open as popup — keep Show All (or API default) underneath.
      if (isJobActionPanelKey(mapped)) {
        return pick(defaultJobDetailTabKey(job, false, handoffTabOpts));
      }
      if (mapped === 'section-files' || mapped === 'section_files') {
        return handoffLimited
          ? pick(defaultJobDetailTabKey(job, false, handoffTabOpts))
          : 'section-files';
      }
      if (isJobTrackingTab(mapped)) {
        return canTracking
          ? 'tracking'
          : pick(defaultJobDetailTabKey(job, false, handoffTabOpts));
      }
      if (isJobDetailTabKey(mapped)) {
        return pick(normalizeJobDetailTabKey(mapped));
      }
    }
    // Handoff-limited lands on handoff; otherwise Show All when available.
    return pick(defaultJobDetailTabKey(job, false, handoffTabOpts));
  }, [job, requestedTab, canTracking, handoffLimited, handoffTabOpts]);

  /** API detail tabs + FE Track & Trace + Section files hub. */
  const tabs = useMemo(() => {
    if (!job) return [];
    const overviewJob = {
      ...job,
      enquiry_id: resolvedEnquiryId || job.enquiry_id,
      quotation_id: resolvedQuotationId || job.quotation_id,
      shipment_id: resolvedShipmentId || job.shipment_id,
      enquiry_number: enquiryNumber || job.enquiry_number,
      quotation_number: quotationNumber || job.quotation_number,
      shipment_number: shipmentNumber || job.shipment_number,
    };

    const resolved = resolveJobDetailTabs(job, handoffTabOpts);
    const siblingTabKeys = resolved.map((t) => t.key);
    const apiTabs = resolved.map((t) => ({
      key: t.key,
      label: t.label || jobDetailTabLabel(t.key),
      content: (
        <JobDetailApiTabPanel
          tabKey={t.key}
          job={overviewJob}
          onChanged={() => refetch()}
          siblingTabKeys={siblingTabKeys}
        />
      ),
    }));
    return [
      ...apiTabs,
      ...(canTracking && !handoffLimited
        ? [
            {
              key: 'tracking',
              label: jobDetailTabLabel('tracking'),
              content: (
                <JobTrackTracePanel
                  jobId={job.id}
                  jobNumber={jobDisplayNumber(job)}
                  shipmentId={resolvedShipmentId}
                />
              ),
            },
          ]
        : []),
      ...(!handoffLimited
        ? [
            {
              key: 'section-files',
              label: 'Section files',
              content: (
                <EntitySectionFilesPanel
                  entity="jobs"
                  entityId={job.id}
                  title="Section files"
                />
              ),
            },
          ]
        : []),
    ];
  }, [
    job,
    refetch,
    resolvedEnquiryId,
    resolvedQuotationId,
    resolvedShipmentId,
    enquiryNumber,
    quotationNumber,
    shipmentNumber,
    canTracking,
    handoffLimited,
    handoffTabOpts,
  ]);

  // Closed / cancelled: show read-only notice once when the job loads (no blur).
  // Must stay above loading/error early returns to keep hook order stable.
  useEffect(() => {
    if (!job?.id) {
      setStaffLockedNoticeOpen(false);
      return;
    }
    setStaffLockedNoticeOpen(isJobStaffLocked(job));
  }, [job?.id, job?.status, job?.actions?.can_edit]);

  if (isLoading) {
    return <p className="text-sm text-[var(--color-neutral-400)]">Loading…</p>;
  }
  if (isError || !job) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-[var(--color-danger-600)]">
          {getErrorMessage(error) || 'Job not found.'}
        </p>
        <button type="button" className="text-sm underline" onClick={() => refetch()}>
          Retry
        </button>
      </div>
    );
  }

  const transportHandoffOnly = isTransportHandoffOnly(user);
  const editable = canEditJob(job, user) && !handoffLimited;
  const canDelete = !handoffLimited && canDeleteJob(job, user);
  const fclActions = job.actions;
  const hardClosed = isJobHardClosed(job);
  const staffLocked = isJobStaffLocked(job);

  // CLOSED / CANCELLED: staff must not change status until Tenant Admin unlocks
  // (reopen / approve reopen-request). Trust BE actions.can_change_status when set.
  // Transport handoff-only keeps change-status + custom status on the handoff surface.
  const canChangeStatus =
    !staffLocked &&
    fclActions?.can_change_status !== false &&
    (!handoffLimited || transportHandoffOnly);
  const canCreateCustomStatus =
    canChangeStatus &&
    (transportHandoffOnly ||
      fclActions?.can_create_custom_status === true ||
      (fclActions?.can_create_custom_status !== false && !handoffLimited));
  const canStop =
    !handoffLimited &&
    fclActions?.can_stop !== false &&
    editable &&
    job.status !== 'ON_HOLD' &&
    job.status !== 'COMPLETED' &&
    job.status !== 'CLOSED' &&
    job.status !== 'CANCELLED';
  const canResume =
    !handoffLimited &&
    job.status === 'ON_HOLD' &&
    (fclActions?.can_resume === true ||
      (fclActions?.can_resume !== false && editable));
  /** Direct POST /jobs/:id/reopen — Tenant Admin only (not Branch Manager). */
  const canDirectReopen =
    isTenantAdmin &&
    !handoffLimited &&
    (fclActions?.can_reopen === true ||
      (fclActions?.can_reopen !== false &&
        JOB_REOPENABLE_STATUSES.includes(job.status as JobStatus)));
  /** Staff: create PENDING reopen request (jobs.update). */
  const canRequestReopen =
    !isTenantAdmin &&
    !handoffLimited &&
    JOB_REOPENABLE_STATUSES.includes(job.status as JobStatus) &&
    (fclActions?.can_request_reopen === true ||
      (fclActions?.can_request_reopen !== false &&
        (fclActions?.can_reopen === true || hardClosed || job.status === 'COMPLETED' || job.status === 'CANCELLED' || job.status === 'DELIVERED')));
  // Hard-closed only — COMPLETED/DELIVERED remain normal editable jobs.
  const isClosedJob =
    job.status === 'CLOSED' ||
    Boolean((job as { is_closed?: boolean }).is_closed);
  /** PATCH closed-overrides — allowlisted delivery fields while CLOSED (+ permission). */
  const canEditClosedDelivery =
    !handoffLimited &&
    isClosedJob &&
    (fclActions?.can_edit_closed_delivery === true ||
      (hardClosed && fclActions?.can_edit_closed_delivery !== false));
  // POST /jobs/:id/change-status → COMPLETED (ops finished; not the close checklist).
  const canComplete =
    !handoffLimited &&
    fclActions?.can_change_status !== false &&
    job.status !== 'COMPLETED' &&
    job.status !== 'CLOSED' &&
    job.status !== 'CANCELLED';
  // POST /jobs/:id/close → CLOSED; allowed from any non-CLOSED/CANCELLED (incl. COMPLETED).
  const canClose =
    !handoffLimited &&
    fclActions?.can_close !== false &&
    job.status !== 'CLOSED' &&
    job.status !== 'CANCELLED';
  const canCancel = !handoffLimited && canCancelJob(job, user);
  const canCopy = !handoffLimited && fclActions?.can_copy !== false;
  const actionPanels = resolveJobActionPanels(job, {
    houseJobsCount: houseJobs.length,
    handoffLimited,
  });
  const statusCatalog = (() => {
    if (fclActions?.allowed_statuses?.length) {
      return fclActions.allowed_statuses.map((s) => ({
        value: s,
        label: JOB_STATUS_LABELS[s as JobStatus] ?? s,
      }));
    }
    if (statusOptionsQuery.data?.length) return statusOptionsQuery.data;
    return JOB_STATUSES.map((s) => ({
      value: s,
      label: JOB_STATUS_LABELS[s] ?? s,
    }));
  })();

  const run = async (fn: () => Promise<unknown>, successMsg: string, navigateAway?: boolean) => {
    setActionError(null);
    setActionMessage(null);
    setPending(true);
    try {
      const result = await fn();
      closeConfirm();
      if (navigateAway) {
        navigate(prefix);
        return;
      }
      const warnings =
        result &&
        typeof result === 'object' &&
        Array.isArray((result as { warnings?: unknown }).warnings)
          ? ((result as { warnings: string[] }).warnings)
          : undefined;
      setActionMessage(
        warnings?.length ? `${successMsg} Warnings: ${warnings.join(' · ')}` : successMsg,
      );
      refetch();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  // OpenAPI PATCH /jobs/:id blocks COMPLETED/CLOSED/CANCELLED — hide header Edit there.
  const canPatchJobHeader =
    editable &&
    job.status !== 'COMPLETED' &&
    job.status !== 'CLOSED' &&
    job.status !== 'CANCELLED' &&
    job.status !== 'DELIVERED';

  const headerActions = [
    {
      label: 'Create',
      icon: <Plus />,
      onClick: () => navigate(`${prefix}/new`),
      variant: 'create' as const,
    },
    ...(canPatchJobHeader
      ? [
          {
            label: 'Edit',
            icon: <Pencil />,
            onClick: () => navigate(`${prefix}/${id}/edit`),
            variant: 'edit' as const,
          },
        ]
      : []),
    {
      label: 'Reports',
      icon: <FileText />,
      onClick: () =>
        navigate(
          buildDashboardHref({
            context: 'job',
            job_id: id,
            quotation_id: resolvedQuotationId,
            shipment_id: resolvedShipmentId,
            party_id: job.shipper_id || job.billing_party_id,
            families: catalogFamiliesForJobType(job.job_type),
            layouts: 'all',
            return_to: jobDetailPath(job),
          }),
        ),
      variant: 'report' as const,
    },
  ];

  const continuumSteps = buildFclContinuumSteps({
    partyId: job.shipper_id || job.billing_party_id,
    enquiryId: resolvedEnquiryId,
    quotationId: resolvedQuotationId,
    verified: true,
    approved: true,
    shipmentId: resolvedShipmentId,
    jobId: job.id,
    jobHref: jobDetailPath(job),
  });

  const enquiryHref = resolvedEnquiryId ? `/sales/enquiries/${resolvedEnquiryId}` : undefined;
  const quotationHref = resolvedQuotationId ? `/quotations/${resolvedQuotationId}` : undefined;
  const shipmentHref = resolvedShipmentId
    ? `/operations/shipments/${resolvedShipmentId}`
    : undefined;

  return (
    <>
      {!handoffLimited ? (
        <OpsContinuumRail
          entityType="JOB"
          entityId={job.id}
          pathHints={['ops_continuum']}
          opsContinuum={job.ops_continuum}
          actions={job.actions as Record<string, unknown> | undefined}
          links={{
            enquiryId: resolvedEnquiryId,
            quotationId: resolvedQuotationId,
            shipmentId: resolvedShipmentId,
            jobId: job.id,
          }}
        />
      ) : null}
      <DetailPageTemplate
        reserveContinuumRail={!handoffLimited}
        eyebrow="Job details"
        title={jobDisplayNumber(job)}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <OperationTypeBadge code={job.job_type} />
            {clientDisplay.label !== '—' ? (
              <span>{clientDisplay.label}</span>
            ) : shipperDisplay.label !== '—' ? (
              <span>{shipperDisplay.label}</span>
            ) : null}
          </span>
        }
        statusLabel={jobStatusDisplayLabel(job)}
        statusTone={statusTone(job.status)}
        tabs={tabs}
        defaultTab={defaultTab}
        actions={headerActions}
        actionsDisabled={pending || actions.cancel.isPending || actions.close.isPending}
        backTo={prefix}
        backLabel={`${segmentLabel} jobs`}
        banner={
          hardClosed ||
          staffLocked ||
          handoffLimited ||
          Boolean(job.parent_job_id) ||
          actionError ||
          costingWarningMessage ||
          actionMessage ? (
            <div className="space-y-2">
              {hardClosed ? (
                <div
                  role="status"
                  className="rounded-sm border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-700"
                >
                  Job is closed. Mutations are locked — request reopen and wait for Tenant Admin
                  approval
                  {isTenantAdmin ? ' (or reopen directly / from the reopen inbox)' : ''}.
                  Delivery-only fields may still use Closed overrides when permitted.
                </div>
              ) : null}
              {staffLocked && !hardClosed ? (
                <div
                  role="status"
                  className="rounded-sm border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-700"
                >
                  This job is cancelled and locked for staff. Work resumes only after Tenant Admin
                  approves a reopen request
                  {isTenantAdmin ? ' (or reopen directly)' : ''}.
                </div>
              ) : null}
              {handoffLimited ? (
                <div
                  role="status"
                  className="rounded-sm border border-sky-200 bg-sky-50 px-3 py-2 text-[13px] text-sky-900"
                >
                  Transport handoff view — one Handoff tab only. You can update containers, assign
                  trucker, generate/confirm port token, upload documents
                  {transportHandoffOnly ? ', and change / create custom status' : ''}. Costing,
                  pass, close, and full ops tabs stay with Tenant Admin / Branch Manager.
                </div>
              ) : null}
              {job.parent_job_id ? (
                <div
                  role="status"
                  className="rounded-sm border border-[var(--color-neutral-200)] bg-[var(--color-neutral-50)] px-3 py-2 text-[13px] text-[var(--color-neutral-800)]"
                >
                  Child shipment under consolidation master — parties (customer, consignee,
                  etc.), HBL, cargo, and billing stay on this job. Containers are shared from
                  the master and can only be added there.{' '}
                  <button
                    type="button"
                    className="font-semibold underline-offset-2 hover:underline"
                    onClick={() => navigate(`${prefix}/${job.parent_job_id}`)}
                  >
                    Open master
                  </button>
                </div>
              ) : null}
              {(actionError || costingWarningMessage) && (
                <div
                  role="alert"
                  className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700"
                >
                  {actionError || costingWarningMessage}
                </div>
              )}
              {actionMessage && (
                <div
                  role="status"
                  className="rounded-sm border border-green-200 bg-green-50 px-3 py-2 text-[13px] text-green-700"
                >
                  {actionMessage}
                </div>
              )}
            </div>
          ) : null
        }
        detailTitle={handoffLimited ? undefined : 'Job detail'}
        detailSection={
          handoffLimited ? null : (
          <div className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-3">
            <FresaReadonlyField label="Job No" value={jobDisplayNumber(job)} />
            <FresaReadonlyField
              label="Client"
              value={clientDisplay.label !== '—' ? clientDisplay.label : undefined}
              href={clientDisplay.href}
            />
            {customerOrg ||
            (customerDisplay.label !== '—' &&
              customerDisplay.label !== clientDisplay.label) ? (
              <FresaReadonlyField
                label="Customer"
                value={
                  customerDisplay.label !== '—' ? customerDisplay.label : undefined
                }
                href={customerDisplay.href}
              />
            ) : null}
            <FresaReadonlyField
              label="Shipper"
              value={shipperDisplay.label}
              href={shipperDisplay.href}
            />
            <FresaReadonlyField
              label="Billing party"
              value={billingDisplay.label}
              href={billingDisplay.href}
            />
            <OptionalFresaField label="Consignee" value={consigneeLabel !== '—' ? consigneeLabel : undefined} />
            <FresaReadonlyField
              label="Department"
              value={
                departmentLabel !== '—'
                  ? departmentLabel
                  : job.job_type?.replaceAll('_', ' ')
              }
            />
            <OptionalFresaField label="Branch" value={branchLabel !== '—' ? branchLabel : undefined} />
            <FresaReadonlyField label="Status" value={jobStatusDisplayLabel(job)} />
            {enquiryHref ? (
              <FresaReadonlyField
                label="Enquiry No"
                value={enquiryNumber || 'View enquiry'}
                href={enquiryHref}
              />
            ) : null}
            {quotationHref ? (
              <FresaReadonlyField
                label="Quotation No"
                value={quotationNumber || 'View quotation'}
                href={quotationHref}
              />
            ) : null}
            {shipmentHref ? (
              <FresaReadonlyField
                label="Shipment No"
                value={shipmentNumber || 'View shipment'}
                href={shipmentHref}
              />
            ) : null}
            <OptionalFresaField label="POL" value={originLabel !== '—' ? originLabel : undefined} />
            <OptionalFresaField
              label="POD"
              value={destinationLabel !== '—' ? destinationLabel : undefined}
            />
            <OptionalFresaField label="ETD" value={formatDetailDate(job.etd) || job.etd} />
            <OptionalFresaField label="ETA" value={formatDetailDate(job.eta) || job.eta} />
            <OptionalFresaField label="Incoterms" value={job.incoterms} />
            <OptionalFresaField label="Commodity" value={job.commodity} />
            <OptionalFresaField
              label="Commodity description"
              value={job.commodity_description}
            />
            <OptionalFresaField label="Currency" value={job.currency_code} />
            <OptionalFresaField
              label={
                job.client_reference_type?.trim()
                  ? `Client ref (${job.client_reference_type})`
                  : 'Client ref'
              }
              value={job.client_reference_no}
            />
            <OptionalFresaField
              label="Agent"
              value={agentLabel !== '—' ? agentLabel : undefined}
            />
            <OptionalFresaField
              label="Salesperson"
              value={salespersonLabel !== '—' ? salespersonLabel : undefined}
            />
            <OptionalFresaField label="HS code" value={job.hs_code} />
            <OptionalFresaField label="Pieces" value={job.pieces} />
            <OptionalFresaField label="Gross weight" value={job.gross_weight} />
            <OptionalFresaField label="Chargeable weight" value={job.chargeable_weight} />
            <OptionalFresaField label="Volume (CBM)" value={job.volume_cbm} />
            <OptionalFresaField label="Container count" value={job.container_count} />
            <OptionalFresaField
              label="Dangerous goods"
              value={
                job.is_dg
                  ? `Yes${job.dg_class ? ` (${job.dg_class})` : ''}`
                  : undefined
              }
            />
            <OptionalFresaField
              label="Airline"
              value={airlineLabel !== '—' ? airlineLabel : undefined}
            />
            <OptionalFresaField label="HAWB" value={job.air_details?.hawb_number} />
            <OptionalFresaField label="MAWB" value={job.air_details?.mawb_number} />
            <OptionalFresaField label="Flight" value={job.air_details?.flight_number} />
            <OptionalFresaField
              label="Shipping line"
              value={shippingLineLabel !== '—' ? shippingLineLabel : undefined}
            />
            <OptionalFresaField
              label="Vessel"
              value={vesselLabel !== '—' ? vesselLabel : undefined}
            />
            <OptionalFresaField
              label="Voyage"
              value={
                job.sea_fcl_details?.voyage_number || job.sea_lcl_details?.voyage_number
              }
            />
            <OptionalFresaField
              label="HBL"
              value={job.sea_fcl_details?.hbl_number || job.sea_lcl_details?.hbl_number}
            />
            <OptionalFresaField
              label="MBL"
              value={job.sea_fcl_details?.mbl_number || job.sea_lcl_details?.mbl_number}
            />
            <OptionalFresaField label="BL" value={job.bl_number} />
            <OptionalFresaField label="Container" value={job.primary_container_number} />
            <OptionalFresaField label="Container status" value={job.primary_container_status} />
            <OptionalFresaField label="Rotation" value={job.rotation_number} />
            <OptionalFresaField
              label="EDI company code"
              value={job.edi_company_code || job.company_code}
            />
            <OptionalFresaField
              label="Carrier booking ref"
              value={
                job.sea_fcl_details?.carrier_booking_ref ||
                job.sea_lcl_details?.carrier_booking_ref
              }
            />
            <OptionalFresaField label="Customer remarks" value={job.customer_remarks} />
            <OptionalFresaField label="Notes" value={job.notes} />
            <OptionalFresaField label="Job date" value={formatDetailDate(job.job_date) || job.job_date} />
            <OptionalFresaField label="Service scope" value={job.service_scope} />
            <OptionalFresaField label="Cargo category" value={job.cargo_category} />
            <OptionalFresaField label="Origin door" value={job.origin_door_address} />
            <OptionalFresaField label="Dest door" value={job.dest_door_address} />
          </div>
          )
        }
        afterDetail={
          handoffLimited ? null : (
          <>
            <JobD2dDetailsPanel job={job} />
            {!job.parent_job_id &&
            (String(job.job_type || '') === 'SEA_CONSOLIDATION' ||
              String(job.job_type || '') === 'SEA_LCL_EXPORT' ||
              String(job.job_type || '') === 'SEA_LCL_IMPORT' ||
              segment === 'consolidation' ||
              houseJobs.length > 0) ? (
              <JobConsolidationChildrenPanel
                master={job}
                houseJobs={houseJobs}
                onOpenHouse={(houseId) => navigate(`${prefix}/${houseId}`)}
              />
            ) : null}
            {job.draft_bl_customer_comment?.trim() ? (
              <div
                className="rounded-sm border px-3 py-2.5 text-sm"
                style={{
                  borderColor: '#FCD34D',
                  background: '#FFFBEB',
                  color: '#92400E',
                }}
                role="status"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide">
                  Customer draft BL comment
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words font-medium text-[#0f172a]">
                  {job.draft_bl_customer_comment.trim()}
                </p>
                <p className="mt-1 text-[11px] text-[#78716C]">
                  From portal Request draft BL — also under Actions →{' '}
                  {jobActionPanelLabel('bl', job.job_type)}.
                </p>
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <FclContinuumRail steps={continuumSteps} />
              <FavouriteToggle
                kind="job"
                targetKey={job.id}
                label={jobDisplayNumber(job)}
              />
            </div>
            {(job.status === 'ON_HOLD' ||
              job.hold_reason ||
              job.held_at ||
              job.resume_reason ||
              job.resumed_at) && (
              <div className="rounded-sm border border-amber-200 bg-amber-50/90 px-3 py-2 text-[13px] text-[#334155]">
                <p className="mb-1 font-semibold text-amber-950">
                  {job.status === 'ON_HOLD' ? 'On hold' : 'Hold history'}
                </p>
                <dl className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                  {job.hold_reason ? (
                    <div>
                      <dt className="text-[11px] uppercase tracking-wide text-[#64748b]">
                        Hold reason
                      </dt>
                      <dd>{job.hold_reason}</dd>
                    </div>
                  ) : null}
                  {job.held_at ? (
                    <div>
                      <dt className="text-[11px] uppercase tracking-wide text-[#64748b]">
                        Held at
                      </dt>
                      <dd>
                        {(() => {
                          const t = Date.parse(job.held_at);
                          return Number.isFinite(t)
                            ? new Date(t).toLocaleString()
                            : job.held_at;
                        })()}
                      </dd>
                    </div>
                  ) : null}
                  {job.expected_release_at ? (
                    <div>
                      <dt className="text-[11px] uppercase tracking-wide text-[#64748b]">
                        Expected release
                      </dt>
                      <dd>{job.expected_release_at}</dd>
                    </div>
                  ) : null}
                  {job.resume_reason ? (
                    <div>
                      <dt className="text-[11px] uppercase tracking-wide text-[#64748b]">
                        Resume reason
                      </dt>
                      <dd>{job.resume_reason}</dd>
                    </div>
                  ) : null}
                  {job.resumed_at ? (
                    <div>
                      <dt className="text-[11px] uppercase tracking-wide text-[#64748b]">
                        Resumed at
                      </dt>
                      <dd>{job.resumed_at}</dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            )}
            {(job.status === 'CLOSED' ||
              job.status === 'CANCELLED' ||
              job.close_reason ||
              job.cancel_reason) && (
              <div className="rounded-sm border border-[var(--fresa-border,#C9D3DF)] bg-[var(--fresa-page-bg,#F4F6F9)] px-3 py-2 text-[13px] text-[var(--color-neutral-800)]">
                <p className="mb-1 font-semibold text-[var(--fresa-header-text,#0A2942)]">
                  {job.status === 'CANCELLED' || job.cancel_reason
                    ? 'Cancellation'
                    : 'Closure'}
                </p>
                <dl className="grid gap-1 sm:grid-cols-2">
                  {(job.close_reason || job.cancel_reason) && (
                    <div>
                      <dt className="text-[11px] uppercase tracking-wide text-[var(--color-neutral-500)]">
                        Reason
                      </dt>
                      <dd>{job.cancel_reason || job.close_reason}</dd>
                    </div>
                  )}
                  {(job.closed_at || job.cancelled_at) && (
                    <div>
                      <dt className="text-[11px] uppercase tracking-wide text-[var(--color-neutral-500)]">
                        At
                      </dt>
                      <dd>
                        {(() => {
                          const raw = job.cancelled_at || job.closed_at || '';
                          const t = Date.parse(raw);
                          return Number.isFinite(t) ? new Date(t).toLocaleString() : raw;
                        })()}
                      </dd>
                    </div>
                  )}
                </dl>
                {staffLocked ? (
                  <p className="mt-2 text-[12px] text-[var(--color-neutral-600)]">
                    Staff edits are locked. Work resumes only after Tenant Admin approves a
                    reopen request.
                  </p>
                ) : null}
              </div>
            )}
            <div className="rounded-sm bg-white px-3 py-2 text-[13px]">
              <span className="font-semibold text-[var(--fresa-header-text,#0A2942)]">Related: </span>
              {enquiryHref ? (
                <Link
                  className="mr-3 font-medium text-[var(--fresa-action,#0A2942)] hover:underline"
                  to={enquiryHref}
                >
                  Enquiry{enquiryNumber ? ` ${enquiryNumber}` : ''}
                </Link>
              ) : null}
              {quotationHref ? (
                <Link
                  className="mr-3 font-medium text-[var(--fresa-action,#0A2942)] hover:underline"
                  to={quotationHref}
                >
                  Quotation{quotationNumber ? ` ${quotationNumber}` : ''}
                </Link>
              ) : null}
              {shipmentHref ? (
                <Link
                  className="mr-3 font-medium text-[var(--fresa-action,#0A2942)] hover:underline"
                  to={shipmentHref}
                >
                  Shipment{shipmentNumber ? ` ${shipmentNumber}` : ''}
                </Link>
              ) : null}
              <span className="text-[#64748b]"> · {job.job_type?.replaceAll('_', ' ')}</span>
            </div>
          </>
          )
        }
        toolbar={
          <>
            {canChangeStatus ? (
              <Button
                size="sm"
                type="button"
                variant="warning"
                leftIcon={<RefreshCw />}
                disabled={pending || actions.changeStatus.isPending}
                onClick={() => {
                  setChangeStatusValue(
                    job.status_code || job.status || 'BOOKING_CONFIRMED',
                  );
                  setChangeStatusReason('');
                  setPassBranchId('');
                  setPassBranchName('');
                  setPassUserId('');
                  setPassUserName('');
                  setChangeStatusOpen(true);
                }}
              >
                Change Status
              </Button>
            ) : null}
            {canStop ? (
              <Button
                size="sm"
                type="button"
                variant="warning"
                leftIcon={<PauseCircle />}
                disabled={pending || actions.stop.isPending}
                onClick={() => {
                  setStopReason('');
                  {
                    const now = new Date();
                    const pad = (n: number) => String(n).padStart(2, '0');
                    setStopHeldAt(
                      `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`,
                    );
                  }
                  setStopExpectedRelease('');
                  setStopConfirmed(false);
                  setStopOpen(true);
                }}
              >
                Hold job
              </Button>
            ) : null}
            {canResume ? (
              <>
                <Button
                  size="sm"
                  type="button"
                  variant="secondary"
                  leftIcon={<Pencil />}
                  disabled={pending || actions.patchHold.isPending}
                  onClick={() => {
                    setEditHoldReason(job.hold_reason ?? '');
                    {
                      const raw = job.held_at;
                      if (raw?.trim()) {
                        const d = new Date(raw);
                        if (!Number.isNaN(d.getTime())) {
                          const pad = (n: number) => String(n).padStart(2, '0');
                          setEditHoldHeldAt(
                            `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`,
                          );
                        } else {
                          setEditHoldHeldAt('');
                        }
                      } else {
                        setEditHoldHeldAt('');
                      }
                    }
                    setEditHoldExpectedRelease(
                      job.expected_release_at
                        ? job.expected_release_at.slice(0, 10)
                        : '',
                    );
                    setEditHoldOpen(true);
                  }}
                >
                  Edit hold
                </Button>
                <Button
                  size="sm"
                  type="button"
                  variant="report"
                  leftIcon={<PlayCircle />}
                  disabled={pending || actions.resume.isPending}
                  onClick={() => {
                    setResumeReason('');
                    setResumeOpen(true);
                  }}
                >
                  Resume job
                </Button>
              </>
            ) : null}
            {canDirectReopen ? (
              <Button
                size="sm"
                type="button"
                variant="report"
                leftIcon={<RotateCcw />}
                disabled={pending || actions.reopen.isPending}
                onClick={() => {
                  setRequestReopenMode(false);
                  setReopenStatus('IN_PROGRESS');
                  setReopenReason('');
                  setReopenOpen(true);
                }}
              >
                Reopen
              </Button>
            ) : null}
            {canRequestReopen ? (
              <Button
                size="sm"
                type="button"
                variant="report"
                leftIcon={<RotateCcw />}
                disabled={pending || actions.createReopenRequest.isPending}
                onClick={() => {
                  setRequestReopenMode(true);
                  setReopenStatus('IN_PROGRESS');
                  setReopenReason('');
                  setReopenOpen(true);
                }}
              >
                Request reopen
              </Button>
            ) : null}
            {isTenantAdmin && !handoffLimited ? (
              <Button
                size="sm"
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => navigate('/jobs/reopen-requests')}
              >
                Reopen inbox
              </Button>
            ) : null}
            {canEditClosedDelivery ? (
              <Button
                size="sm"
                type="button"
                variant="create"
                leftIcon={<Pencil />}
                disabled={pending || actions.patchClosedOverrides.isPending}
                onClick={() => {
                  setClosedDeliveryDate('');
                  setClosedDoRemarks('');
                  setClosedReturnToTerminal('');
                  setClosedLoadOnboard('');
                  setClosedCommodityNote('');
                  setClosedOverrideReason('');
                  setClosedOverridesOpen(true);
                }}
              >
                Closed overrides
              </Button>
            ) : null}
            {!hardClosed && !handoffLimited ? (
              <Button
                size="sm"
                type="button"
                variant="report"
                leftIcon={<Radio />}
                disabled={pending}
                onClick={() => setEdiOpen(true)}
              >
                Generate EDI
              </Button>
            ) : null}
            {canTracking ? (
              <Button
                size="sm"
                type="button"
                variant="report"
                leftIcon={<MapPin />}
                disabled={pending}
                onClick={openTrackTrace}
              >
                Track & Trace
              </Button>
            ) : null}
            {!handoffLimited &&
              (job.path_hints?.includes('job_not_invoiced_do') ||
                job.path_hints?.includes('job_finance_report') ||
                !job.path_hints?.length) && (
              <Button
                size="sm"
                type="button"
                variant="report"
                leftIcon={<FileText />}
                onClick={() => navigate('/operations/reports')}
              >
                Ops reports
              </Button>
            )}
            {canComplete ? (
              <Button
                size="sm"
                type="button"
                variant="success"
                leftIcon={<CheckCircle2 />}
                disabled={pending || actions.changeStatus.isPending}
                onClick={() => requestConfirm('complete', job)}
              >
                Complete job
              </Button>
            ) : null}
            {canClose ? (
              <Button
                size="sm"
                type="button"
                variant="secondary"
                disabled={pending || actions.close.isPending}
                onClick={() => requestConfirm('close', job)}
              >
                Close job
              </Button>
            ) : null}
            {canCancel ? (
              <Button
                size="sm"
                type="button"
                variant="danger"
                leftIcon={<X />}
                disabled={pending || actions.cancel.isPending}
                onClick={() => requestConfirm('cancel', job)}
              >
                Cancel job
              </Button>
            ) : null}
            {canCopy ? (
              <Button
                size="sm"
                type="button"
                variant="success"
                leftIcon={<Copy />}
                disabled={pending || actions.copy.isPending}
                onClick={() =>
                  void run(async () => {
                    const copied = await actions.copy.mutateAsync();
                    if (copied?.id && isUuid(copied.id)) {
                      navigate(jobDetailPath(copied));
                    }
                    return copied;
                  }, 'Job copied.')
                }
              >
                Copy
              </Button>
            ) : null}
            {canDelete ? (
              <Button
                size="sm"
                type="button"
                variant="danger"
                leftIcon={<Trash2 />}
                disabled={pending}
                onClick={() => requestConfirm('delete', job)}
              >
                Delete
              </Button>
            ) : null}
            {actionPanels.map((key) => (
              <Button
                key={key}
                size="sm"
                type="button"
                variant="secondary"
                style={{
                  ...JOB_ACTION_BUTTON_STYLE[key],
                  borderWidth: 1,
                  borderStyle: 'solid',
                }}
                onClick={() => setActionPanel(key)}
              >
                {key === 'house'
                  ? `Child shipments (${houseJobs.length})`
                  : jobActionPanelLabel(key, job.job_type)}
              </Button>
            ))}
          </>
        }
      />

      <JobStaffLockedModal
        open={staffLockedNoticeOpen && staffLocked}
        job={job}
        onClose={() => setStaffLockedNoticeOpen(false)}
      />

      {actionPanel ? (
        <Modal
          open
          size="xl"
          title={
            actionPanel === 'house'
              ? `Child shipments (${houseJobs.length})`
              : jobActionPanelLabel(actionPanel, job.job_type)
          }
          onClose={() => setActionPanel(null)}
          footer={
            <Button type="button" size="sm" variant="secondary" onClick={() => setActionPanel(null)}>
              Close
            </Button>
          }
        >
          <JobActionPanelContent
            panel={actionPanel}
            job={job}
            jobId={id}
            houseJobs={houseJobs}
            highlightInvoiceId={highlightInvoiceId}
            lifecycleLinks={{
              enquiryId: resolvedEnquiryId,
              quotationId: resolvedQuotationId,
              shipmentId: resolvedShipmentId,
              jobId: job.id,
            }}
            onOpenHouse={(houseId) => {
              setActionPanel(null);
              navigate(`${prefix}/${houseId}`);
            }}
          />
        </Modal>
      ) : null}

      {confirm && (
        <JobConfirmModal
          open
          action={confirm.action}
          job={confirm.job}
          isPending={pending}
          allowForceClose={isOpsUnrestrictedUser(user)}
          onClose={closeConfirm}
          onResolveBlocker={(hint) => {
            closeConfirm();
            const params = new URLSearchParams(location.search);
            if (hint === 'costing') {
              params.set('tab', 'costing');
              navigate(
                { pathname: location.pathname, search: `?${params.toString()}` },
                { replace: true, state: location.state },
              );
              return;
            }
            if (hint === 'vouchers') {
              params.set('tab', 'vouchers');
              navigate(
                { pathname: location.pathname, search: `?${params.toString()}` },
                { replace: true, state: location.state },
              );
              return;
            }
            if (hint === 'shipments') {
              if (resolvedShipmentId) {
                navigate(`/operations/shipments/${resolvedShipmentId}`);
                return;
              }
              navigate('/operations/shipments');
            }
          }}
          onConfirm={(opts) => {
            const reason = opts?.reason?.trim();
            if (confirm.action === 'cancel') {
              return run(
                () => actions.cancel.mutateAsync(reason ? { reason } : undefined),
                'Job cancelled.',
              );
            }
            if (confirm.action === 'complete') {
              return run(
                () => actions.changeStatus.mutateAsync({ status: 'COMPLETED' }),
                'Job marked completed.',
              );
            }
            if (confirm.action === 'close') {
              return run(
                () =>
                  actions.close.mutateAsync({
                    ...(opts?.force ? { force: true } : {}),
                    ...(reason ? { reason } : {}),
                  }),
                opts?.force ? 'Job force-closed.' : 'Job closed.',
              );
            }
            return run(() => actions.remove.mutateAsync(), 'Job deleted.', true);
          }}
        />
      )}

      {changeStatusOpen ? (
        <Modal
          open
          onClose={() => !pending && setChangeStatusOpen(false)}
          title="Change job status"
          footer={
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={() => setChangeStatusOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="warning"
                leftIcon={<RefreshCw />}
                disabled={
                  pending ||
                  !changeStatusValue ||
                  (passToTransport &&
                    (!(passBranchId.trim() || passBranchName.trim()) ||
                      !(passUserId.trim() || passUserName.trim())))
                }
                onClick={() => {
                  const selected = statusCatalog.find(
                    (o) => o.value === changeStatusValue || o.code === changeStatusValue,
                  );
                  const rawStatus = changeStatusValue;
                  // Complete → COMPLETED via change-status (never the close checklist popup).
                  if (isJobCompletedStatusCode(rawStatus, selected?.label)) {
                    setChangeStatusOpen(false);
                    void run(
                      () =>
                        actions.changeStatus.mutateAsync({
                          status: 'COMPLETED',
                          ...(changeStatusReason.trim()
                            ? { reason: changeStatusReason.trim() }
                            : {}),
                        }),
                      'Job marked completed.',
                    );
                    return;
                  }
                  // Closed → POST /close checklist flow (not raw change-status).
                  if (isJobClosedStatusCode(rawStatus)) {
                    setChangeStatusOpen(false);
                    requestConfirm('close', job);
                    return;
                  }
                  if (String(rawStatus).toUpperCase() === 'CANCELLED') {
                    setChangeStatusOpen(false);
                    requestConfirm('cancel', job);
                    return;
                  }
                  void run(async () => {
                    const result = await actions.changeStatus.mutateAsync({
                      status: changeStatusValue,
                      ...(changeStatusReason.trim()
                        ? { reason: changeStatusReason.trim() }
                        : {}),
                      ...(passToTransport
                        ? {
                            ...(passBranchId.trim()
                              ? { branch_id: passBranchId.trim() }
                              : {}),
                            ...(passBranchName.trim()
                              ? { branch_name: passBranchName.trim() }
                              : {}),
                            ...(passUserId.trim()
                              ? { user_id: passUserId.trim() }
                              : {}),
                            ...(passUserName.trim()
                              ? { user_name: passUserName.trim() }
                              : {}),
                            department_name: 'TRANSPORT',
                          }
                        : {}),
                    });
                    setChangeStatusOpen(false);
                    return result;
                  }, passToTransport
                    ? 'Passed to Transport and status updated.'
                    : `Status changed to ${changeStatusValue}.`);
                }}
              >
                {pending
                  ? 'Saving…'
                  : passToTransport
                    ? 'Pass to Transport'
                    : 'Save status'}
              </Button>
            </div>
          }
        >
          <p className="mb-3 text-[13px] text-[#475569]">
            Any catalog status can be set anytime (no transition graph). Warnings may be returned.
            {passToTransport
              ? ' Pass to Transport hands the job to the Transport org department (branch + assignee required), then updates status.'
              : ''}
          </p>
          <label className="mb-3 block text-[13px]">
            <span className="mb-1 block text-[12px] font-medium text-[#334155]">Status</span>
            <div className="flex items-center gap-2">
              <select
                className="h-8 min-w-0 flex-1 rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={changeStatusValue}
                onChange={(e) => {
                  setChangeStatusValue(e.target.value);
                  if (!isPassToTransportStatus(e.target.value)) {
                    setPassBranchId('');
                    setPassBranchName('');
                    setPassUserId('');
                    setPassUserName('');
                  }
                }}
              >
                {statusCatalog.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.group ? `${opt.group}: ${opt.label}` : opt.label}
                    {opt.is_custom ? ' (custom)' : ''}
                  </option>
                ))}
                {!handoffLimited &&
                !statusCatalog.some((o) => isPassToTransportStatus(o.value)) ? (
                  <option value="PASS_TO_TRANSPORT">Pass to Transport</option>
                ) : null}
              </select>
              {canCreateCustomStatus ? (
                <button
                  type="button"
                  title="Add custom status"
                  aria-label="Add custom status"
                  onClick={() => setAddStatusOpen(true)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-[var(--color-primary-600)] text-white hover:bg-[var(--color-primary-700)]"
                >
                  <Plus className="h-4 w-4" aria-hidden />
                </button>
              ) : null}
            </div>
          </label>
          {passToTransport ? (
            <div className="mb-3 grid gap-3 sm:grid-cols-2">
              <label className="block text-[13px]">
                <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                  Branch (required)
                </span>
                <select
                  className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                  value={passBranchId || passBranchName}
                  onChange={(e) => {
                    const v = e.target.value;
                    const fromLookup = (lookupsQuery.data?.branches ?? []).find(
                      (b) => b.id === v || b.name === v,
                    );
                    const fromMaster = branchMasters.find(
                      (b) => String(b.id ?? '') === v || String(b.name ?? '') === v,
                    );
                    if (fromLookup?.id) {
                      setPassBranchId(fromLookup.id);
                      setPassBranchName(fromLookup.name || '');
                    } else if (fromMaster?.id) {
                      setPassBranchId(String(fromMaster.id));
                      setPassBranchName(String(fromMaster.name ?? fromMaster.code ?? ''));
                    } else {
                      setPassBranchId(isUuid(v) ? v : '');
                      setPassBranchName(isUuid(v) ? '' : v);
                    }
                  }}
                >
                  <option value="">Select branch…</option>
                  {(lookupsQuery.data?.branches?.length
                    ? lookupsQuery.data.branches
                    : branchMasters.map((b) => ({
                        id: String(b.id ?? ''),
                        name: String(b.name ?? b.code ?? ''),
                      }))
                  ).map((b) => (
                    <option key={b.id || b.name} value={b.id || b.name}>
                      {b.name || b.id}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-[13px]">
                <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                  Assignee (required)
                </span>
                <select
                  className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                  value={passUserId || passUserName}
                  onChange={(e) => {
                    const v = e.target.value;
                    const fromLookup = (
                      lookupsQuery.data?.employees ??
                      lookupsQuery.data?.salespeople ??
                      []
                    ).find((u) => u.id === v || u.name === v || u.email === v);
                    if (fromLookup?.id) {
                      setPassUserId(fromLookup.id);
                      setPassUserName(fromLookup.name || fromLookup.email || '');
                    } else {
                      setPassUserId(isUuid(v) ? v : '');
                      setPassUserName(isUuid(v) ? '' : v);
                    }
                  }}
                >
                  <option value="">Select user…</option>
                  {(
                    lookupsQuery.data?.employees?.length
                      ? lookupsQuery.data.employees
                      : (lookupsQuery.data?.salespeople ?? [])
                  ).map((u) => (
                    <option key={u.id || u.name} value={u.id || u.name}>
                      {u.name || u.email || u.id}
                      {u.email && u.name && u.email !== u.name
                        ? ` (${u.email})`
                        : ''}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}
          <label className="block text-[13px]">
            <span className="mb-1 block text-[12px] font-medium text-[#334155]">Reason (optional)</span>
            <input
              className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
              value={changeStatusReason}
              onChange={(e) => setChangeStatusReason(e.target.value)}
              maxLength={500}
            />
          </label>
        </Modal>
      ) : null}

      <AddStatusCatalogModal
        open={addStatusOpen}
        nested
        entity="jobs"
        applyEntityId={job.id}
        onClose={() => setAddStatusOpen(false)}
        onCreated={(code) => {
          setChangeStatusValue(code);
          void statusOptionsQuery.refetch();
        }}
      />

      {closedOverridesOpen ? (
        <Modal
          open
          onClose={() => !pending && setClosedOverridesOpen(false)}
          title="Closed job overrides"
          footer={
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={() => setClosedOverridesOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="edit"
                disabled={pending}
                onClick={() =>
                  void run(async () => {
                    await actions.patchClosedOverrides.mutateAsync({
                      ...(closedDeliveryDate.trim()
                        ? { delivery_date: closedDeliveryDate.trim() }
                        : {}),
                      ...(closedDoRemarks.trim()
                        ? { do_remarks: closedDoRemarks.trim() }
                        : {}),
                      ...(closedReturnToTerminal.trim()
                        ? { return_to_terminal: closedReturnToTerminal.trim() }
                        : {}),
                      ...(closedLoadOnboard.trim()
                        ? { load_onboard: closedLoadOnboard.trim() }
                        : {}),
                      ...(closedCommodityNote.trim()
                        ? { commodity_note: closedCommodityNote.trim() }
                        : {}),
                      ...(closedOverrideReason.trim()
                        ? { reason: closedOverrideReason.trim() }
                        : {}),
                    });
                    setClosedOverridesOpen(false);
                  }, 'Closed overrides saved.')
                }
              >
                {pending ? 'Saving…' : 'Save overrides'}
              </Button>
            </div>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-[13px]">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                Delivery date
              </span>
              <input
                type="date"
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={closedDeliveryDate}
                onChange={(e) => setClosedDeliveryDate(e.target.value)}
              />
            </label>
            <label className="block text-[13px] sm:col-span-2">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">DO remarks</span>
              <input
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={closedDoRemarks}
                onChange={(e) => setClosedDoRemarks(e.target.value)}
              />
            </label>
            <label className="block text-[13px]">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                Return to terminal
              </span>
              <input
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={closedReturnToTerminal}
                onChange={(e) => setClosedReturnToTerminal(e.target.value)}
              />
            </label>
            <label className="block text-[13px]">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">Load onboard</span>
              <input
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={closedLoadOnboard}
                onChange={(e) => setClosedLoadOnboard(e.target.value)}
              />
            </label>
            <label className="block text-[13px] sm:col-span-2">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                Commodity note
              </span>
              <input
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={closedCommodityNote}
                onChange={(e) => setClosedCommodityNote(e.target.value)}
              />
            </label>
            <label className="block text-[13px] sm:col-span-2">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                Reason (optional)
              </span>
              <input
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={closedOverrideReason}
                onChange={(e) => setClosedOverrideReason(e.target.value)}
                maxLength={500}
              />
            </label>
          </div>
        </Modal>
      ) : null}

      {reopenOpen ? (
        <Modal
          open
          onClose={() => !pending && setReopenOpen(false)}
          title={requestReopenMode ? 'Request job reopen' : 'Reopen job'}
          footer={
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={() => setReopenOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="report"
                leftIcon={<RotateCcw />}
                disabled={
                  pending ||
                  (requestReopenMode && reopenReason.trim().length < 3)
                }
                onClick={() =>
                  void run(async () => {
                    if (requestReopenMode) {
                      await actions.createReopenRequest.mutateAsync({
                        reason: reopenReason.trim(),
                        target_status: reopenStatus || 'IN_PROGRESS',
                      });
                      setReopenOpen(false);
                      return;
                    }
                    await actions.reopen.mutateAsync({
                      status: reopenStatus,
                      ...(reopenReason.trim() ? { reason: reopenReason.trim() } : {}),
                    });
                    setReopenOpen(false);
                  }, requestReopenMode
                    ? 'Reopen request submitted — waiting for Tenant Admin approval.'
                    : 'Job reopened.')
                }
              >
                {pending
                  ? requestReopenMode
                    ? 'Submitting…'
                    : 'Reopening…'
                  : requestReopenMode
                    ? 'Submit request'
                    : 'Reopen'}
              </Button>
            </div>
          }
        >
          {requestReopenMode ? (
            <p className="mb-3 text-[13px] text-[#475569]">
              Job is locked while closed. A Tenant Admin must approve before edits are allowed
              again. Branch Managers cannot approve reopen requests.
            </p>
          ) : null}
          <label className="mb-3 block text-[13px]">
            <span className="mb-1 block text-[12px] font-medium text-[#334155]">Target status</span>
            <select
              className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
              value={reopenStatus}
              onChange={(e) => setReopenStatus(e.target.value)}
            >
              {statusCatalog
                .filter(
                  (o) =>
                    !['COMPLETED', 'CLOSED', 'CANCELLED', 'DELIVERED'].includes(o.value),
                )
                .map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
            </select>
          </label>
          <label className="block text-[13px]">
            <span className="mb-1 block text-[12px] font-medium text-[#334155]">
              {requestReopenMode ? 'Reason (required)' : 'Reason (optional)'}
            </span>
            <input
              className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              maxLength={requestReopenMode ? 2000 : 500}
              required={requestReopenMode}
            />
          </label>
        </Modal>
      ) : null}

      {stopOpen ? (
        <Modal
          open
          onClose={() => !pending && setStopOpen(false)}
          title="Hold job"
          footer={
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={() => setStopOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="edit"
                leftIcon={<PauseCircle />}
                disabled={pending || !stopReason.trim() || !stopConfirmed}
                onClick={() =>
                  void run(async () => {
                    const reason = stopReason.trim();
                    const heldAtIso = (() => {
                      const raw = stopHeldAt.trim();
                      if (!raw) return undefined;
                      const d = new Date(raw);
                      return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
                    })();
                    await actions.stop.mutateAsync({
                      reason,
                      ...(heldAtIso ? { held_at: heldAtIso } : {}),
                      ...(stopExpectedRelease.trim()
                        ? { expected_release_at: stopExpectedRelease.trim() }
                        : {}),
                    });
                    setStopOpen(false);
                  }, 'Job put on hold.')
                }
              >
                {pending ? 'Holding…' : 'Confirm hold'}
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            <label className="block text-[13px]">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                Hold reason *
              </span>
              <input
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={stopReason}
                onChange={(e) => setStopReason(e.target.value)}
                maxLength={500}
                required
              />
            </label>
            <label className="block text-[13px]">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                Held at
              </span>
              <input
                type="datetime-local"
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={stopHeldAt}
                onChange={(e) => setStopHeldAt(e.target.value)}
              />
            </label>
            <label className="block text-[13px]">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                Expected release date
              </span>
              <input
                type="date"
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={stopExpectedRelease}
                onChange={(e) => setStopExpectedRelease(e.target.value)}
              />
            </label>
            <label className="flex items-start gap-2 text-[13px] text-[#334155]">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={stopConfirmed}
                onChange={(e) => setStopConfirmed(e.target.checked)}
              />
              <span>
                I confirm putting this job on hold. Status will change to ON_HOLD until resumed.
              </span>
            </label>
          </div>
        </Modal>
      ) : null}

      {editHoldOpen ? (
        <Modal
          open
          onClose={() => !pending && setEditHoldOpen(false)}
          title="Edit hold"
          footer={
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={() => setEditHoldOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="edit"
                leftIcon={<Pencil />}
                disabled={pending || actions.patchHold.isPending}
                onClick={() =>
                  void run(async () => {
                    const heldAtIso = (() => {
                      const raw = editHoldHeldAt.trim();
                      if (!raw) return null;
                      const d = new Date(raw);
                      return Number.isNaN(d.getTime()) ? null : d.toISOString();
                    })();
                    await actions.patchHold.mutateAsync({
                      reason: editHoldReason.trim() || undefined,
                      held_at: heldAtIso,
                      expected_release_at: editHoldExpectedRelease.trim() || null,
                    });
                    setEditHoldOpen(false);
                  }, 'Hold details updated.')
                }
              >
                {pending ? 'Saving…' : 'Save hold'}
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            <label className="block text-[13px]">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                Hold reason
              </span>
              <input
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={editHoldReason}
                onChange={(e) => setEditHoldReason(e.target.value)}
                maxLength={500}
              />
            </label>
            <label className="block text-[13px]">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                Held at
              </span>
              <input
                type="datetime-local"
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={editHoldHeldAt}
                onChange={(e) => setEditHoldHeldAt(e.target.value)}
              />
            </label>
            <label className="block text-[13px]">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                Expected release date
              </span>
              <input
                type="date"
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={editHoldExpectedRelease}
                onChange={(e) => setEditHoldExpectedRelease(e.target.value)}
              />
            </label>
          </div>
        </Modal>
      ) : null}

      {resumeOpen ? (
        <Modal
          open
          onClose={() => !pending && setResumeOpen(false)}
          title="Resume job"
          footer={
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={() => setResumeOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="create"
                leftIcon={<PlayCircle />}
                disabled={pending || !resumeReason.trim()}
                onClick={() =>
                  void run(async () => {
                    await actions.resume.mutateAsync({
                      resume_reason: resumeReason.trim(),
                      status: 'IN_PROGRESS',
                    });
                    setResumeOpen(false);
                  }, 'Job resumed.')
                }
              >
                {pending ? 'Resuming…' : 'Resume'}
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            {(job.hold_reason || job.held_at || job.expected_release_at) && (
              <div className="rounded-sm border border-amber-200 bg-amber-50/80 px-3 py-2 text-[13px] text-[#334155]">
                <p className="font-medium text-amber-900">Current hold</p>
                {job.hold_reason ? <p>Reason: {job.hold_reason}</p> : null}
                {job.held_at ? <p>Held at: {job.held_at}</p> : null}
                {job.expected_release_at ? (
                  <p>Expected release: {job.expected_release_at}</p>
                ) : null}
              </div>
            )}
            <label className="block text-[13px]">
              <span className="mb-1 block text-[12px] font-medium text-[#334155]">
                Resume reason *
              </span>
              <input
                className="h-8 w-full rounded-sm border border-[var(--fresa-border,#C9D3DF)] px-2.5 text-[13px]"
                value={resumeReason}
                onChange={(e) => setResumeReason(e.target.value)}
                maxLength={500}
                required
              />
            </label>
            <p className="text-[12px] text-[#64748b]">
              Job status will return to IN_PROGRESS (or the previous open status per backend rules).
            </p>
          </div>
        </Modal>
      ) : null}

      {ediOpen ? (
        <Modal
          open
          onClose={() =>
            !actions.generateJobEdi.isPending &&
            !actions.downloadJobEdiSubmission.isPending &&
            setEdiOpen(false)
          }
          title="Generate EDI"
          size="lg"
          footer={
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setEdiOpen(false)}
              >
                Close
              </Button>
            </div>
          }
        >
          <GenerateEdiPanel
            typesRaw={jobEdiTypesQuery.data}
            typesLoading={jobEdiTypesQuery.isLoading}
            submissionsRaw={jobEdiSubmissionsQuery.data}
            submissionsLoading={jobEdiSubmissionsQuery.isLoading}
            generatePending={actions.generateJobEdi.isPending}
            downloadPending={actions.downloadJobEdiSubmission.isPending}
            initialCompanyCodes={[
              job.edi_company_code,
              job.company_code,
            ].filter((c): c is string => Boolean(c?.trim()))}
            onGenerate={(dto) => actions.generateJobEdi.mutateAsync(dto)}
            onDownload={(submissionId) =>
              actions.downloadJobEdiSubmission.mutateAsync(submissionId)
            }
            onChanged={() => {
              void jobEdiSubmissionsQuery.refetch();
              void refetch();
            }}
          />
        </Modal>
      ) : null}
    </>
  );
}
