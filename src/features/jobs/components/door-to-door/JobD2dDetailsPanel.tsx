import { useQuery } from '@tanstack/react-query';
import { jobService } from '../../services/job.service';
import type { Job } from '../../types/job.types';
import { DOOR_TO_DOOR_TAG, isDoorToDoorJobType } from '../../constants/job.constants';

function hasD2dTag(tags: unknown, needle: string): boolean {
  if (!Array.isArray(tags)) return false;
  const n = needle.toLowerCase().replace(/[\s-]+/g, '_');
  return tags.some(
    (t) =>
      String(t ?? '')
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, '_') === n,
  );
}

function isDoorToDoorJob(job: Job): boolean {
  return (
    isDoorToDoorJobType(job.job_type) ||
    hasD2dTag(job.tags, DOOR_TO_DOOR_TAG) ||
    String(job.service_scope ?? '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_') === 'DOOR_TO_DOOR'
  );
}

function isD2dAirJob(job: Job): boolean {
  const t = String(job.job_type ?? '').toUpperCase();
  if (t === 'DOOR_TO_DOOR_AIR') return true;
  if (hasD2dTag(job.tags, 'd2d_air')) return true;
  if (isDoorToDoorJob(job) && t.startsWith('AIR_')) return true;
  return false;
}

function isD2dSeaJob(job: Job): boolean {
  const t = String(job.job_type ?? '').toUpperCase();
  if (t === 'DOOR_TO_DOOR_SEA') return true;
  if (hasD2dTag(job.tags, 'd2d_sea') || hasD2dTag(job.tags, 'd2d_fcl') || hasD2dTag(job.tags, 'd2d_lcl')) {
    return true;
  }
  if (isDoorToDoorJob(job) && t.startsWith('SEA_')) return true;
  return false;
}

function fmt(v: unknown): string {
  if (v == null || v === '') return '';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'object') {
    try {
      return JSON.stringify(v);
    } catch {
      return '';
    }
  }
  return String(v);
}

function Row({ label, value }: { label: string; value: unknown }) {
  const text = fmt(value);
  if (!text) return null;
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-neutral-500)]">
        {label}
      </dt>
      <dd className="mt-0.5 break-words text-sm text-[var(--color-neutral-800)]">{text}</dd>
    </div>
  );
}

type Props = { job: Job };

/** Read-only Door-to-Door child details from GET /jobs/:id/d2d-*-details. */
export function JobD2dDetailsPanel({ job }: Props) {
  const air = isD2dAirJob(job);
  const sea = isD2dSeaJob(job) && !air;
  const enabled = Boolean(job.id) && (air || sea);

  const query = useQuery({
    queryKey: ['jobs', job.id, air ? 'd2d-air-details' : 'd2d-sea-details'] as const,
    queryFn: () =>
      air ? jobService.getD2dAirDetails(job.id) : jobService.getD2dSeaDetails(job.id),
    enabled,
    staleTime: 30_000,
  });

  if (!enabled) return null;

  const data = query.data;
  if (query.isLoading) {
    return (
      <div className="rounded-sm border border-[var(--fresa-border,#C9D3DF)] bg-white px-3 py-2.5 text-sm text-[var(--color-neutral-500)]">
        Loading door-to-door details…
      </div>
    );
  }
  if (!data) return null;

  return (
    <section className="rounded-sm border border-[var(--fresa-border,#C9D3DF)] bg-white px-3 py-3">
      <h3 className="text-[12px] font-semibold uppercase tracking-wide text-[var(--color-neutral-700)]">
        {air ? 'Door-to-door air details' : 'Door-to-door sea details'}
      </h3>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {air ? (
          <>
            <Row label="Service level" value={data.service_level} />
            <Row label="Pieces" value={data.pieces} />
            <Row label="Gross kg" value={data.gross_kg} />
            <Row label="Volumetric kg" value={data.volumetric_kg} />
            <Row label="Chargeable kg" value={data.chargeable_kg} />
            <Row label="Pickup date" value={data.pickup_date} />
            <Row label="Pickup window" value={data.pickup_window} />
            <Row label="Pickup vehicle" value={data.pickup_vehicle} />
            <Row label="Tail-lift (pickup)" value={data.pickup_tail_lift} />
            <Row label="No dock" value={data.pickup_no_dock} />
            <Row label="Airport screening" value={data.pickup_screening} />
            <Row label="Liftgate (delivery)" value={data.delivery_liftgate} />
            <Row label="Residential" value={data.delivery_residential} />
            <Row label="Appointment" value={data.delivery_appointment} />
            <Row label="Inside delivery" value={data.delivery_inside} />
            <Row label="Known shipper" value={data.known_shipper} />
            <Row label="Battery code" value={data.battery_code} />
            <Row label="DG" value={data.is_dg} />
            <Row label="DG UN" value={data.dg_un_number} />
            <Row label="DG class" value={data.dg_class} />
            <Row label="Stackable" value={data.stackable} />
            <Row label="Incoterms" value={data.incoterms} />
            <Row label="HS code" value={data.hs_code} />
            <Row label="Customs value" value={data.customs_value} />
            <Row label="Insurance" value={data.insurance_required} />
          </>
        ) : (
          <>
            <Row label="Load type" value={data.load_type} />
            <Row label="Origin drayage" value={data.origin_drayage} />
            <Row label="Dest drayage" value={data.dest_drayage} />
            <Row label="Sailing ETD" value={data.sailing_etd} />
            <Row label="Cargo cutoff" value={data.cargo_cutoff} />
            <Row label="Cargo ready from" value={data.cargo_ready_from} />
            <Row label="Volume CBM" value={data.volume_cbm} />
            <Row label="Gross kg" value={data.gross_kg} />
            <Row label="W/M" value={data.weight_measure} />
            <Row label="Containers" value={data.container_count} />
            <Row label="TEUs" value={data.teu_count} />
            <Row label="IMDG" value={data.is_imdg} />
            <Row label="IMDG UN" value={data.imdg_un_number} />
            <Row label="IMDG class" value={data.imdg_class} />
            <Row label="OOG / overweight" value={data.is_oog_overweight} />
            <Row label="ISPM-15" value={data.is_ispm15} />
            <Row label="Incoterms" value={data.incoterms} />
            <Row label="HS code" value={data.hs_code} />
            <Row label="Customs value" value={data.customs_value} />
            <Row label="Insurance" value={data.insurance_required} />
          </>
        )}
      </dl>
      {Array.isArray(data.packages) && data.packages.length > 0 ? (
        <p className="mt-3 text-[12px] text-[var(--color-neutral-600)]">
          {data.packages.length} package line(s) on file.
        </p>
      ) : null}
      {Array.isArray(data.containers) && data.containers.length > 0 ? (
        <p className="mt-3 text-[12px] text-[var(--color-neutral-600)]">
          {data.containers.length} container line(s) on file.
        </p>
      ) : null}
    </section>
  );
}
