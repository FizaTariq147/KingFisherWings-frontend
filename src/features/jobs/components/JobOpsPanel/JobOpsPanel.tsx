import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { NvoccJobWorkflowPanel } from '@/features/nvocc/components/NvoccJobWorkflowPanel';
import { isNvoccJobType } from '@/features/nvocc/hooks/useNvoccJobs';
import { CcJobWorkflowPanel } from '@/features/customs-clearance/components/CcJobWorkflowPanel';
import { isCcJobType } from '@/features/customs-clearance/constants/ccWorkflow';
import { AirJobWorkflowPanel } from '../AirJobWorkflowPanel';
import { ModeBookingFormPanel } from '../ModeBookingFormPanel';
import { RoadLandWorkflowPanel } from '../RoadLandWorkflowPanel';
import { staffBookingFormModeFromJob } from '../../hooks/useStaffBookingForm';
import { isRoadOrLandJobType } from '../../hooks/useRoadLandJob';
import { useJobSubresourceMutations } from '../../hooks/useJobSubresources';
import { useJobContainers, useJobCutoffs, usePatchJobShowAll } from '../../hooks/useJobs';
import { jobService } from '../../services/job.service';
import type { Job } from '../../types/job.types';
import { getErrorMessage } from '../../utils/getErrorMessage';
import type { JobCutoffLane } from '../../utils/normalizeJobCutoffs';

function formatCutoffDate(value?: string | null): string {
  if (!value?.trim()) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function cutoffBadgeVariant(
  status?: string,
): 'success' | 'warning' | 'danger' | 'neutral' {
  const s = String(status || '').toUpperCase();
  if (s === 'GREEN') return 'success';
  if (s === 'AMBER' || s === 'YELLOW') return 'warning';
  if (s === 'RED') return 'danger';
  return 'neutral';
}

function CutoffLaneRow({ label, lane }: { label: string; lane?: JobCutoffLane }) {
  const hours =
    lane?.hoursRemaining != null && Number.isFinite(lane.hoursRemaining)
      ? `${lane.hoursRemaining}h remaining`
      : null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm border-b border-[var(--color-neutral-100)] last:border-0">
      <div className="min-w-0">
        <p className="font-medium text-[var(--color-neutral-800)]">{label}</p>
        <p className="text-xs text-[var(--color-neutral-500)]">
          {formatCutoffDate(lane?.cutoff)}
          {hours ? ` · ${hours}` : ''}
        </p>
      </div>
      <Badge variant={cutoffBadgeVariant(lane?.status)}>{lane?.status || 'NONE'}</Badge>
    </div>
  );
}

interface JobOpsPanelProps {
  job: Job;
}

export function JobOpsPanel({ job }: JobOpsPanelProps) {
  const isSeaFcl =
    job.job_type === 'SEA_FCL_EXPORT' || job.job_type === 'SEA_FCL_IMPORT';
  const isSeaLcl =
    job.job_type === 'SEA_LCL_EXPORT' ||
    job.job_type === 'SEA_LCL_IMPORT' ||
    job.job_type === 'SEA_CONSOLIDATION';
  const isLclExport =
    job.job_type === 'SEA_LCL_EXPORT' || job.job_type === 'SEA_CONSOLIDATION';
  const isLclImport = job.job_type === 'SEA_LCL_IMPORT';
  const isAir = job.job_type === 'AIR_EXPORT' || job.job_type === 'AIR_IMPORT';
  const isNvocc = isNvoccJobType(job.job_type);
  const isCc = isCcJobType(job.job_type);
  const isRoadLand = isRoadOrLandJobType(job.job_type);
  const staffBookingMode = staffBookingFormModeFromJob(job);
  const { data: cutoffs } = useJobCutoffs(job.id, isSeaFcl);
  const { data: containers = [], refetch: refetchContainers } = useJobContainers(
    job.id,
    isSeaFcl,
  );
  const mutations = useJobSubresourceMutations(job.id);
  const patchShowAll = usePatchJobShowAll(job.id);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [hawb, setHawb] = useState(job.air_details?.hawb_number ?? '');
  const [mawb, setMawb] = useState(job.air_details?.mawb_number ?? '');
  const [voyage, setVoyage] = useState(
    job.voyage_number || job.sea_fcl_details?.voyage_number || '',
  );
  const [hbl, setHbl] = useState(job.sea_fcl_details?.hbl_number ?? '');
  const [mbl, setMbl] = useState(job.sea_fcl_details?.mbl_number ?? '');
  const [blNumber, setBlNumber] = useState(job.bl_number ?? '');
  const [vesselName, setVesselName] = useState(
    job.vessel_name || job.sea_fcl_details?.vessel_name || '',
  );
  const [containerNumber, setContainerNumber] = useState(
    job.primary_container_number ?? '',
  );
  const [containerStatus, setContainerStatus] = useState(
    job.primary_container_status ?? '',
  );
  const [rotationNumber, setRotationNumber] = useState(job.rotation_number ?? '');
  const [companyCode, setCompanyCode] = useState(
    job.edi_company_code || job.company_code || '',
  );
  const [lineCode, setLineCode] = useState(job.line_code || job.line_no || '');

  const saveAir = async () => {
    setError(null);
    try {
      await mutations.updateAirDetails.mutateAsync({
        hawb_number: hawb || undefined,
        mawb_number: mawb || undefined,
      });
      setMsg('Air details saved.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const saveSea = async () => {
    setError(null);
    try {
      await mutations.updateSeaFclDetails.mutateAsync({
        voyage_number: voyage || undefined,
        hbl_number: hbl || undefined,
        mbl_number: mbl || undefined,
      });
      await patchShowAll.mutateAsync({
        ...(voyage.trim() ? { voyage_number: voyage.trim() } : {}),
        ...(hbl.trim() ? { hbl_number: hbl.trim() } : {}),
        ...(mbl.trim() ? { mbl_number: mbl.trim() } : {}),
        ...(blNumber.trim() ? { bl_number: blNumber.trim() } : {}),
        ...(vesselName.trim() ? { vessel_name: vesselName.trim() } : {}),
        ...(containerNumber.trim() ? { container_number: containerNumber.trim() } : {}),
        ...(containerStatus.trim() ? { container_status: containerStatus.trim() } : {}),
        ...(rotationNumber.trim() ? { rotation_number: rotationNumber.trim() } : {}),
        ...(companyCode.trim() ? { company_code: companyCode.trim() } : {}),
        ...(lineCode.trim() ? { line_code: lineCode.trim() } : {}),
      });
      setMsg('Sea FCL / ops fields saved.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-[var(--color-danger-600)]">{error}</p>}
      {msg && <p className="text-sm text-[var(--color-success-700)]">{msg}</p>}

      {/* Staff mode booking forms (Sea FCL/LCL, Land, Road Freight, Courier) — live GET/PUT/complete. */}
      {staffBookingMode ? (
        <ModeBookingFormPanel jobId={job.id} mode={staffBookingMode} />
      ) : null}

      {isAir && (
        <>
          <AirJobWorkflowPanel jobId={job.id} jobType={job.job_type} />

          <Card>
            <CardHeader>
              <CardTitle>Air details (quick edit)</CardTitle>
            </CardHeader>
            <div className="px-4 pb-4 grid gap-3 sm:grid-cols-2">
              <Input placeholder="HAWB" value={hawb} onChange={(e) => setHawb(e.target.value)} />
              <Input placeholder="MAWB" value={mawb} onChange={(e) => setMawb(e.target.value)} />
              <Button type="button" onClick={saveAir} disabled={mutations.updateAirDetails.isPending}>
                Save air details
              </Button>
            </div>
          </Card>
        </>
      )}

      {isNvocc ? <NvoccJobWorkflowPanel jobId={job.id} /> : null}

      {isCc ? <CcJobWorkflowPanel jobId={job.id} /> : null}

      {isRoadLand ? <RoadLandWorkflowPanel job={job} /> : null}

      {isSeaLcl ? (
        <Card>
          <CardHeader>
            <CardTitle>LCL consolidation ops</CardTitle>
          </CardHeader>
          <div className="flex flex-wrap gap-2 px-4 pb-4">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={mutations.submitLclSi.isPending}
              onClick={async () => {
                setError(null);
                try {
                  await mutations.submitLclSi.mutateAsync({});
                  setMsg('LCL SI submission recorded.');
                } catch (err) {
                  setError(getErrorMessage(err));
                }
              }}
            >
              Submit LCL SI
            </Button>
            {isLclExport ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    setError(null);
                    try {
                      await jobService.markLclCargoReceivedAtCfs(job.id);
                      setMsg('Cargo received at CFS marked.');
                    } catch (err) {
                      setError(getErrorMessage(err));
                    }
                  }}
                >
                  Cargo at CFS
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    setError(null);
                    try {
                      await jobService.markLclConsolidationStarted(job.id);
                      setMsg('Consolidation started.');
                    } catch (err) {
                      setError(getErrorMessage(err));
                    }
                  }}
                >
                  Consolidation started
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    setError(null);
                    try {
                      await jobService.markLclCfsStuffingCompleted(job.id);
                      setMsg('CFS stuffing completed.');
                    } catch (err) {
                      setError(getErrorMessage(err));
                    }
                  }}
                >
                  CFS stuffing done
                </Button>
              </>
            ) : null}
            {isLclImport ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    setError(null);
                    try {
                      await jobService.markLclCfsDevanningCompleted(job.id);
                      setMsg('CFS devanning completed.');
                    } catch (err) {
                      setError(getErrorMessage(err));
                    }
                  }}
                >
                  CFS devanning done
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    setError(null);
                    try {
                      await jobService.calculateLclCfsStorage(job.id, {});
                      setMsg('CFS storage calculated.');
                    } catch (err) {
                      setError(getErrorMessage(err));
                    }
                  }}
                >
                  Calc CFS storage
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    setError(null);
                    try {
                      await jobService.createLclCfsStorageInvoice(job.id);
                      setMsg('CFS storage invoice (draft) created.');
                    } catch (err) {
                      setError(getErrorMessage(err));
                    }
                  }}
                >
                  CFS storage invoice
                </Button>
              </>
            ) : null}
          </div>
        </Card>
      ) : null}

      {isSeaFcl && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Sea FCL details</CardTitle>
            </CardHeader>
            <div className="px-4 pb-4 grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Voyage"
                value={voyage}
                onChange={(e) => setVoyage(e.target.value)}
              />
              <Input
                placeholder="Vessel name"
                value={vesselName}
                onChange={(e) => setVesselName(e.target.value)}
              />
              <Input placeholder="HBL" value={hbl} onChange={(e) => setHbl(e.target.value)} />
              <Input placeholder="MBL" value={mbl} onChange={(e) => setMbl(e.target.value)} />
              <Input
                placeholder="BL number"
                value={blNumber}
                onChange={(e) => setBlNumber(e.target.value)}
              />
              <Input
                placeholder="Line code"
                value={lineCode}
                onChange={(e) => setLineCode(e.target.value)}
              />
              <Input
                placeholder="Container number"
                value={containerNumber}
                onChange={(e) => setContainerNumber(e.target.value)}
              />
              <Input
                placeholder="Container status"
                value={containerStatus}
                onChange={(e) => setContainerStatus(e.target.value)}
              />
              <Input
                placeholder="Rotation number"
                value={rotationNumber}
                onChange={(e) => setRotationNumber(e.target.value)}
              />
              <Input
                placeholder="EDI company code"
                value={companyCode}
                onChange={(e) => setCompanyCode(e.target.value)}
              />
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <Button
                  type="button"
                  onClick={saveSea}
                  disabled={
                    mutations.updateSeaFclDetails.isPending || patchShowAll.isPending
                  }
                >
                  Save sea details
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={async () => {
                    setError(null);
                    try {
                      await mutations.submitSi.mutateAsync({});
                      setMsg('SI submission recorded.');
                    } catch (err) {
                      setError(getErrorMessage(err));
                    }
                  }}
                >
                  Submit SI
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={async () => {
                    setError(null);
                    try {
                      await mutations.submitVgm.mutateAsync({});
                      setMsg('VGM submission recorded.');
                    } catch (err) {
                      setError(getErrorMessage(err));
                    }
                  }}
                >
                  Submit VGM
                </Button>
              </div>
            </div>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Cutoffs</CardTitle>
            </CardHeader>
            <div className="px-4 pb-4 space-y-1">
              {!cutoffs ? (
                <p className="text-sm text-[var(--color-neutral-400)]">Loading cutoffs…</p>
              ) : (
                <>
                  <CutoffLaneRow label="SI cutoff" lane={cutoffs.si} />
                  <CutoffLaneRow label="VGM cutoff" lane={cutoffs.vgm} />
                  <CutoffLaneRow label="CY cutoff" lane={cutoffs.cy} />
                  {(cutoffs.siSubmittedAt || cutoffs.vgmSubmittedAt || cutoffs.vgmMethod) && (
                    <div className="pt-2 text-xs text-[var(--color-neutral-500)] space-y-1">
                      {cutoffs.siSubmittedAt ? (
                        <p>SI submitted: {formatCutoffDate(cutoffs.siSubmittedAt)}</p>
                      ) : null}
                      {cutoffs.vgmSubmittedAt ? (
                        <p>VGM submitted: {formatCutoffDate(cutoffs.vgmSubmittedAt)}</p>
                      ) : null}
                      {cutoffs.vgmMethod ? <p>VGM method: {cutoffs.vgmMethod}</p> : null}
                    </div>
                  )}
                </>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Containers ({containers.length})</CardTitle>
            </CardHeader>
            <div className="px-4 pb-4 space-y-2 text-sm">
              {containers.length === 0 ? (
                <p className="text-[var(--color-neutral-400)]">No containers.</p>
              ) : (
                containers.map((c) => (
                  <div key={c.id} className="flex justify-between border-b py-1">
                    <span>
                      {c.container_number?.trim() ||
                        c.container_type_name?.trim() ||
                        'Container'}
                    </span>
                    <span className="text-[var(--color-neutral-400)]">
                      {c.status || 'EMPTY'}
                    </span>
                  </div>
                ))
              )}
              <Button type="button" size="sm" variant="secondary" onClick={() => refetchContainers()}>
                Refresh
              </Button>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
