import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Controller, useFieldArray, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { erpForm } from '@/lib/erpForm';
import { useAppForm } from '@/lib/validation';
import { SearchableSelect } from '@/features/masters/components/SearchableSelect';
import { MasterPlaceSelect } from '@/features/masters/components/MasterPlaceSelect';
import { MASTER_PATHS } from '@/features/masters/api/masterPaths';
import { useMasterOptions } from '@/features/masters/hooks/useMasterResource';
import { containerTypeDisplayName } from '@/features/masters/utils/containerTypeLabel';
import { useParties } from '@/features/parties/hooks/useParties';
import { isUuid } from '@/lib/isUuid';
import { useJobs } from '../../hooks/useJobs';
import {
  defaultD2dSeaFormValues,
  d2dSeaFormSchema,
  type D2dSeaFormSchema,
} from '../../schemas/d2d.schema';
import type { CreateJobFormValues } from '../../types/job.types';
import {
  isReeferSize,
  newLocalId,
  seaRowCbm,
  summarizeSeaContainers,
  summarizeSeaPackages,
} from '../../utils/d2dCalculations';
import { d2dSeaToCreatePayload } from '../../utils/d2dToCreateJobPayload';
import type { UpsertD2dSeaDetailsApiDto } from '../../utils/toUpsertD2dDetailsDto';
import { D2dCheck, D2dField, D2dSummaryBox } from './D2dFormSection';
import { D2dWizardShell } from './d2dWizardChrome';
import { D2D_CREATE_WIZARD_STEPS } from '../../constants/jobWizard.constants';
import { cn } from '@/lib/utils';

function firstFormErrorMessage(errors: FieldErrors<D2dSeaFormSchema>): string {
  const walk = (node: unknown): string | null => {
    if (!node || typeof node !== 'object') return null;
    const rec = node as Record<string, unknown>;
    if (typeof rec.message === 'string' && rec.message.trim()) return rec.message.trim();
    for (const child of Object.values(rec)) {
      const found = walk(child);
      if (found) return found;
    }
    return null;
  };
  return walk(errors) || 'Fix the highlighted fields, then create again.';
}

function stepForSeaField(path: string): number {
  if (
    path.startsWith('origin_port') ||
    path.startsWith('dest_port') ||
    path === 'load_type' ||
    path.startsWith('shipping_line') ||
    path === 'etd' ||
    path === 'cargo_cutoff' ||
    path === 'branch_id' ||
    path === 'incoterms'
  ) {
    return 0;
  }
  if (path.startsWith('shipper') || path.startsWith('pickup') || path.startsWith('cargo_ready') || path.startsWith('origin_')) {
    return 1;
  }
  if (path.startsWith('consignee') || path.startsWith('delivery') || path.startsWith('dest_')) {
    return 2;
  }
  if (path.startsWith('containers') || path.startsWith('packages')) return 3;
  return 4;
}

const FALLBACK_CONTAINER_SIZE_OPTIONS = [
  { value: '20GP', label: "20' GP" },
  { value: '40GP', label: "40' GP" },
  { value: '40HC', label: "40' HC" },
  { value: '45HC', label: "45' HC" },
  { value: '20RF', label: "20' Reefer" },
  { value: '40RF', label: "40' Reefer" },
  { value: 'OT', label: 'Open Top' },
  { value: 'FR', label: 'Flat Rack' },
] as const;

type Props = {
  isSubmitting?: boolean;
  onCancel: () => void;
  onSubmit: (payload: {
    job: CreateJobFormValues;
    d2d_sea_details: UpsertD2dSeaDetailsApiDto;
  }) => void | Promise<void>;
};

function partyOpts(parties: Array<{ id: string; name?: string; code?: string }>) {
  return parties
    .filter((p) => isUuid(p.id))
    .map((p) => ({
      value: p.id,
      label: [p.code, p.name].filter(Boolean).join(' — ') || p.id,
    }));
}

export function DoorToDoorSeaForm({ isSubmitting, onCancel, onSubmit }: Props) {
  const { data: partiesResult } = useParties({ page: 1, limit: 100, order: 'asc' });
  const { data: branches = [] } = useMasterOptions('branches', MASTER_PATHS.branches, true);
  const { data: shippingLines = [] } = useMasterOptions(
    'shipping-lines',
    MASTER_PATHS['shipping-lines'],
    true,
  );
  const { data: containerTypes = [] } = useMasterOptions(
    'container-types',
    MASTER_PATHS['container-types'],
    true,
  );
  const consolQuery = useJobs({
    page: 1,
    limit: 50,
    // OpenAPI list enum has no SEA_CONSOLIDATION — use LCL/FCL export + masters.
    job_types: ['SEA_LCL_EXPORT', 'SEA_FCL_EXPORT'],
    masters_only: true,
  });

  const form = useAppForm<D2dSeaFormSchema>({
    resolver: zodResolver(d2dSeaFormSchema),
    defaultValues: defaultD2dSeaFormValues(),
  });
  const [step, setStep] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    watch,
    handleSubmit,
    setValue,
    trigger,
    formState: { errors },
  } = form;

  const loadType = watch('load_type');
  const isFcl = loadType === 'FCL';
  const isImdg = watch('is_imdg');

  const containersArray = useFieldArray({ control, name: 'containers' });
  const packagesArray = useFieldArray({ control, name: 'packages' });
  const containers = watch('containers') ?? [];
  const packages = watch('packages') ?? [];

  const containerSizeOptions = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ value: string; label: string }> = [];
    for (const row of containerTypes) {
      const code = String(row.code ?? row.size ?? '')
        .trim()
        .toUpperCase();
      if (!code || isUuid(code) || seen.has(code)) continue;
      seen.add(code);
      const name = containerTypeDisplayName(row);
      out.push({
        value: code,
        label: name && name.toUpperCase() !== code ? `${code} — ${name}` : code,
      });
    }
    out.sort((a, b) => a.label.localeCompare(b.label));
    return out.length ? out : [...FALLBACK_CONTAINER_SIZE_OPTIONS];
  }, [containerTypes]);

  const teuByCode = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of containerTypes) {
      const code = String(row.code ?? row.size ?? '')
        .trim()
        .toUpperCase();
      const teu = Number(row.teu);
      if (code && Number.isFinite(teu) && teu > 0) map.set(code, teu);
    }
    return map;
  }, [containerTypes]);

  const defaultContainerSize = containerSizeOptions[0]?.value ?? '40HC';

  const ctrSummary = useMemo(
    () => summarizeSeaContainers(containers, teuByCode),
    [containers, teuByCode],
  );
  const pkgSummary = useMemo(() => summarizeSeaPackages(packages), [packages]);


  const totalSteps = D2D_CREATE_WIZARD_STEPS.length;
  const goNext = async () => {
    setFormError(null);
    const fieldsByStep: string[][] = [
      ['origin_port_id', 'dest_port_id', 'load_type'],
      ['shipper.party_id'],
      [],
      loadType === 'FCL' ? ['containers'] : ['packages'],
      ['commodity'],
    ];
    const fields = fieldsByStep[step] ?? [];
    if (fields.length) {
      const ok = await trigger(fields as never);
      if (!ok) {
        setFormError(firstFormErrorMessage(form.formState.errors));
        return;
      }
    }
    if (step >= totalSteps - 1) {
      await handleSubmit(
        async (values) => {
          setFormError(null);
          // Drop the unused cargo grid so FCL is not blocked by LCL stubs (and vice versa).
          const cleaned =
            values.load_type === 'FCL'
              ? { ...values, packages: [] }
              : { ...values, containers: [] };
          await onSubmit(d2dSeaToCreatePayload(cleaned));
        },
        (invalid) => {
          const msg = firstFormErrorMessage(invalid);
          setFormError(msg);
          const firstPath = Object.keys(invalid)[0] ?? '';
          setStep(stepForSeaField(firstPath));
        },
      )();
      return;
    }
    setStep((s) => s + 1);
  };

  const shipperOpts = partyOpts(partiesResult?.parties ?? []);
  const consolOpts = (consolQuery.data?.jobs ?? [])
    .filter((j) => isUuid(j.id))
    .map((j) => ({
      value: j.id,
      label: j.job_number || j.id.slice(0, 8),
    }));

  return (
    <form
      className="contents"
      onSubmit={(e) => {
        e.preventDefault();
        void goNext();
      }}
    >
      <D2dWizardShell
        step={step}
        onPrevious={() => setStep((s) => Math.max(0, s - 1))}
        onNext={() => void goNext()}
        onCancel={onCancel}
        isSubmitting={isSubmitting}
        nextLabel={step >= totalSteps - 1 ? 'Create job' : 'Next'}
      >
      {step === 0 ? (
      <div className="space-y-5">
        <h3 className="text-sm font-semibold text-[var(--color-neutral-800)]">Routing</h3>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className={erpForm.labelInline}>Sea shipment mode</span>
          <div className="inline-flex overflow-hidden rounded-sm border border-[var(--fresa-border,#C9D3DF)]">
            {(['FCL', 'LCL'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                className={cn(
                  'px-4 py-1.5 text-[13px] font-medium',
                  loadType === mode
                    ? 'bg-[var(--fresa-action,#0A2942)] text-white'
                    : 'bg-white text-[var(--color-neutral-700)] hover:bg-[var(--fresa-page-bg,#F4F6F9)]',
                )}
                onClick={() => setValue('load_type', mode)}
              >
                {mode === 'FCL' ? 'FCL — Full container' : 'LCL — Less than container'}
              </button>
            ))}
          </div>
        </div>
        <div className={erpForm.grid3}>
          <D2dField label="Booking reference / Job No" hint="Auto-generated on save (D2D-SEA-…)">
            <input className={erpForm.input} disabled value="Auto on create" readOnly />
          </D2dField>
          {!isFcl ? (
            <Controller
              name="master_console_id"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  name="master_console_id"
                  label="Consolidation link (MBL / master)"
                  options={consolOpts}
                  value={field.value || ''}
                  onChange={field.onChange}
                  placeholder="Select sea master (optional)"
                />
              )}
            />
          ) : null}
          <Controller
            name="branch_id"
            control={control}
            render={({ field }) => (
              <SearchableSelect
                name="branch_id"
                label="Branch"
                options={branches.map((b) => ({
                  value: String(b.id),
                  label: String(b.name || b.code || b.id),
                }))}
                value={field.value || ''}
                onChange={field.onChange}
              />
            )}
          />
          <D2dField label="Incoterms">
            <select className={erpForm.input} {...register('incoterms')}>
              <option value="">—</option>
              {(['EXW', 'FCA', 'FOB', 'CFR', 'CIF', 'DAP', 'DDP'] as const).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </D2dField>
          <Controller
            name="origin_port_id"
            control={control}
            render={({ field }) => (
              <MasterPlaceSelect
                name="origin_port_id"
                label="Port of loading (POL)"
                value={field.value || ''}
                onChange={field.onChange}
                jobType="DOOR_TO_DOOR_SEA"
                error={errors.origin_port_id?.message}
                required
                placeholder="UN/LOCODE e.g. PKKHI"
              />
            )}
          />
          <Controller
            name="dest_port_id"
            control={control}
            render={({ field }) => (
              <MasterPlaceSelect
                name="dest_port_id"
                label="Port of discharge (POD)"
                value={field.value || ''}
                onChange={field.onChange}
                jobType="DOOR_TO_DOOR_SEA"
                error={errors.dest_port_id?.message}
                required
                excludeId={watch('origin_port_id')}
                placeholder="UN/LOCODE e.g. AEJEA"
              />
            )}
          />
          <Controller
            name="shipping_line_id"
            control={control}
            render={({ field }) => (
              <SearchableSelect
                name="shipping_line_id"
                label="Preferred shipping line / carrier"
                options={shippingLines.map((s) => ({
                  value: String(s.id),
                  label: String(s.name || s.code || s.id),
                }))}
                value={field.value || ''}
                onChange={field.onChange}
                placeholder="Optional"
              />
            )}
          />
          <D2dField label="Target sailing date (ETD)">
            <input type="date" className={erpForm.input} {...register('etd')} />
          </D2dField>
          <D2dField label="Cargo cut-off">
            <input type="date" className={erpForm.input} {...register('cargo_cutoff')} />
          </D2dField>
        </div>
      </div>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {formError}
        </div>
      ) : null}

      {step === 1 ? (
      <div className="space-y-5">
        <h3 className="text-sm font-semibold text-[var(--color-neutral-800)]">First mile</h3>

        <div className={erpForm.grid3}>
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Controller
                name="shipper.party_id"
                control={control}
                render={({ field }) => (
                  <SearchableSelect
                    name="shipper_party"
                    label="Shipper (party master)"
                    options={shipperOpts}
                    value={field.value || ''}
                    onChange={field.onChange}
                    error={errors.shipper?.party_id?.message}
                    required
                  />
                )}
              />
            </div>
            <Link
              to="/parties/new"
              title="Add new shipper"
              className="mb-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--color-primary-600)] text-white hover:bg-[var(--color-primary-700)]"
            >
              <Plus className="h-4 w-4" aria-hidden />
              <span className="sr-only">Add shipper</span>
            </Link>
          </div>
          <D2dField label="Company">
            <input className={erpForm.input} {...register('shipper.company')} />
          </D2dField>
          <D2dField label="Contact person">
            <input className={erpForm.input} {...register('shipper.contact_person')} />
          </D2dField>
          <D2dField label="Phone">
            <input className={erpForm.input} {...register('shipper.phone')} />
          </D2dField>
          <D2dField label="Email">
            <input className={erpForm.input} type="email" {...register('shipper.email')} />
          </D2dField>
          <D2dField label="Pickup / stuffing street">
            <input className={erpForm.input} {...register('pickup_address.street')} />
          </D2dField>
          <D2dField label="City">
            <input className={erpForm.input} {...register('pickup_address.city')} />
          </D2dField>
          <D2dField label="Postal code">
            <input className={erpForm.input} {...register('pickup_address.postal_code')} />
          </D2dField>
          <D2dField label="Country">
            <input className={erpForm.input} {...register('pickup_address.country')} />
          </D2dField>
          <D2dField label="Empty container pickup / cargo ready date">
            <input type="date" className={erpForm.input} {...register('cargo_ready_date')} />
          </D2dField>
          <D2dField label="Time window">
            <input
              className={erpForm.input}
              placeholder="e.g. 08:00–17:00"
              {...register('cargo_ready_time_window')}
            />
          </D2dField>
          {isFcl ? (
            <D2dField label="Origin drayage / pickup type (FCL)">
              <select className={erpForm.input} {...register('origin_drayage_fcl')}>
                <option value="">—</option>
                <option value="FACTORY_LIVE_LOAD">Factory stuffing — Live load</option>
                <option value="FACTORY_DROP_PICK">Factory stuffing — Drop & pick</option>
                <option value="CFS_PORT_STUFFING">CFS / Port stuffing</option>
              </select>
            </D2dField>
          ) : (
            <D2dField label="Origin pickup type (LCL)">
              <select className={erpForm.input} {...register('origin_drayage_lcl')}>
                <option value="">—</option>
                <option value="BOX_TRUCK_TO_CFS">Box truck to origin CFS</option>
                <option value="FLATBED_TO_CFS">Flatbed to origin CFS</option>
              </select>
            </D2dField>
          )}
        </div>
        {!isFcl ? (
          <div className="mt-2 flex flex-wrap gap-4">
            <D2dCheck
              label="Liftgate required"
              checked={watch('origin_liftgate')}
              onChange={(v) => setValue('origin_liftgate', v)}
            />
            <D2dCheck
              label="Forklift available"
              checked={watch('origin_forklift_available')}
              onChange={(v) => setValue('origin_forklift_available', v)}
            />
          </div>
        ) : null}
      </div>
      ) : null}

      {step === 2 ? (
      <div className="space-y-5">
        <h3 className="text-sm font-semibold text-[var(--color-neutral-800)]">Last mile</h3>

        <div className={erpForm.grid3}>
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Controller
                name="consignee.party_id"
                control={control}
                render={({ field }) => (
                  <SearchableSelect
                    name="consignee_party"
                    label="Consignee (party master)"
                    options={shipperOpts}
                    value={field.value || ''}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>
            <Link
              to="/parties/new"
              title="Add new consignee"
              className="mb-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--color-primary-600)] text-white hover:bg-[var(--color-primary-700)]"
            >
              <Plus className="h-4 w-4" aria-hidden />
              <span className="sr-only">Add consignee</span>
            </Link>
          </div>
          <D2dField label="Company">
            <input className={erpForm.input} {...register('consignee.company')} />
          </D2dField>
          <D2dField label="Contact person">
            <input className={erpForm.input} {...register('consignee.contact_person')} />
          </D2dField>
          <D2dField label="Phone">
            <input className={erpForm.input} {...register('consignee.phone')} />
          </D2dField>
          <D2dField label="Email">
            <input className={erpForm.input} type="email" {...register('consignee.email')} />
          </D2dField>
          <D2dField label="Importer tax / NTN / EIN">
            <input className={erpForm.input} {...register('consignee.tax_id')} />
          </D2dField>
          <D2dField label="Final delivery street">
            <input className={erpForm.input} {...register('delivery_address.street')} />
          </D2dField>
          <D2dField label="City">
            <input className={erpForm.input} {...register('delivery_address.city')} />
          </D2dField>
          <D2dField label="Postal code">
            <input className={erpForm.input} {...register('delivery_address.postal_code')} />
          </D2dField>
          <D2dField label="Country">
            <input className={erpForm.input} {...register('delivery_address.country')} />
          </D2dField>
          {isFcl ? (
            <D2dField label="Destination drayage (FCL)">
              <select className={erpForm.input} {...register('dest_drayage_fcl')}>
                <option value="">—</option>
                <option value="LIVE_UNLOAD">Live unload at consignee door</option>
                <option value="DROP_PICK">Drop & pick container</option>
                <option value="DESTUFF_CFS_LOOSE">De-stuff at dest CFS & deliver loose</option>
              </select>
            </D2dField>
          ) : (
            <D2dField label="Destination delivery (LCL)">
              <select className={erpForm.input} {...register('dest_drayage_lcl')}>
                <option value="DECONSOL_CFS_BOX_TRUCK">
                  Deconsolidation at dest CFS + box truck delivery
                </option>
              </select>
            </D2dField>
          )}
        </div>
        {!isFcl ? (
          <div className="mt-2 flex flex-wrap gap-4">
            <D2dCheck
              label="Liftgate required"
              checked={watch('dest_liftgate')}
              onChange={(v) => setValue('dest_liftgate', v)}
            />
            <D2dCheck
              label="Appointment required"
              checked={watch('dest_appointment_required')}
              onChange={(v) => setValue('dest_appointment_required', v)}
            />
            <D2dCheck
              label="Residential delivery"
              checked={watch('dest_residential')}
              onChange={(v) => setValue('dest_residential', v)}
            />
          </div>
        ) : null}
      </div>
      ) : null}

      {step === 3 ? (
      <div className="space-y-5">
        <h3 className="text-sm font-semibold text-[var(--color-neutral-800)]">Cargo</h3>
      {isFcl ? (
        <div>

          {errors.containers?.message || errors.containers?.root?.message ? (
            <p className={erpForm.fieldError}>
              {errors.containers?.message || errors.containers?.root?.message}
            </p>
          ) : null}
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[var(--fresa-border,#C9D3DF)] text-left text-[11px] uppercase tracking-wide text-[var(--color-neutral-500)]">
                  <th className="px-2 py-1.5">Size / type</th>
                  <th className="px-2 py-1.5">Qty</th>
                  <th className="px-2 py-1.5">Est. cargo wt/ctr (kg)</th>
                  <th className="px-2 py-1.5">Temp °C (reefer)</th>
                  <th className="w-10 px-2 py-1.5" />
                </tr>
              </thead>
              <tbody>
                {containersArray.fields.map((field, index) => {
                  const size = containers[index]?.size_type;
                  return (
                    <tr key={field.id} className="border-b border-[var(--fresa-border,#C9D3DF)]">
                      <td className="px-2 py-1">
                        <select
                          className={erpForm.input}
                          {...register(`containers.${index}.size_type` as const)}
                        >
                          {containerSizeOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                          {/* Keep current value visible if master list no longer includes it */}
                          {size &&
                          !containerSizeOptions.some((o) => o.value === size) ? (
                            <option value={size}>{size}</option>
                          ) : null}
                        </select>
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          min={1}
                          className={erpForm.input}
                          {...register(`containers.${index}.quantity` as const, {
                            valueAsNumber: true,
                          })}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          min={0}
                          className={erpForm.input}
                          {...register(`containers.${index}.estimated_cargo_weight_kg` as const, {
                            valueAsNumber: true,
                          })}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          step="0.1"
                          className={erpForm.input}
                          placeholder={
                            size && isReeferSize(size) ? 'e.g. -18' : 'Optional'
                          }
                          title={
                            size && !isReeferSize(size)
                              ? 'Optional — used for reefer sizes'
                              : 'Reefer set temperature (°C)'
                          }
                          {...register(`containers.${index}.temperature_c` as const, {
                            setValueAs: (v) => {
                              if (v === '' || v == null) return null;
                              const n = typeof v === 'number' ? v : Number(v);
                              return Number.isFinite(n) ? n : null;
                            },
                          })}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <button
                          type="button"
                          className="rounded p-1 text-[var(--color-danger-600)]"
                          disabled={containersArray.fields.length <= 1}
                          onClick={() => containersArray.remove(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="mt-2"
            leftIcon={<Plus />}
            onClick={() =>
              containersArray.append({
                local_id: newLocalId('ctr'),
                size_type: defaultContainerSize,
                quantity: 1,
                estimated_cargo_weight_kg: 0,
                temperature_c: null,
              })
            }
          >
            Add container row
          </Button>
          <div className="mt-3">
            <D2dSummaryBox
              title="FCL summary"
              rows={[
                {
                  key: 'ctr',
                  label: 'Total containers',
                  value: ctrSummary.totalContainers,
                },
                { key: 'teu', label: 'Total TEUs', value: ctrSummary.totalTeus },
                {
                  key: 'gross',
                  label: 'Total gross cargo weight (kg)',
                  value: ctrSummary.totalGrossCargoWeightKg,
                },
              ]}
            />
          </div>
        </div>
      ) : (
        <div>

          {errors.packages?.message || errors.packages?.root?.message ? (
            <p className={erpForm.fieldError}>
              {errors.packages?.message || errors.packages?.root?.message}
            </p>
          ) : null}
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[var(--fresa-border,#C9D3DF)] text-left text-[11px] uppercase tracking-wide text-[var(--color-neutral-500)]">
                  <th className="px-2 py-1.5">Packages</th>
                  <th className="px-2 py-1.5">Pkg type</th>
                  <th className="px-2 py-1.5">L (cm)</th>
                  <th className="px-2 py-1.5">W (cm)</th>
                  <th className="px-2 py-1.5">H (cm)</th>
                  <th className="px-2 py-1.5">Gross wt (kg)</th>
                  <th className="px-2 py-1.5">Row CBM</th>
                  <th className="w-10 px-2 py-1.5" />
                </tr>
              </thead>
              <tbody>
                {packagesArray.fields.map((field, index) => {
                  const row = packages[index];
                  return (
                    <tr key={field.id} className="border-b border-[var(--fresa-border,#C9D3DF)]">
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          min={1}
                          className={erpForm.input}
                          {...register(`packages.${index}.packages` as const, {
                            valueAsNumber: true,
                          })}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <select
                          className={erpForm.input}
                          {...register(`packages.${index}.pkg_type` as const)}
                        >
                          <option value="PALLET">Pallets</option>
                          <option value="CRATE">Crates</option>
                          <option value="CARTON">Cartons</option>
                          <option value="BAG">Bags</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          className={erpForm.input}
                          {...register(`packages.${index}.length_cm` as const, {
                            valueAsNumber: true,
                          })}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          className={erpForm.input}
                          {...register(`packages.${index}.width_cm` as const, {
                            valueAsNumber: true,
                          })}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          className={erpForm.input}
                          {...register(`packages.${index}.height_cm` as const, {
                            valueAsNumber: true,
                          })}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          className={erpForm.input}
                          {...register(`packages.${index}.gross_weight_kg` as const, {
                            valueAsNumber: true,
                          })}
                        />
                      </td>
                      <td className="px-2 py-1 text-[var(--color-neutral-600)]">
                        {row ? seaRowCbm(row).toFixed(3) : '—'}
                      </td>
                      <td className="px-2 py-1">
                        <button
                          type="button"
                          className="rounded p-1 text-[var(--color-danger-600)]"
                          disabled={packagesArray.fields.length <= 1}
                          onClick={() => packagesArray.remove(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="mt-2"
            leftIcon={<Plus />}
            onClick={() =>
              packagesArray.append({
                local_id: newLocalId('pkg'),
                packages: 1,
                pkg_type: 'PALLET',
                length_cm: 0,
                width_cm: 0,
                height_cm: 0,
                gross_weight_kg: 0,
              })
            }
          >
            Add package row
          </Button>
          <div className="mt-3">
            <D2dSummaryBox
              title="LCL summary"
              highlightKey="wm"
              rows={[
                { key: 'pkg', label: 'Total packages', value: pkgSummary.totalPackages },
                { key: 'cbm', label: 'Total volume (CBM)', value: pkgSummary.totalCbm },
                {
                  key: 'gross',
                  label: 'Total gross weight (kg)',
                  value: pkgSummary.totalGrossWeightKg,
                },
                {
                  key: 'wm',
                  label: 'Chargeable revenue tons (W/M)',
                  value: pkgSummary.chargeableRevenueTons,
                },
              ]}
            />
          </div>
        </div>
      )}
      </div>
      ) : null}

      {step === 4 ? (
      <div className="space-y-5">
        <h3 className="text-sm font-semibold text-[var(--color-neutral-800)]">Compliance</h3>

        <div className={erpForm.grid3}>
          <D2dField label="Commodity description" error={errors.commodity?.message}>
            <textarea className={erpForm.textarea} {...register('commodity')} />
          </D2dField>
          <D2dField label="HS code">
            <input className={erpForm.input} {...register('hs_code')} />
          </D2dField>
          <D2dField label="Cargo value">
            <input
              type="number"
              min={0}
              step="0.01"
              className={erpForm.input}
              {...register('customs_value', { valueAsNumber: true })}
            />
          </D2dField>
          <D2dField label="Currency">
            <input className={erpForm.input} {...register('currency_code')} />
          </D2dField>
        </div>
        <div className="mt-2 flex flex-wrap gap-4">
          <D2dCheck
            label="IMO dangerous goods (IMDG)"
            checked={isImdg}
            onChange={(v) => setValue('is_imdg', v)}
          />
          <D2dCheck
            label="Out-of-gauge / overweight road permit needed"
            checked={watch('oog_overweight_permit')}
            onChange={(v) => setValue('oog_overweight_permit', v)}
          />
          <D2dCheck
            label="Fumigation / ISPM-15 wood packaging certificate required"
            checked={watch('fumigation_ispm15')}
            onChange={(v) => setValue('fumigation_ispm15', v)}
          />
        </div>
        {isImdg ? (
          <div className={`${erpForm.grid3} mt-2`}>
            <D2dField label="UN number" error={errors.imdg_un_number?.message}>
              <input className={erpForm.input} {...register('imdg_un_number')} />
            </D2dField>
            <D2dField label="IMO class" error={errors.imdg_class?.message}>
              <input className={erpForm.input} {...register('imdg_class')} />
            </D2dField>
            <D2dField label="Flashpoint">
              <input className={erpForm.input} {...register('imdg_flashpoint')} />
            </D2dField>
          </div>
        ) : null}
        <div className={`${erpForm.grid3} mt-3`}>
          <D2dField label="Origin export clearance">
            <select className={erpForm.input} {...register('origin_export_clearance')}>
              <option value="">—</option>
              <option value="INCLUDED">Included</option>
              <option value="BY_SHIPPER">By shipper</option>
            </select>
          </D2dField>
          <D2dField label="Destination import clearance">
            <select className={erpForm.input} {...register('destination_import_clearance')}>
              <option value="">—</option>
              <option value="INCLUDED">Included</option>
              <option value="BY_CONSIGNEE">By consignee</option>
            </select>
          </D2dField>
          <div className="flex items-end pb-1">
            <D2dCheck
              label="Marine cargo insurance"
              checked={watch('cargo_insurance')}
              onChange={(v) => setValue('cargo_insurance', v)}
            />
          </div>
        </div>
        <p className="mt-3 text-[12px] text-[var(--color-neutral-500)]">
          Document attachments (Commercial Invoice, Packing List, HBL/MBL Instructions, VGM,
          Certificate of Origin, MSDS) — upload from the job Documents tab after create.
        </p>
        <D2dField label="Internal notes">
          <textarea className={erpForm.textarea} {...register('notes')} />
        </D2dField>
      </div>
      ) : null}
      </D2dWizardShell>
    </form>
  );
}
