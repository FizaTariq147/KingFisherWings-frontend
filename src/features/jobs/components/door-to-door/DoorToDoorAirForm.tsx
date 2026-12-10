import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Controller, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { erpForm } from '@/lib/erpForm';
import { useAppForm } from '@/lib/validation';
import { SearchableSelect } from '@/features/masters/components/SearchableSelect';
import { MasterPlaceSelect } from '@/features/masters/components/MasterPlaceSelect';
import { MASTER_PATHS } from '@/features/masters/api/masterPaths';
import { useMasterOptions } from '@/features/masters/hooks/useMasterResource';
import { useParties } from '@/features/parties/hooks/useParties';
import { useJobs } from '../../hooks/useJobs';
import {
  defaultD2dAirFormValues,
  d2dAirFormSchema,
  type D2dAirFormSchema,
} from '../../schemas/d2d.schema';
import type { CreateJobFormValues } from '../../types/job.types';
import {
  airRowGrossKg,
  airRowVolumetricKg,
  newLocalId,
  summarizeAirPackages,
} from '../../utils/d2dCalculations';
import { d2dAirToCreatePayload } from '../../utils/d2dToCreateJobPayload';
import type { UpsertD2dAirDetailsApiDto } from '../../utils/toUpsertD2dDetailsDto';
import { D2dCheck, D2dField, D2dSummaryBox } from './D2dFormSection';
import { D2dWizardShell } from './d2dWizardChrome';
import { D2D_CREATE_WIZARD_STEPS } from '../../constants/jobWizard.constants';
import { isUuid } from '@/lib/isUuid';

type Props = {
  isSubmitting?: boolean;
  onCancel: () => void;
  onSubmit: (payload: {
    job: CreateJobFormValues;
    d2d_air_details: UpsertD2dAirDetailsApiDto;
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

export function DoorToDoorAirForm({ isSubmitting, onCancel, onSubmit }: Props) {
  const { data: partiesResult } = useParties({ page: 1, limit: 100, order: 'asc' });
  const { data: branches = [] } = useMasterOptions('branches', MASTER_PATHS.branches, true);
  const consolQuery = useJobs({
    page: 1,
    limit: 50,
    job_types: ['AIR_EXPORT'],
    masters_only: true,
  });

  const form = useAppForm<D2dAirFormSchema>({
    resolver: zodResolver(d2dAirFormSchema),
    defaultValues: defaultD2dAirFormValues(),
  });
  const [step, setStep] = useState(0);
  const {
    register,
    control,
    watch,
    handleSubmit,
    setValue,
    trigger,
    formState: { errors },
  } = form;

  const { fields, append, remove } = useFieldArray({ control, name: 'packages' });
  const packages = watch('packages') ?? [];
  const isDg = watch('is_dg');
  const summary = useMemo(() => summarizeAirPackages(packages), [packages]);


  const totalSteps = D2D_CREATE_WIZARD_STEPS.length;
  const goNext = async () => {
    const fieldsByStep: string[][] = [
      ['origin_port_id', 'dest_port_id'],
      ['shipper.party_id'],
      [],
      ['packages'],
      ['commodity'],
    ];
    const fields = fieldsByStep[step] ?? [];
    if (fields.length) {
      const ok = await trigger(fields as never);
      if (!ok) return;
    }
    if (step >= totalSteps - 1) {
      await handleSubmit(async (values) => {
        await onSubmit(d2dAirToCreatePayload(values));
      })();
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

        <div className={erpForm.grid3}>
          <D2dField label="Booking reference / Job No" hint="Auto-generated on save (D2D-AIR-…)">
            <input className={erpForm.input} disabled value="Auto on create" readOnly />
          </D2dField>
          <Controller
            name="master_console_id"
            control={control}
            render={({ field }) => (
              <SearchableSelect
                name="master_console_id"
                label="Consolidation link (optional MAWB / master)"
                options={consolOpts}
                value={field.value || ''}
                onChange={field.onChange}
                placeholder="Standalone / select master"
              />
            )}
          />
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
          <D2dField label="Incoterms" error={errors.incoterms?.message}>
            <select className={erpForm.input} {...register('incoterms')}>
              <option value="">—</option>
              {(['EXW', 'FCA', 'CPT', 'CIP', 'DAP', 'DDP'] as const).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </D2dField>
          <D2dField label="Air service level">
            <select className={erpForm.input} {...register('air_service_level')}>
              <option value="EXPRESS_NFO">Express / Next Flight Out</option>
              <option value="STANDARD_AIR">Standard Air Cargo</option>
              <option value="DEFERRED_CONSOLIDATION">Deferred Consolidation</option>
            </select>
          </D2dField>
          <D2dField label="Target flight / ETD">
            <input type="date" className={erpForm.input} {...register('etd')} />
          </D2dField>
          <Controller
            name="origin_port_id"
            control={control}
            render={({ field }) => (
              <MasterPlaceSelect
                name="origin_port_id"
                label="Origin airport (POL)"
                value={field.value || ''}
                onChange={field.onChange}
                jobType="DOOR_TO_DOOR_AIR"
                error={errors.origin_port_id?.message}
                required
                placeholder="IATA search e.g. LHE, KHI"
              />
            )}
          />
          <Controller
            name="dest_port_id"
            control={control}
            render={({ field }) => (
              <MasterPlaceSelect
                name="dest_port_id"
                label="Destination airport (POD)"
                value={field.value || ''}
                onChange={field.onChange}
                jobType="DOOR_TO_DOOR_AIR"
                error={errors.dest_port_id?.message}
                required
                excludeId={watch('origin_port_id')}
                placeholder="IATA search e.g. LHR, DXB"
              />
            )}
          />
        </div>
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
                    placeholder="Select shipper"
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
          <D2dField label="Email" error={errors.shipper?.email?.message}>
            <input className={erpForm.input} type="email" {...register('shipper.email')} />
          </D2dField>
        </div>
        <div className={`${erpForm.grid3} mt-2`}>
          <D2dField label="Pickup street">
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
          <D2dField label="Pickup date">
            <input type="date" className={erpForm.input} {...register('pickup_date')} />
          </D2dField>
          <D2dField label="Time window">
            <input
              className={erpForm.input}
              placeholder="e.g. 09:00–12:00"
              {...register('pickup_time_window')}
            />
          </D2dField>
          <D2dField label="First-mile vehicle">
            <select className={erpForm.input} {...register('first_mile_vehicle')}>
              <option value="VAN">Van</option>
              <option value="BOX_TRUCK">Box Truck</option>
            </select>
          </D2dField>
        </div>
        <div className="mt-2 flex flex-wrap gap-4">
          <D2dCheck
            label="Tail-lift / Liftgate needed"
            checked={watch('first_mile_tail_lift')}
            onChange={(v) => setValue('first_mile_tail_lift', v)}
          />
          <D2dCheck
            label="No loading dock at shipper"
            checked={watch('first_mile_no_loading_dock')}
            onChange={(v) => setValue('first_mile_no_loading_dock', v)}
          />
          <D2dCheck
            label="Airport security screening required"
            checked={watch('first_mile_airport_screening')}
            onChange={(v) => setValue('first_mile_airport_screening', v)}
          />
        </div>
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
                    placeholder="Select consignee"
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
          <D2dField label="Importer tax / VAT / EORI">
            <input className={erpForm.input} {...register('consignee.tax_id')} />
          </D2dField>
          <D2dField label="Delivery street">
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
        </div>
        <div className="mt-2 flex flex-wrap gap-4">
          <D2dCheck
            label="Tail-lift / Liftgate needed"
            checked={watch('last_mile_tail_lift')}
            onChange={(v) => setValue('last_mile_tail_lift', v)}
          />
          <D2dCheck
            label="Residential / non-commercial delivery"
            checked={watch('last_mile_residential')}
            onChange={(v) => setValue('last_mile_residential', v)}
          />
          <D2dCheck
            label="Delivery appointment required"
            checked={watch('last_mile_appointment_required')}
            onChange={(v) => setValue('last_mile_appointment_required', v)}
          />
          <D2dCheck
            label="Inside delivery"
            checked={watch('last_mile_inside_delivery')}
            onChange={(v) => setValue('last_mile_inside_delivery', v)}
          />
        </div>
      </div>
      ) : null}

      {step === 3 ? (
      <div className="space-y-5">
        <h3 className="text-sm font-semibold text-[var(--color-neutral-800)]">Cargo</h3>
        <p className="text-xs text-[var(--color-neutral-500)]">Chargeable weight = MAX(gross, volumetric). Volumetric = L×W×H×pieces ÷ 6000.</p>

        {errors.packages?.message || errors.packages?.root?.message ? (
          <p className={erpForm.fieldError}>
            {errors.packages?.message || errors.packages?.root?.message}
          </p>
        ) : null}
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[var(--fresa-border,#C9D3DF)] text-left text-[11px] uppercase tracking-wide text-[var(--color-neutral-500)]">
                <th className="px-2 py-1.5">Pieces</th>
                <th className="px-2 py-1.5">Pkg type</th>
                <th className="px-2 py-1.5">L (cm)</th>
                <th className="px-2 py-1.5">W (cm)</th>
                <th className="px-2 py-1.5">H (cm)</th>
                <th className="px-2 py-1.5">Gross wt/pc (kg)</th>
                <th className="px-2 py-1.5">Row vol wt</th>
                <th className="px-2 py-1.5">Row gross</th>
                <th className="w-10 px-2 py-1.5" />
              </tr>
            </thead>
            <tbody>
              {fields.map((field, index) => {
                const row = packages[index];
                return (
                  <tr key={field.id} className="border-b border-[var(--fresa-border,#C9D3DF)]">
                    <td className="px-2 py-1">
                      <input
                        type="number"
                        min={1}
                        className={erpForm.input}
                        {...register(`packages.${index}.pieces` as const, { valueAsNumber: true })}
                      />
                    </td>
                    <td className="px-2 py-1">
                      <select
                        className={erpForm.input}
                        {...register(`packages.${index}.pkg_type` as const)}
                      >
                        <option value="CARTON">Carton</option>
                        <option value="PALLET">Pallet</option>
                        <option value="CRATE">Crate</option>
                        <option value="BAG">Bag</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </td>
                    <td className="px-2 py-1">
                      <input
                        type="number"
                        min={0}
                        step="0.1"
                        className={erpForm.input}
                        {...register(`packages.${index}.length_cm` as const, {
                          valueAsNumber: true,
                        })}
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        type="number"
                        min={0}
                        step="0.1"
                        className={erpForm.input}
                        {...register(`packages.${index}.width_cm` as const, {
                          valueAsNumber: true,
                        })}
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        type="number"
                        min={0}
                        step="0.1"
                        className={erpForm.input}
                        {...register(`packages.${index}.height_cm` as const, {
                          valueAsNumber: true,
                        })}
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        className={erpForm.input}
                        {...register(`packages.${index}.gross_wt_per_piece_kg` as const, {
                          valueAsNumber: true,
                        })}
                      />
                    </td>
                    <td className="px-2 py-1 text-[var(--color-neutral-600)]">
                      {row ? airRowVolumetricKg(row).toFixed(3) : '—'}
                    </td>
                    <td className="px-2 py-1 text-[var(--color-neutral-600)]">
                      {row ? airRowGrossKg(row).toFixed(3) : '—'}
                    </td>
                    <td className="px-2 py-1">
                      <button
                        type="button"
                        className="rounded p-1 text-[var(--color-danger-600)] hover:bg-[var(--color-danger-50)]"
                        disabled={fields.length <= 1}
                        onClick={() => remove(index)}
                        aria-label="Remove row"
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
        <div className="mt-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<Plus />}
            onClick={() =>
              append({
                local_id: newLocalId('pkg'),
                pieces: 1,
                pkg_type: 'CARTON',
                length_cm: 0,
                width_cm: 0,
                height_cm: 0,
                gross_wt_per_piece_kg: 0,
              })
            }
          >
            Add package row
          </Button>
        </div>
        <div className="mt-3">
          <D2dSummaryBox
            title="Auto-calculated summary (read-only)"
            highlightKey="chargeable"
            rows={[
              { key: 'pieces', label: 'Total pieces', value: summary.totalPieces },
              {
                key: 'gross',
                label: 'Total gross weight (kg)',
                value: summary.totalGrossWeightKg,
              },
              {
                key: 'vol',
                label: 'Total volumetric weight (kg)',
                value: summary.totalVolumetricWeightKg,
              },
              {
                key: 'chargeable',
                label: 'Chargeable weight (kg)',
                value: summary.chargeableWeightKg,
              },
            ]}
          />
        </div>
      </div>
      ) : null}

      {step === 4 ? (
      <div className="space-y-5">
        <h3 className="text-sm font-semibold text-[var(--color-neutral-800)]">Compliance</h3>

        <div className={erpForm.grid3}>
          <D2dField
            label="Nature of goods / commodity"
            error={errors.commodity?.message}
          >
            <textarea className={erpForm.textarea} {...register('commodity')} />
          </D2dField>
          <D2dField label="HS code (6–10 digits)">
            <input className={erpForm.input} {...register('hs_code')} />
          </D2dField>
          <D2dField label="Declared customs value">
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
          <D2dField label="Known shipper">
            <select
              className={erpForm.input}
              value={
                watch('known_shipper') === true
                  ? 'yes'
                  : watch('known_shipper') === false
                    ? 'no'
                    : ''
              }
              onChange={(e) => {
                const v = e.target.value;
                setValue(
                  'known_shipper',
                  v === 'yes' ? true : v === 'no' ? false : null,
                );
              }}
            >
              <option value="">—</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </D2dField>
          <D2dField label="Lithium batteries">
            <select className={erpForm.input} {...register('lithium_batteries')}>
              <option value="NONE">None</option>
              <option value="PI965">PI965</option>
              <option value="PI966">PI966</option>
              <option value="PI967">PI967</option>
            </select>
          </D2dField>
          <D2dField label="Stackable cargo">
            <select
              className={erpForm.input}
              value={
                watch('stackable') === true ? 'yes' : watch('stackable') === false ? 'no' : ''
              }
              onChange={(e) => {
                const v = e.target.value;
                setValue('stackable', v === 'yes' ? true : v === 'no' ? false : null);
              }}
            >
              <option value="">—</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </D2dField>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <D2dCheck
            label="Dangerous goods (IATA DGR)"
            checked={isDg}
            onChange={(v) => setValue('is_dg', v)}
          />
        </div>
        {isDg ? (
          <div className={`${erpForm.grid3} mt-2`}>
            <D2dField label="UN number" error={errors.dg_un_number?.message}>
              <input className={erpForm.input} {...register('dg_un_number')} />
            </D2dField>
            <D2dField label="Class" error={errors.dg_class?.message}>
              <input className={erpForm.input} {...register('dg_class')} />
            </D2dField>
            <D2dField label="Packing group">
              <input className={erpForm.input} {...register('dg_packing_group')} />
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
              label="Cargo insurance"
              checked={watch('cargo_insurance')}
              onChange={(v) => setValue('cargo_insurance', v)}
            />
          </div>
        </div>
        <p className="mt-3 text-[12px] text-[var(--color-neutral-500)]">
          Document attachments (Commercial Invoice, Packing List, HAWB Draft, MSDS) — upload from
          the job Documents tab after create. BE should accept the kinds listed in the D2D
          contract.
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
