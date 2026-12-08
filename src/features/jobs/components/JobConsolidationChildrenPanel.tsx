import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Link2, Plus, RefreshCw, Unlink } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { erpForm } from '@/lib/erpForm';
import { erpTable } from '@/lib/erpTypography';
import { cn } from '@/lib/utils';
import { isUuid } from '@/lib/isUuid';
import {
  jobClient,
  shipmentStatusLabel,
} from '@/features/auth/dashboard/utils/dashboardFormat';
import { jobKeys, useJobs } from '../hooks/useJobs';
import { jobService } from '../services/job.service';
import type { Job } from '../types/job.types';
import type { JobType } from '../constants/job.constants';
import { jobDetailPath, jobDisplayNumber, jobRoutePrefix, segmentFromPath } from '../utils/jobRoute';
import { getErrorMessage } from '../utils/getErrorMessage';

/** HBL from the child shipment itself (not the master MBL). */
function childHbl(job: Job): string {
  return (
    job.sea_lcl_details?.hbl_number?.trim() ||
    job.sea_fcl_details?.hbl_number?.trim() ||
    job.bl_number?.trim() ||
    job.air_details?.hawb_number?.trim() ||
    '—'
  );
}

function fmtNum(value?: number | null): string {
  if (value == null || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 });
}

function childWeight(job: Job): string {
  return fmtNum(job.gross_weight ?? job.chargeable_weight);
}

function childCbm(job: Job): string {
  return fmtNum(job.volume_cbm);
}

/** Commercial customer from the child shipment only (never the master). */
function childCustomer(job: Job): string {
  const client = jobClient(job);
  if (client !== '—') return client;
  return (
    job.client_name?.trim() ||
    job.billing_party_name?.trim() ||
    // Create wizard often uses shipper as the commercial party when no CLIENT org is set.
    job.shipper_name?.trim() ||
    '—'
  );
}

/** Shipper from the child shipment. */
function childShipper(job: Job): string {
  return job.shipper_name?.trim() || '—';
}

/** Consignee from the child shipment. */
function childConsignee(job: Job): string {
  return job.consignee_name?.trim() || '—';
}

/**
 * Master consolidation → child shipments table.
 * Each row is an independent house job (own customer, consignee, HBL, cargo, billing).
 */
export function JobConsolidationChildrenPanel({
  master,
  houseJobs,
  onOpenHouse,
  compact = false,
}: {
  master: Job;
  houseJobs: Job[];
  onOpenHouse: (houseJobId: string) => void;
  /** When true, omit outer section chrome (Actions modal). */
  compact?: boolean;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [selectedHouseId, setSelectedHouseId] = useState('');

  const masterId = master.id;
  const childType: JobType =
    String(master.job_type || '').includes('IMPORT') ? 'SEA_LCL_IMPORT' : 'SEA_LCL_EXPORT';

  const attachCandidatesQuery = useJobs(
    {
      job_types: ['SEA_LCL_EXPORT', 'SEA_LCL_IMPORT'],
      page: 1,
      limit: 50,
      order: 'desc',
      skip_client_hydrate: true,
    },
    { enabled: attachOpen && isUuid(masterId) },
  );

  const attachCandidates = useMemo(() => {
    const rows = attachCandidatesQuery.data?.jobs ?? [];
    return rows.filter(
      (j) =>
        j.id !== masterId &&
        !j.parent_job_id &&
        String(j.job_type || '').startsWith('SEA_LCL'),
    );
  }, [attachCandidatesQuery.data?.jobs, masterId]);

  const consolSummaryQuery = useQuery({
    queryKey: [...jobKeys.houseJobs(masterId), 'lcl-consolidation'] as const,
    queryFn: () => jobService.getLclConsolidation(masterId),
    enabled: isUuid(masterId),
    staleTime: 30_000,
  });

  const consolTotals = useMemo(() => {
    const raw = consolSummaryQuery.data;
    const rec =
      raw && typeof raw === 'object' && !Array.isArray(raw)
        ? (raw as Record<string, unknown>)
        : null;
    const nested =
      rec && typeof rec.data === 'object' && rec.data && !Array.isArray(rec.data)
        ? (rec.data as Record<string, unknown>)
        : rec;
    if (!nested) return null;
    const num = (...keys: string[]) => {
      for (const k of keys) {
        const v = nested[k];
        const n = typeof v === 'number' ? v : Number(v);
        if (Number.isFinite(n)) return n;
      }
      return null;
    };
    return {
      weight: num('total_weight', 'totalWeight', 'gross_weight', 'weight'),
      cbm: num('total_cbm', 'totalCbm', 'volume_cbm', 'cbm'),
      pieces: num('total_pieces', 'totalPieces', 'pieces'),
      houses: num('house_count', 'houseCount', 'houses', 'count'),
    };
  }, [consolSummaryQuery.data]);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: jobKeys.houseJobs(masterId) });
    void queryClient.invalidateQueries({ queryKey: jobKeys.detail(masterId) });
    void queryClient.invalidateQueries({ queryKey: jobKeys.all });
  };

  const attachMutation = useMutation({
    mutationFn: (houseJobId: string) =>
      jobService.attachLclHouse(masterId, { house_job_id: houseJobId }),
    onSuccess: () => {
      setAttachOpen(false);
      setSelectedHouseId('');
      setAttachError(null);
      invalidate();
    },
    onError: (err: unknown) => {
      setAttachError(getErrorMessage(err) || 'Attach failed.');
    },
  });

  const detachMutation = useMutation({
    mutationFn: (houseJobId: string) => jobService.detachLclHouse(masterId, houseJobId),
    onSuccess: () => invalidate(),
  });

  const [propagateMsg, setPropagateMsg] = useState<string | null>(null);
  const propagateMutation = useMutation({
    mutationFn: () => jobService.propagateLclShared(masterId),
    onSuccess: () => {
      setPropagateMsg('Shared transport pushed to all child shipments.');
      invalidate();
    },
    onError: (err: unknown) => {
      setPropagateMsg(getErrorMessage(err) || 'Propagate failed.');
    },
  });

  const createChildHref = useMemo(() => {
    const segment =
      segmentFromPath(window.location.pathname) === 'consolidation'
        ? 'consolidation'
        : childType === 'SEA_LCL_IMPORT'
          ? 'sea-import'
          : 'sea-export';
    const prefix = jobRoutePrefix(segment);
    const q = new URLSearchParams({
      job_type: childType,
      parent_job_id: masterId,
    });
    return `${prefix}/new?${q.toString()}`;
  }, [childType, masterId]);

  const body = (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className={erpForm.sectionDesc}>
          Each child keeps its own customer, consignee, HBL, cargo, and billing. New children
          inherit ETA, ETD, ports, and container info from this master. Containers stay mutual —
          add them once here.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<RefreshCw size={14} />}
            disabled={propagateMutation.isPending || houseJobs.length === 0}
            onClick={() => {
              setPropagateMsg(null);
              if (
                window.confirm(
                  'Push master ports, carrier, vessel, and MBL onto all child shipments? HBL, parties, and cargo on children are not overwritten.',
                )
              ) {
                propagateMutation.mutate();
              }
            }}
          >
            {propagateMutation.isPending ? 'Propagating…' : 'Propagate shared'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<Link2 size={14} />}
            onClick={() => {
              setAttachError(null);
              setAttachOpen(true);
            }}
          >
            Attach shipment
          </Button>
          <Button
            type="button"
            size="sm"
            variant="create"
            leftIcon={<Plus size={14} />}
            onClick={() => navigate(createChildHref)}
          >
            Add child shipment
          </Button>
        </div>
      </div>

      {propagateMsg ? (
        <p
          role="status"
          className="mb-3 text-[12px] text-[var(--color-neutral-700)]"
        >
          {propagateMsg}
        </p>
      ) : null}

      {consolTotals &&
      (consolTotals.weight != null ||
        consolTotals.cbm != null ||
        consolTotals.pieces != null ||
        consolTotals.houses != null) ? (
        <div className="mb-3 flex flex-wrap gap-3 rounded-md border border-[var(--fresa-border,#C9D3DF)] bg-[var(--color-neutral-50)] px-3 py-2 text-[12px] text-[var(--color-neutral-700)]">
          {consolTotals.houses != null ? (
            <span>
              Houses: <strong>{fmtNum(consolTotals.houses)}</strong>
            </span>
          ) : null}
          {consolTotals.weight != null ? (
            <span>
              Weight: <strong>{fmtNum(consolTotals.weight)}</strong>
            </span>
          ) : null}
          {consolTotals.cbm != null ? (
            <span>
              CBM: <strong>{fmtNum(consolTotals.cbm)}</strong>
            </span>
          ) : null}
          {consolTotals.pieces != null ? (
            <span>
              Pieces: <strong>{fmtNum(consolTotals.pieces)}</strong>
            </span>
          ) : null}
        </div>
      ) : null}

      {houseJobs.length === 0 ? (
        <p className="rounded-md bg-[var(--color-neutral-50)] px-3 py-6 text-center text-sm text-[var(--color-neutral-500)]">
          No child shipments yet. Add a new house job or attach an existing LCL shipment.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className={cn(erpTable.table, 'min-w-[960px]')}>
            <thead className={erpTable.thead}>
              <tr>
                <th className={erpTable.th}>Shipment</th>
                <th className={erpTable.th}>Customer</th>
                <th className={erpTable.th}>Shipper</th>
                <th className={erpTable.th}>Consignee</th>
                <th className={erpTable.th}>HBL</th>
                <th className={erpTable.th}>Weight</th>
                <th className={erpTable.th}>CBM</th>
                <th className={erpTable.th}>Status</th>
                <th className={erpTable.th} />
              </tr>
            </thead>
            <tbody>
              {houseJobs.map((h) => (
                <tr key={h.id} className={erpTable.row}>
                  <td className={erpTable.td}>
                    <button
                      type="button"
                      className="font-semibold text-[var(--color-neutral-900)] underline-offset-2 hover:underline"
                      onClick={() => onOpenHouse(h.id)}
                    >
                      {jobDisplayNumber(h)}
                    </button>
                  </td>
                  <td className={erpTable.td}>
                    <span className="whitespace-normal break-words text-[var(--color-neutral-800)]">
                      {childCustomer(h)}
                    </span>
                  </td>
                  <td className={erpTable.td}>
                    <span className="whitespace-normal break-words text-[var(--color-neutral-700)]">
                      {childShipper(h)}
                    </span>
                  </td>
                  <td className={erpTable.td}>
                    <span className="whitespace-normal break-words text-[var(--color-neutral-700)]">
                      {childConsignee(h)}
                    </span>
                  </td>
                  <td className={erpTable.td}>{childHbl(h)}</td>
                  <td className={erpTable.td}>{childWeight(h)}</td>
                  <td className={erpTable.td}>{childCbm(h)}</td>
                  <td className={erpTable.td}>{shipmentStatusLabel(h.status)}</td>
                  <td className={erpTable.td}>
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={jobDetailPath(h)}
                        className="text-[12px] font-medium text-[var(--color-neutral-900)] underline-offset-2 hover:underline"
                      >
                        Open
                      </Link>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-danger-700)] hover:underline disabled:opacity-50"
                        disabled={detachMutation.isPending}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Detach ${jobDisplayNumber(h)} from this consolidation? The shipment keeps its own parties and docs.`,
                            )
                          ) {
                            detachMutation.mutate(h.id);
                          }
                        }}
                      >
                        <Unlink size={12} aria-hidden />
                        Detach
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={attachOpen}
        title="Attach child shipment"
        onClose={() => setAttachOpen(false)}
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => setAttachOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="primary"
              disabled={!selectedHouseId || attachMutation.isPending}
              onClick={() => attachMutation.mutate(selectedHouseId)}
            >
              {attachMutation.isPending ? 'Attaching…' : 'Attach'}
            </Button>
          </div>
        }
      >
        <p className="mb-3 text-[13px] text-[var(--color-neutral-600)]">
          Choose an unattached LCL job. It keeps its own customer and consignee under this master.
        </p>
        {attachError ? (
          <p role="alert" className="mb-2 text-[12px] text-[var(--color-danger-700)]">
            {attachError}
          </p>
        ) : null}
        {attachCandidatesQuery.isLoading ? (
          <p className="text-sm text-[var(--color-neutral-500)]">Loading shipments…</p>
        ) : attachCandidates.length === 0 ? (
          <p className="text-sm text-[var(--color-neutral-500)]">
            No unattached LCL jobs found. Create a child shipment instead.
          </p>
        ) : (
          <label className="block space-y-1">
            <span className={erpForm.label}>Shipment</span>
            <select
              className={erpForm.input}
              value={selectedHouseId}
              onChange={(e) => setSelectedHouseId(e.target.value)}
            >
              <option value="">Select…</option>
              {attachCandidates.map((j) => (
                <option key={j.id} value={j.id}>
                  {jobDisplayNumber(j)}
                  {childCustomer(j) !== '—' ? ` · ${childCustomer(j)}` : ''}
                  {j.consignee_name ? ` → ${j.consignee_name}` : ''}
                </option>
              ))}
            </select>
          </label>
        )}
      </Modal>
    </>
  );

  if (compact) return <div>{body}</div>;

  return (
    <section className={erpForm.section}>
      <div className={erpForm.sectionHeader}>Child shipments ({houseJobs.length})</div>
      <div className={erpForm.sectionBody}>{body}</div>
    </section>
  );
}
