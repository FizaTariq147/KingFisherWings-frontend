import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { BlDraftFromBookingPanel } from '@/features/shared/bl-draft/BlDraftFromBookingPanel';
import { SectionAttachmentsPanel } from '@/features/shared/section-attachments';
import { buildJobTransportDocFormatsPath } from '@/features/reports/utils/moduleCatalogFamily';
import { useJobSubresourceMutations } from '../../hooks/useJobSubresources';
import { useJob, useJobBillsOfLading } from '../../hooks/useJobs';
import { isAirwayBillJobType } from '../../utils/jobDetailTabs';
import { jobDetailPath } from '../../utils/jobRoute';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface JobBillsOfLadingPanelProps {
  jobId: string;
}

export function JobBillsOfLadingPanel({ jobId }: JobBillsOfLadingPanelProps) {
  const navigate = useNavigate();
  const { data: job } = useJob(jobId);
  const jobType = String(job?.job_type ?? '').toUpperCase();
  // OpenAPI bills-of-lading list is Sea FCL only — skip LCL / other modes.
  const blApiEnabled =
    jobType === 'SEA_FCL_EXPORT' ||
    jobType === 'SEA_FCL_IMPORT' ||
    jobType === 'NVOCC_EXPORT' ||
    jobType === 'NVOCC_IMPORT';
  const { data: bills = [], refetch } = useJobBillsOfLading(jobId, blApiEnabled);
  const mutations = useJobSubresourceMutations(jobId);
  const [error, setError] = useState<string | null>(null);
  const isAir = isAirwayBillJobType(job?.job_type);
  const panelTitle = isAir ? 'Airway Bill' : 'Bills of lading';
  const [blType, setBlType] = useState('');
  const [blNumber, setBlNumber] = useState('');
  const draftBlComment = job?.draft_bl_customer_comment?.trim();

  const openFormats = () => {
    navigate(
      buildJobTransportDocFormatsPath(jobId, job?.job_type, {
        party_id: job?.shipper_id || job?.billing_party_id,
        shipment_id: job?.shipment_id,
        return_to: job ? jobDetailPath(job) : undefined,
      }),
    );
  };

  useEffect(() => {
    if (!job?.job_type || blType) return;
    setBlType(isAirwayBillJobType(job.job_type) ? 'HAWB' : 'HBL');
  }, [job?.job_type, blType]);

  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      refetch();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-[var(--color-danger-600)]">{error}</p>}
      {draftBlComment ? (
        <Card>
          <CardHeader>
            <CardTitle>Customer draft BL request</CardTitle>
          </CardHeader>
          <div className="space-y-1 px-4 pb-4 text-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-neutral-500)]">
              Comment from portal
            </p>
            <p className="whitespace-pre-wrap break-words text-[13px] font-medium text-[#0f172a]">
              {draftBlComment}
            </p>
          </div>
        </Card>
      ) : (
        <p className="text-xs text-[var(--color-neutral-500)]">
          No customer draft BL comment yet. When the portal submits Request draft BL with a
          comment, it appears here for Docs / ops.
        </p>
      )}
      <BlDraftFromBookingPanel
        jobId={jobId}
        onGenerated={() => {
          void refetch();
        }}
      />
      <Card>
        <CardHeader>
          <CardTitle>{panelTitle}</CardTitle>
          <Button type="button" size="sm" variant="secondary" onClick={openFormats}>
            Formats
          </Button>
        </CardHeader>
        <div className="px-4 pb-4 space-y-2 text-sm">
          {bills.length === 0 ? (
            <p className="text-[var(--color-neutral-400)]">
              {isAir ? 'No airway bills.' : 'No BLs.'}
            </p>
          ) : (
            bills.map((raw) => {
              const b = raw as {
                id: string;
                bl_type?: string;
                bl_number?: string;
                is_original?: boolean;
                is_surrendered?: boolean;
              };
              return (
                <div key={b.id} className="space-y-2 border-b py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium">
                        {b.bl_type || (isAir ? 'AWB' : 'BL')}{' '}
                        {b.bl_number || b.id.slice(0, 8)}
                      </p>
                      <p className="text-xs text-[var(--color-neutral-400)]">
                        Original: {b.is_original ? 'Yes' : 'No'} · Surrendered:{' '}
                        {b.is_surrendered ? 'Yes' : 'No'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          run(() =>
                            mutations.updateBl.mutateAsync({
                              blId: b.id,
                              dto: { is_original: true },
                            }),
                          )
                        }
                      >
                        Mark original
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        onClick={() => run(() => mutations.deleteBl.mutateAsync(b.id))}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                  <SectionAttachmentsPanel
                    entity="jobs"
                    entityId={jobId}
                    section="bills_of_lading"
                    recordId={b.id}
                    title={isAir ? 'AWB files' : 'BL files'}
                    compact
                  />
                </div>
              );
            })
          )}
          <SectionAttachmentsPanel
            entity="jobs"
            entityId={jobId}
            section="bills_of_lading"
            compact
          />
        </div>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{isAir ? 'Create Airway Bill' : 'Create BL'}</CardTitle>
        </CardHeader>
        <div className="px-4 pb-4 grid gap-2 sm:grid-cols-2">
          <Input
            value={blType}
            onChange={(e) => setBlType(e.target.value)}
            placeholder={isAir ? 'AWB type' : 'BL type'}
          />
          <Input
            value={blNumber}
            onChange={(e) => setBlNumber(e.target.value)}
            placeholder={isAir ? 'AWB number' : 'BL number'}
          />
          <Button
            type="button"
            disabled={!blType || mutations.createBl.isPending}
            onClick={() =>
              run(async () => {
                await mutations.createBl.mutateAsync({
                  bl_type: blType,
                  bl_number: blNumber || undefined,
                });
                setBlNumber('');
              })
            }
          >
            Create BL
          </Button>
        </div>
      </Card>
    </div>
  );
}
