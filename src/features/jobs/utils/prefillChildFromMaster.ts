import type { CreateJobFormValues } from '../schemas/job.schema';
import type { Job } from '../types/job.types';

function dateOnly(value?: string | null): string | undefined {
  const raw = String(value ?? '').trim();
  if (!raw) return undefined;
  return raw.slice(0, 10);
}

/**
 * Shared consol fields copied onto a new child shipment.
 * Parties (customer / consignee / etc.) are intentionally omitted.
 */
export function prefillChildFromMaster(
  master: Job,
): Partial<CreateJobFormValues> {
  const etd =
    dateOnly(master.etd) ||
    dateOnly(master.sea_lcl_details?.etd) ||
    dateOnly(master.sea_fcl_details?.etd);
  const eta =
    dateOnly(master.eta) ||
    dateOnly(master.sea_lcl_details?.eta) ||
    dateOnly(master.sea_fcl_details?.eta);

  let containerTypeId = master.container_type_id?.trim() || undefined;
  let containerCount =
    master.container_count != null && Number.isFinite(Number(master.container_count))
      ? Number(master.container_count)
      : undefined;

  const containers = master.containers ?? [];
  if ((!containerTypeId || containerCount == null) && containers.length > 0) {
    if (!containerTypeId) {
      const typed = containers.find((c) => c.container_type_id?.trim());
      containerTypeId = typed?.container_type_id?.trim() || undefined;
    }
    if (containerCount == null) {
      containerCount = containers.length;
    }
  }

  const out: Partial<CreateJobFormValues> = {};
  if (etd) out.etd = etd;
  if (eta) out.eta = eta;
  if (master.origin_port_id?.trim()) out.origin_port_id = master.origin_port_id.trim();
  if (master.dest_port_id?.trim()) out.dest_port_id = master.dest_port_id.trim();
  if (containerTypeId) out.container_type_id = containerTypeId;
  if (containerCount != null && containerCount > 0) out.container_count = containerCount;
  return out;
}

/** Fill only blank create-form fields from master shared values. */
export function mergeMasterPrefill(
  defaults: Partial<CreateJobFormValues>,
  masterPrefill: Partial<CreateJobFormValues>,
): Partial<CreateJobFormValues> {
  const next = { ...defaults };
  for (const [key, value] of Object.entries(masterPrefill) as Array<
    [keyof CreateJobFormValues, CreateJobFormValues[keyof CreateJobFormValues]]
  >) {
    const current = next[key];
    const empty =
      current == null ||
      current === '' ||
      (typeof current === 'number' && !Number.isFinite(current));
    if (empty && value != null && value !== '') {
      (next as Record<string, unknown>)[key as string] = value;
    }
  }
  return next;
}
