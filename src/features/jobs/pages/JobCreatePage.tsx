import { useCallback, useEffect, useRef, useState } from 'react';
import { appType } from '@/lib/erpTypography';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { PageBackLink } from '@/components/ui/PageBackLink';
import { useAuthStore } from '@/store/authStore';
import { JobForm } from '../components/JobForm';
import { DoorToDoorAirForm, DoorToDoorSeaForm } from '../components/door-to-door';
import type { JobDraftChargeLine } from '../components/job-wizard';
import {
  JOB_SEGMENTS,
  JOB_TYPES,
  type JobSegmentKey,
  type JobType,
} from '../constants/job.constants';
import { JOB_CREATE_WIZARD_STEPS } from '../constants/jobWizard.constants';
import { useCreateWritableJobTypes } from '../hooks/useCreateWritableJobTypes';
import { jobKeys, useCreateJob, useJob } from '../hooks/useJobs';
import { jobService } from '../services/job.service';
import { jobCreateDraftService } from '../services/jobCreateDraft.service';
import type { CreateJobDto, CreateJobFormValues } from '../types/job.types';
import type {
  JobCreateDraft,
  JobCreateDraftLocalBackup,
  JobCreateDraftPayload,
  UpsertJobCreateDraftDto,
} from '../types/jobCreateDraft.types';
import type { JobWizardCostingPayload } from '../types/jobWizardCosting.types';
import { pickDefaultJobType } from '../utils/filterJobTypesByStaffAccess';
import {
  clearPendingJobCreateDraft,
  rememberPendingJobCreateDraft,
} from '../utils/flushJobCreateDraft';
import {
  clearJobCreateDraftLocal,
  readJobCreateDraftLocal,
  writeJobCreateDraftLocal,
} from '../utils/jobCreateDraftStorage';
import { jobDetailPath, jobRoutePrefix, segmentFromPath } from '../utils/jobRoute';
import {
  mergeMasterPrefill,
  prefillChildFromMaster,
} from '../utils/prefillChildFromMaster';
import { persistJobWizardCosting } from '../utils/persistJobWizardCosting';
import { getErrorMessage } from '../utils/getErrorMessage';
import { isUuid } from '@/lib/isUuid';

const DRAFT_SAVE_DEBOUNCE_MS = 800;

function defaultTypeForSegment(segment: JobSegmentKey | null): JobType {
  if (!segment) return 'AIR_EXPORT';
  return JOB_SEGMENTS[segment].defaultCreateType;
}

function parseJobTypeParam(raw: string | null): JobType | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  return (JOB_TYPES as readonly string[]).includes(upper) ? (upper as JobType) : null;
}

function clampStep(step: number | undefined): number {
  const n = typeof step === 'number' && Number.isFinite(step) ? Math.floor(step) : 0;
  return Math.max(0, Math.min(n, JOB_CREATE_WIZARD_STEPS.length - 1));
}

function coerceDraftCharges(raw: unknown[] | undefined): JobDraftChargeLine[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const out: JobDraftChargeLine[] = [];
  for (const row of raw) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const localId =
      typeof r.localId === 'string' && r.localId.trim()
        ? r.localId.trim()
        : `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    out.push({ ...(r as object), localId } as JobDraftChargeLine);
  }
  return out;
}

type RestoredDraft = {
  id?: string;
  defaultValues: Partial<CreateJobFormValues>;
  initialStep: number;
  initialDraftCharges: JobDraftChargeLine[];
};

function restoredFromServer(draft: JobCreateDraft): RestoredDraft {
  const payload = draft.payload;
  const values: Partial<CreateJobFormValues> = {
    ...(payload?.values ?? {}),
  };
  if (draft.job_type && !values.job_type) {
    values.job_type = draft.job_type as CreateJobFormValues['job_type'];
  }
  if (draft.branch_id && !values.branch_id) {
    values.branch_id = draft.branch_id;
  }
  return {
    id: draft.id,
    defaultValues: values,
    initialStep: clampStep(payload?.step ?? draft.step),
    initialDraftCharges: coerceDraftCharges(payload?.charges),
  };
}

function restoredFromLocal(backup: JobCreateDraftLocalBackup): RestoredDraft {
  const values: Partial<CreateJobFormValues> = {
    ...(backup.payload.values ?? {}),
  };
  if (backup.job_type && !values.job_type) {
    values.job_type = backup.job_type as CreateJobFormValues['job_type'];
  }
  if (backup.branch_id && !values.branch_id) {
    values.branch_id = backup.branch_id;
  }
  return {
    id: backup.id,
    defaultValues: values,
    initialStep: clampStep(backup.payload.step ?? backup.step),
    initialDraftCharges: coerceDraftCharges(backup.payload.charges),
  };
}

type DraftBoot = {
  userId: string;
  restored: RestoredDraft | null;
};

export default function JobCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const segment = segmentFromPath(pathname);
  const isGenericCreate = pathname === '/jobs/new' || !segment;
  const isD2dCreate =
    segment === 'door-to-door-air' || segment === 'door-to-door-sea';
  const create = useCreateJob();
  const [persistingCosting, setPersistingCosting] = useState(false);
  const [d2dSubmitting, setD2dSubmitting] = useState(false);
  const [d2dError, setD2dError] = useState<string | null>(null);
  const allowedJobTypes = useCreateWritableJobTypes('auth');
  const userId = useAuthStore((s) => s.user?.id ?? '');

  const queryType = parseJobTypeParam(searchParams.get('job_type'));
  const parentJobIdParam = searchParams.get('parent_job_id')?.trim() || '';
  const parentJobId = isUuid(parentJobIdParam) ? parentJobIdParam : '';
  const preferredType =
    queryType ?? (isGenericCreate ? 'SERVICE_JOB' : defaultTypeForSegment(segment));
  const fallbackJobType = pickDefaultJobType(preferredType, allowedJobTypes);

  const parentJobQuery = useJob(parentJobId);
  const masterPrefill =
    parentJobId && parentJobQuery.data
      ? prefillChildFromMaster(parentJobQuery.data)
      : null;
  const waitingParent =
    Boolean(parentJobId) &&
    !parentJobQuery.isError &&
    !parentJobQuery.data &&
    (parentJobQuery.isLoading || parentJobQuery.isFetching || parentJobQuery.isPending);

  const [boot, setBoot] = useState<DraftBoot | null>(null);
  const serverDraftIdRef = useRef<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** When false, ignore draft watches + late PUT responses (after successful create). */
  const draftSavesEnabledRef = useRef(true);
  const saveGenerationRef = useRef(0);

  const draftReady = boot !== null && boot.userId === userId;
  const restored = draftReady ? boot.restored : null;

  useEffect(() => {
    let cancelled = false;
    draftSavesEnabledRef.current = true;

    void (async () => {
      let next: RestoredDraft | null = null;
      try {
        const server = await jobCreateDraftService.getCurrent();
        if (server) next = restoredFromServer(server);
      } catch {
        // fall through to localStorage
      }

      if (!next && userId) {
        const local = readJobCreateDraftLocal(userId);
        if (local) next = restoredFromLocal(local);
      }

      if (cancelled) return;
      if (next?.id) serverDraftIdRef.current = next.id;
      else serverDraftIdRef.current = null;
      setBoot({ userId, restored: next });
    })();

    return () => {
      cancelled = true;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [userId]);

  let defaultValues: Partial<CreateJobFormValues> = {
    ...(restored?.defaultValues ?? {}),
  };
  const jt = String(defaultValues.job_type ?? fallbackJobType ?? '');
  if (allowedJobTypes.length && jt && !allowedJobTypes.includes(jt as JobType)) {
    defaultValues.job_type = fallbackJobType;
  } else if (!defaultValues.job_type) {
    defaultValues.job_type = fallbackJobType;
  }
  // Child shipment under a consolidation master (own parties / HBL / cargo).
  if (parentJobId && !defaultValues.parent_job_id) {
    defaultValues.parent_job_id = parentJobId;
  }
  // Shared consol schedule / ports / containers from master (parties stay blank).
  if (masterPrefill) {
    defaultValues = mergeMasterPrefill(defaultValues, masterPrefill);
  }

  const defaultJobType = (defaultValues.job_type as JobType | undefined) ?? fallbackJobType;

  const stopDraftSaves = useCallback(() => {
    draftSavesEnabledRef.current = false;
    saveGenerationRef.current += 1;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    clearPendingJobCreateDraft();
    if (userId) clearJobCreateDraftLocal(userId);
  }, [userId]);

  const clearDraftEverywhere = useCallback(async () => {
    stopDraftSaves();
    const id = serverDraftIdRef.current;
    serverDraftIdRef.current = null;
    setBoot((prev) => (prev ? { ...prev, restored: null } : prev));
    try {
      if (id) {
        await jobCreateDraftService.deleteById(id);
      } else {
        await jobCreateDraftService.deleteCurrent();
      }
    } catch {
      // best effort — local already cleared
    }
  }, [stopDraftSaves]);

  const onWizardDraftChange = useCallback(
    (draft: {
      step: number;
      values: CreateJobFormValues;
      charges: JobDraftChargeLine[];
      job_type?: string;
      branch_id?: string;
    }) => {
      if (!userId || !draftSavesEnabledRef.current) return;

      const payload: JobCreateDraftPayload = {
        version: 1,
        step: draft.step,
        values: draft.values,
        charges: draft.charges,
      };
      const job_type = draft.job_type ?? draft.values.job_type;
      const branchRaw = draft.branch_id ?? draft.values.branch_id;
      const branch_id =
        typeof branchRaw === 'string' && branchRaw.trim() ? branchRaw.trim() : undefined;
      const dto: UpsertJobCreateDraftDto = {
        job_type: job_type || undefined,
        branch_id,
        step: draft.step,
        payload,
      };
      const backup = {
        id: serverDraftIdRef.current ?? undefined,
        job_type: dto.job_type,
        branch_id: dto.branch_id,
        step: draft.step,
        payload,
      };

      rememberPendingJobCreateDraft(userId, dto, backup);

      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      const generation = saveGenerationRef.current;
      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        if (!draftSavesEnabledRef.current || generation !== saveGenerationRef.current) return;
        writeJobCreateDraftLocal(userId, backup);
        void jobCreateDraftService
          .upsertCurrent(dto)
          .then(async (saved) => {
            // Job was created while PUT was in flight — delete the resurrected draft.
            if (!draftSavesEnabledRef.current || generation !== saveGenerationRef.current) {
              if (saved?.id) {
                try {
                  await jobCreateDraftService.deleteById(saved.id);
                } catch {
                  /* ignore */
                }
              }
              if (userId) clearJobCreateDraftLocal(userId);
              return;
            }
            if (saved?.id) {
              serverDraftIdRef.current = saved.id;
              writeJobCreateDraftLocal(userId, { ...backup, id: saved.id });
            }
          })
          .catch(() => {
            // local backup already written (only if still enabled)
          });
      }, DRAFT_SAVE_DEBOUNCE_MS);
    },
    [userId],
  );

  const backPath = isGenericCreate ? '/dashboard' : jobRoutePrefix(segment!);
  const backLabel = isGenericCreate
    ? 'Back to dashboard'
    : `Back to ${JOB_SEGMENTS[segment!].label.toLowerCase()} jobs`;

  const submitD2d = async (payload: CreateJobDto & Record<string, unknown>) => {
    setD2dSubmitting(true);
    setD2dError(null);
    try {
      const shipperId = String(payload.shipper_id ?? '').trim();
      if (!isUuid(shipperId)) {
        setD2dError('Select a shipper (party master) before creating the booking.');
        return;
      }

      stopDraftSaves();
      const air = payload.d2d_air_details as Record<string, unknown> | undefined;
      const sea = payload.d2d_sea_details as Record<string, unknown> | undefined;
      const { d2d_air_details: _a, d2d_sea_details: _s, ...headerOnly } = payload;
      void _a;
      void _s;

      // Header-first: nested d2d_*_details validation often 400s the whole POST.
      // Create the job, then PUT /jobs/:id/d2d-*-details.
      let created;
      try {
        created = await create.mutateAsync(headerOnly as CreateJobDto);
      } catch (headerErr) {
        try {
          created = await create.mutateAsync(payload as CreateJobDto);
        } catch {
          throw headerErr;
        }
      }

      await clearDraftEverywhere();
      if (created?.id) {
        try {
          if (segment === 'door-to-door-air' && air) {
            await jobService.upsertD2dAirDetails(created.id, air);
          } else if (segment === 'door-to-door-sea' && sea) {
            await jobService.upsertD2dSeaDetails(created.id, sea);
          }
        } catch {
          // Job already created — details can be completed on the booking screen.
        }
      }
      navigate(`${jobRoutePrefix(segment!)}/${created.id}`);
    } catch (err) {
      draftSavesEnabledRef.current = true;
      setD2dError(getErrorMessage(err) || 'Failed to create door-to-door booking.');
    } finally {
      setD2dSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageBackLink to={backPath} label={backLabel} />
      <div className="text-center">
        <h2 className={appType.pageTitle}>
          {parentJobId ? 'Create Child Shipment' : 'Create Job'}
        </h2>
        {parentJobId ? (
          <p className="mt-1 text-sm text-[var(--color-neutral-600)]">
            ETA, ETD, origin/destination ports, and container info are filled from the
            consolidation master. Set this shipment&apos;s own customer and consignee.
          </p>
        ) : isD2dCreate ? (
          <p className="mt-1 text-sm text-[var(--color-neutral-600)]">
            {segment === 'door-to-door-sea'
              ? 'Door-to-door sea booking — routing, first/last mile, cargo, and compliance.'
              : 'Door-to-door air booking — routing, first/last mile, cargo, and compliance.'}
          </p>
        ) : null}
      </div>
      {isD2dCreate && d2dError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {d2dError}
        </div>
      ) : null}
      {isD2dCreate ? (
        segment === 'door-to-door-sea' ? (
          <DoorToDoorSeaForm
            isSubmitting={d2dSubmitting || create.isPending}
            onCancel={() => navigate(backPath)}
            onSubmit={async ({ job, d2d_sea_details }) => {
              await submitD2d({
                ...job,
                d2d_sea_details,
              } as CreateJobDto & Record<string, unknown>);
            }}
          />
        ) : (
          <DoorToDoorAirForm
            isSubmitting={d2dSubmitting || create.isPending}
            onCancel={() => navigate(backPath)}
            onSubmit={async ({ job, d2d_air_details }) => {
              await submitD2d({
                ...job,
                d2d_air_details,
              } as CreateJobDto & Record<string, unknown>);
            }}
          />
        )
      ) : allowedJobTypes.length === 0 ? (
        <div
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          No job types are available for your departments. Ask an admin to grant Air Import /
          Air Export (or other operations) access.
        </div>
      ) : !draftReady || waitingParent ? (
        <div
          role="status"
          className="rounded-lg border border-[var(--color-neutral-200)] bg-white px-4 py-6 text-center text-sm text-[var(--color-neutral-500)]"
        >
          {waitingParent ? 'Loading consolidation master…' : 'Loading draft…'}
        </div>
      ) : (
        <JobForm
          key={
            parentJobId
              ? `child-${parentJobId}-${parentJobQuery.dataUpdatedAt}`
              : restored?.id || 'create'
          }
          mode="create"
          layout="wizard"
          jobTypeOptions={(() => {
            if (!segment) return allowedJobTypes;
            const scoped = allowedJobTypes.filter((t) =>
              JOB_SEGMENTS[segment].jobTypes.includes(t),
            );
            return scoped.length ? scoped : allowedJobTypes;
          })()}
          defaultJobType={defaultJobType}
          defaultValues={defaultValues}
          initialStep={restored?.initialStep ?? 0}
          initialDraftCharges={restored?.initialDraftCharges}
          onWizardDraftChange={onWizardDraftChange}
          isSubmitting={create.isPending || persistingCosting}
          onCancel={() => navigate(backPath)}
          onSubmit={async (values, options) => {
            // Freeze draft writes before POST so watches / in-flight PUTs cannot
            // resurrect the wizard draft after the job exists.
            stopDraftSaves();

            const payload = {
              ...(values as CreateJobFormValues),
              // Keep house→master link even if wizard draft dropped the field.
              ...(parentJobId ? { parent_job_id: parentJobId } : {}),
            };

            let created;
            try {
              created = await create.mutateAsync(payload);
            } catch (err) {
              // Create failed — allow draft autosave again so progress is not lost.
              draftSavesEnabledRef.current = true;
              throw err;
            }
            await clearDraftEverywhere();

            const costing = options?.costing as JobWizardCostingPayload | undefined;
            let target = created;
            let costingWarnings: string[] | undefined;

            if (costing?.charges.length) {
              setPersistingCosting(true);
              try {
                const { job, warnings } = await persistJobWizardCosting(created.id, costing);
                target = job;
                queryClient.setQueryData(jobKeys.detail(job.id), job);
                void queryClient.invalidateQueries({ queryKey: jobKeys.detail(job.id) });
                if (warnings.length) costingWarnings = warnings;
              } finally {
                setPersistingCosting(false);
              }
            }

            // Stay on department segment after create.
            const detailPath =
              segment === 'consolidation'
                ? `${jobRoutePrefix(segment)}/${target.id}`
                : jobDetailPath(target);
            navigate(detailPath, {
              state: costingWarnings?.length ? { costingWarnings } : undefined,
            });
          }}
        />
      )}
    </div>
  );
}
