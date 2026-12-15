import { Controller, type Control, type UseFormRegister, type UseFormWatch } from 'react-hook-form';
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/features/masters/components/SearchableSelect';
import { JobSearchSelect } from '@/features/shared/entity-search';
import { isUuid } from '@/lib/isUuid';
import {
  SERVICE_CLEARANCE_TYPE_LABELS,
  SERVICE_CLEARANCE_TYPES,
  SERVICE_DOCUMENT_CERTIFICATE_LABELS,
  SERVICE_DOCUMENT_CERTIFICATE_TYPES,
  SERVICE_JOB_CATEGORIES,
  SERVICE_JOB_CATEGORY_LABELS,
  SERVICE_PACKAGE_TYPE_LABELS,
  SERVICE_PACKAGE_TYPES,
  SERVICE_PORT_LOCATION_OPTIONS,
  SERVICE_VEHICLE_TYPE_LABELS,
  SERVICE_VEHICLE_TYPES,
  SERVICE_WAREHOUSE_TASK_LABELS,
  SERVICE_WAREHOUSE_TASKS,
  type ServiceJobCategory,
  type ServiceWarehouseTask,
} from '../../constants/serviceJob.constants';
import type { CreateJobFormValues, JobServiceJobDetail } from '../../types/job.types';

const selectClass =
  'h-9 w-full rounded-md border border-[var(--color-neutral-200)] bg-white px-3 text-sm focus:outline-none focus:border-[var(--color-primary-500)]';
const labelClass = 'text-xs font-medium text-[var(--color-neutral-500)]';

type Props = {
  control: Control<CreateJobFormValues>;
  register: UseFormRegister<CreateJobFormValues>;
  watch: UseFormWatch<CreateJobFormValues>;
  vendorOpts: Array<{ value: string; label: string }>;
  /** Optional field error lookup. */
  fieldError?: (name: string) => string | undefined;
  /** Category / ops fields (wizard Job info). Default true. */
  showOperationalDetails?: boolean;
  /** Commodity / packages / weight (wizard Container / Consignment). Default true. */
  showCargoSummary?: boolean;
};

function detailsOf(watch: UseFormWatch<CreateJobFormValues>): JobServiceJobDetail {
  const raw = watch('service_job_details');
  return raw && typeof raw === 'object' ? (raw as JobServiceJobDetail) : {};
}

/**
 * Category-driven Service Job operational fields (create/edit).
 * Header parties / branch stay in JobForm; this owns Section B + cargo extras.
 */
export function ServiceJobDetailsFields({
  control,
  register,
  watch,
  vendorOpts,
  fieldError,
  showOperationalDetails = true,
  showCargoSummary = true,
}: Props) {
  const details = detailsOf(watch);
  const category = (details.service_category || '') as ServiceJobCategory | '';

  const patchDetails = (
    onChange: (v: JobServiceJobDetail) => void,
    patch: Partial<JobServiceJobDetail>,
  ) => {
    onChange({ ...details, ...patch });
  };

  const toggleTask = (
    onChange: (v: JobServiceJobDetail) => void,
    task: ServiceWarehouseTask,
    checked: boolean,
  ) => {
    const current = Array.isArray(details.warehouse_tasks) ? [...details.warehouse_tasks] : [];
    const next = checked
      ? Array.from(new Set([...current, task]))
      : current.filter((t) => t !== task);
    patchDetails(onChange, { warehouse_tasks: next });
  };

  return (
    <div className="space-y-5">
      {showOperationalDetails ? (
      <>
      <div>
        <h3 className="mb-3 text-sm font-semibold text-[var(--color-neutral-800)]">
          Service job header
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="service_job_details"
            control={control}
            render={({ field }) => (
              <div className="space-y-1">
                <label className={labelClass} htmlFor="srv-job-date">
                  Job date
                </label>
                <input
                  id="srv-job-date"
                  type="date"
                  className={selectClass}
                  value={details.job_date || ''}
                  onChange={(e) =>
                    patchDetails(field.onChange, { job_date: e.target.value || undefined })
                  }
                />
              </div>
            )}
          />
          <Input
            id="srv-client-ref"
            label="Customer reference / PO No"
            error={fieldError?.('client_reference_no')}
            {...register('client_reference_no')}
            placeholder="Client PO / reference"
          />
          <Controller
            name="service_job_details"
            control={control}
            render={({ field }) => (
              <div className="space-y-1 sm:col-span-2">
                <label className={labelClass} htmlFor="srv-category">
                  Service category <span className="text-[var(--color-danger-500)]">*</span>
                </label>
                <select
                  id="srv-category"
                  className={selectClass}
                  value={details.service_category || ''}
                  onChange={(e) =>
                    patchDetails(field.onChange, {
                      service_category: e.target.value || undefined,
                    })
                  }
                >
                  <option value="">Select category…</option>
                  {SERVICE_JOB_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {SERVICE_JOB_CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          />
          <Controller
            name="service_job_details"
            control={control}
            render={({ field }) => (
              <div className="space-y-1 sm:col-span-2">
                <JobSearchSelect
                  name="linked_freight_job_id"
                  label="Linked freight job (optional)"
                  value={
                    details.linked_freight_job_id && isUuid(details.linked_freight_job_id)
                      ? details.linked_freight_job_id
                      : ''
                  }
                  onChange={(id) =>
                    patchDetails(field.onChange, {
                      linked_freight_job_id: id || undefined,
                    })
                  }
                  placeholder="Link Air / Sea / D2D job…"
                />
              </div>
            )}
          />
        </div>
      </div>

      {category === 'CUSTOMS_CLEARANCE_ONLY' ? (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-[var(--color-neutral-800)]">
            Customs clearance details
          </h3>
          <Controller
            name="service_job_details"
            control={control}
            render={({ field }) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <fieldset className="sm:col-span-2 space-y-2">
                  <legend className={labelClass}>Clearance type</legend>
                  <div className="flex flex-wrap gap-3">
                    {SERVICE_CLEARANCE_TYPES.map((t) => (
                      <label key={t} className="inline-flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name="srv-clearance-type"
                          checked={details.clearance_type === t}
                          onChange={() => patchDetails(field.onChange, { clearance_type: t })}
                        />
                        {SERVICE_CLEARANCE_TYPE_LABELS[t]}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="space-y-1">
                  <label className={labelClass} htmlFor="srv-port">
                    Port / dry port / airport
                  </label>
                  <select
                    id="srv-port"
                    className={selectClass}
                    value={details.port_location || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        port_location: e.target.value || undefined,
                      })
                    }
                  >
                    <option value="">Select location…</option>
                    {SERVICE_PORT_LOCATION_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className={labelClass} htmlFor="srv-carrier-ref">
                    Carrier document ref (MBL/HBL/MAWB/HAWB)
                  </label>
                  <input
                    id="srv-carrier-ref"
                    className={selectClass}
                    value={details.carrier_document_ref || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        carrier_document_ref: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass} htmlFor="srv-gd">
                    Customs declaration / GD number
                  </label>
                  <input
                    id="srv-gd"
                    className={selectClass}
                    value={details.customs_gd_number || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        customs_gd_number: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass} htmlFor="srv-gd-date">
                    GD filing date
                  </label>
                  <input
                    id="srv-gd-date"
                    type="date"
                    className={selectClass}
                    value={details.gd_filing_date || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        gd_filing_date: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass} htmlFor="srv-clearance-date">
                    Clearance date
                  </label>
                  <input
                    id="srv-clearance-date"
                    type="date"
                    className={selectClass}
                    value={details.clearance_date || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        clearance_date: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <SearchableSelect
                  name="clearing_agent_vendor_id"
                  label="Clearing agent / broker"
                  value={details.clearing_agent_vendor_id || ''}
                  options={vendorOpts}
                  onChange={(id) =>
                    patchDetails(field.onChange, {
                      clearing_agent_vendor_id: id || undefined,
                    })
                  }
                  placeholder="Select vendor…"
                />
              </div>
            )}
          />
        </div>
      ) : null}

      {category === 'LOCAL_TRANSPORT_HAULAGE' ? (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-[var(--color-neutral-800)]">
            Local transport / haulage
          </h3>
          <Controller
            name="service_job_details"
            control={control}
            render={({ field }) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className={labelClass}>Pickup address</label>
                  <input
                    className={selectClass}
                    value={details.pickup_address || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        pickup_address: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Pickup city</label>
                  <input
                    className={selectClass}
                    value={details.pickup_city || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        pickup_city: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className={labelClass}>Pickup contact</label>
                  <input
                    className={selectClass}
                    value={details.pickup_contact || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        pickup_contact: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Drop-off address</label>
                  <input
                    className={selectClass}
                    value={details.dropoff_address || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        dropoff_address: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Drop-off city</label>
                  <input
                    className={selectClass}
                    value={details.dropoff_city || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        dropoff_city: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className={labelClass}>Drop-off contact</label>
                  <input
                    className={selectClass}
                    value={details.dropoff_contact || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        dropoff_contact: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Vehicle / equipment type</label>
                  <select
                    className={selectClass}
                    value={details.vehicle_type || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        vehicle_type: e.target.value || undefined,
                      })
                    }
                  >
                    <option value="">Select…</option>
                    {SERVICE_VEHICLE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {SERVICE_VEHICLE_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Container number(s)</label>
                  <input
                    className={selectClass}
                    value={
                      Array.isArray(details.container_numbers)
                        ? details.container_numbers.join(', ')
                        : details.container_numbers || ''
                    }
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        container_numbers: e.target.value || undefined,
                      })
                    }
                    placeholder="e.g. MSCU1234567, TEMU7654321"
                  />
                </div>
                <SearchableSelect
                  name="transporter_vendor_id"
                  label="Transporter / fleet vendor"
                  value={details.transporter_vendor_id || ''}
                  options={vendorOpts}
                  onChange={(id) =>
                    patchDetails(field.onChange, {
                      transporter_vendor_id: id || undefined,
                    })
                  }
                  placeholder="Select vendor…"
                />
                <div className="space-y-1">
                  <label className={labelClass}>Vehicle reg no</label>
                  <input
                    className={selectClass}
                    value={details.vehicle_reg_no || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        vehicle_reg_no: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Driver contact</label>
                  <input
                    className={selectClass}
                    value={details.driver_contact || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        driver_contact: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Pickup date</label>
                  <input
                    type="date"
                    className={selectClass}
                    value={details.pickup_date || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        pickup_date: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Delivery date (POD)</label>
                  <input
                    type="date"
                    className={selectClass}
                    value={details.delivery_date || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        delivery_date: e.target.value || undefined,
                      })
                    }
                  />
                </div>
              </div>
            )}
          />
        </div>
      ) : null}

      {category === 'WAREHOUSING_VAS' ? (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-[var(--color-neutral-800)]">
            Warehousing &amp; value-added services
          </h3>
          <Controller
            name="service_job_details"
            control={control}
            render={({ field }) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <label className={labelClass}>Warehouse facility</label>
                  <input
                    className={selectClass}
                    value={details.warehouse_facility || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        warehouse_facility: e.target.value || undefined,
                      })
                    }
                    placeholder="Own yard / 3PL bonded…"
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Storage in date</label>
                  <input
                    type="date"
                    className={selectClass}
                    value={details.storage_in_date || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        storage_in_date: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Expected out date</label>
                  <input
                    type="date"
                    className={selectClass}
                    value={details.expected_out_date || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        expected_out_date: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Space / volume</label>
                  <input
                    type="number"
                    step="0.01"
                    className={selectClass}
                    value={details.space_volume ?? ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        space_volume: e.target.value
                          ? Number(e.target.value)
                          : undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Unit</label>
                  <select
                    className={selectClass}
                    value={details.space_unit || 'CBM'}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        space_unit: e.target.value || undefined,
                      })
                    }
                  >
                    <option value="CBM">CBM</option>
                    <option value="SQ_FT">Sq. Ft.</option>
                    <option value="PALLET_POSITIONS">Pallet positions</option>
                  </select>
                </div>
                <fieldset className="sm:col-span-2 space-y-2">
                  <legend className={labelClass}>Tasks required</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {SERVICE_WAREHOUSE_TASKS.map((task) => {
                      const checked = (details.warehouse_tasks || []).includes(task);
                      return (
                        <label key={task} className="inline-flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              toggleTask(field.onChange, task, e.target.checked)
                            }
                          />
                          {SERVICE_WAREHOUSE_TASK_LABELS[task]}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              </div>
            )}
          />
        </div>
      ) : null}

      {category === 'DOCUMENTATION_INSPECTION_FUMIGATION' ? (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-[var(--color-neutral-800)]">
            Documentation / inspection / fumigation
          </h3>
          <Controller
            name="service_job_details"
            control={control}
            render={({ field }) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className={labelClass}>Document / certificate type</label>
                  <select
                    className={selectClass}
                    value={details.document_certificate_type || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        document_certificate_type: e.target.value || undefined,
                      })
                    }
                  >
                    <option value="">Select…</option>
                    {SERVICE_DOCUMENT_CERTIFICATE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {SERVICE_DOCUMENT_CERTIFICATE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Issuing authority</label>
                  <input
                    className={selectClass}
                    value={details.issuing_authority || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        issuing_authority: e.target.value || undefined,
                      })
                    }
                    placeholder="Chamber of Commerce, SGS…"
                  />
                </div>
                <SearchableSelect
                  name="issuing_vendor_id"
                  label="Issuing vendor (optional)"
                  value={details.issuing_vendor_id || ''}
                  options={vendorOpts}
                  onChange={(id) =>
                    patchDetails(field.onChange, {
                      issuing_vendor_id: id || undefined,
                    })
                  }
                  placeholder="Select vendor…"
                />
                <div className="space-y-1">
                  <label className={labelClass}>Certificate / reference number</label>
                  <input
                    className={selectClass}
                    value={details.certificate_reference || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        certificate_reference: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Submission date</label>
                  <input
                    type="date"
                    className={selectClass}
                    value={details.submission_date || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        submission_date: e.target.value || undefined,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelClass}>Issue date</label>
                  <input
                    type="date"
                    className={selectClass}
                    value={details.issue_date || ''}
                    onChange={(e) =>
                      patchDetails(field.onChange, {
                        issue_date: e.target.value || undefined,
                      })
                    }
                  />
                </div>
              </div>
            )}
          />
        </div>
      ) : null}
      </>
      ) : null}

      {showCargoSummary ? (
      <div>
        <h3 className="mb-3 text-sm font-semibold text-[var(--color-neutral-800)]">
          Cargo summary
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            id="srv-commodity"
            label="Commodity description"
            {...register('commodity')}
            className="sm:col-span-2"
          />
          <Input id="srv-hs" label="HS code" {...register('hs_code')} />
          <Input
            id="srv-pieces"
            label="Total packages"
            type="number"
            {...register('pieces', { valueAsNumber: true })}
          />
          <Controller
            name="service_job_details"
            control={control}
            render={({ field }) => (
              <div className="space-y-1">
                <label className={labelClass}>Package type</label>
                <select
                  className={selectClass}
                  value={details.package_type || ''}
                  onChange={(e) =>
                    patchDetails(field.onChange, {
                      package_type: e.target.value || undefined,
                    })
                  }
                >
                  <option value="">Select…</option>
                  {SERVICE_PACKAGE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {SERVICE_PACKAGE_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          />
          <Input
            id="srv-gw"
            label="Gross weight (kg)"
            type="number"
            step="0.001"
            {...register('gross_weight', { valueAsNumber: true })}
          />
          <Input
            id="srv-cbm"
            label="Volume (CBM)"
            type="number"
            step="0.001"
            {...register('volume_cbm', { valueAsNumber: true })}
          />
        </div>
        <p className="mt-2 text-[11px] text-[var(--color-neutral-500)]">
          Upload GD / Gate Pass / POD / certificates from the job Documents tab after create.
        </p>
      </div>
      ) : null}
    </div>
  );
}
