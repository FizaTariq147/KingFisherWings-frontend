import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import {
  formatEditValuesFromPdfData,
  type FormatEditChargeLine,
  type FormatEditValues,
} from '../../utils/saveFormatEditValues';

type Props = {
  open: boolean;
  onClose: () => void;
  data?: InvoiceFormatPdfData | null;
  saving?: boolean;
  error?: string | null;
  onSave: (values: FormatEditValues) => void | Promise<void>;
};

function Field({
  label,
  value,
  onChange,
  multiline,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  multiline?: boolean;
  disabled?: boolean;
}) {
  const id = `format-edit-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  if (multiline) {
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-xs font-medium text-[var(--color-neutral-600)]">
          {label}
        </label>
        <textarea
          id={id}
          rows={2}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-md border border-[var(--fresa-border,#C9D3DF)] bg-[var(--color-bg,#FFFFFF)] px-3 py-2 text-sm text-[var(--color-neutral-800)] focus:outline-none focus:border-[var(--color-primary-500)] focus:ring-1 focus:ring-[var(--color-primary-500)] disabled:bg-[var(--color-neutral-50)] disabled:opacity-60"
        />
      </div>
    );
  }
  return (
    <Input
      label={label}
      id={id}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function CatalogFormatEditValuesPanel({
  open,
  onClose,
  data,
  saving = false,
  error,
  onSave,
}: Props) {
  const [values, setValues] = useState<FormatEditValues>(() => formatEditValuesFromPdfData(data));

  useEffect(() => {
    if (open) setValues(formatEditValuesFromPdfData(data));
  }, [open, data]);

  const setField = <K extends keyof FormatEditValues>(key: K, next: FormatEditValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: next }));
  };

  const setLine = (index: number, patch: Partial<FormatEditChargeLine>) => {
    setValues((prev) => ({
      ...prev,
      lines: prev.lines.map((line, i) => (i === index ? { ...line, ...patch } : line)),
    }));
  };

  const addLine = () => {
    setValues((prev) => ({
      ...prev,
      lines: [...prev.lines, { description: '', qty: '', rate: '', amount: '' }],
    }));
  };

  const removeLine = (index: number) => {
    setValues((prev) => {
      const next = prev.lines.filter((_, i) => i !== index);
      return {
        ...prev,
        lines: next.length
          ? next
          : [{ description: '', qty: '', rate: '', amount: '' }],
      };
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit values"
      size="lg"
      layer="nested"
      contentClassName="bg-white"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void onSave(values)}
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save and regenerate'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 max-h-[min(70vh,720px)] overflow-y-auto pr-1">
        <p className="text-xs text-[var(--color-neutral-500)]">
          Save patches the open invoice and linked job, then regenerates the PDF. Shipper/Consignee
          first line updates job display names only (addresses need party master APIs).
        </p>
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-1.5">
          Backend required (not saved here): Invoice No, Job No, Notify name (needs notify_id),
          Shipper/Consignee address lines, new job charges without charge_code_id, Place of
          receipt/delivery outside SEA FCL/LCL. Ports/vessel/cargo need a linked job_id on the
          invoice. Amount edits derive unit_price when Rate is unchanged.
        </p>
        {error ? (
          <p role="alert" className="text-sm text-[var(--color-danger-600)]">
            {error}
          </p>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Invoice No (backend)"
            value={values.invoiceNumber}
            onChange={() => undefined}
            disabled
          />
          <Field
            label="Job No (backend)"
            value={values.jobNumber}
            onChange={() => undefined}
            disabled
          />
          <Field
            label="Notify (backend — no display name API)"
            value={values.notify}
            onChange={(v) => setField('notify', v)}
            multiline
            disabled
          />
          <Field
            label="Invoice Date"
            value={values.invoiceDate}
            onChange={(v) => setField('invoiceDate', v)}
          />
          <Field
            label="Due Date"
            value={values.dueDate}
            onChange={(v) => setField('dueDate', v)}
          />
          <Field
            label="Currency"
            value={values.currencyCode}
            onChange={(v) => setField('currencyCode', v)}
          />
          <Field
            label="Container No"
            value={values.containerNo}
            onChange={(v) => setField('containerNo', v)}
          />
          <Field
            label="Shipper (name line saves; address needs backend)"
            value={values.shipper}
            onChange={(v) => setField('shipper', v)}
            multiline
          />
          <Field
            label="Consignee (name line saves; address needs backend)"
            value={values.consignee}
            onChange={(v) => setField('consignee', v)}
            multiline
          />
          <Field
            label="Remarks"
            value={values.remarks}
            onChange={(v) => setField('remarks', v)}
            multiline
          />
          <Field
            label="Place of Receipt"
            value={values.placeOfReceipt}
            onChange={(v) => setField('placeOfReceipt', v)}
          />
          <Field
            label="Place of Delivery"
            value={values.placeOfDelivery}
            onChange={(v) => setField('placeOfDelivery', v)}
          />
          <Field label="POL" value={values.pol} onChange={(v) => setField('pol', v)} />
          <Field label="POD" value={values.pod} onChange={(v) => setField('pod', v)} />
          <Field
            label="Vessel / Flight"
            value={values.vesselFlight}
            onChange={(v) => setField('vesselFlight', v)}
          />
          <Field
            label="Pieces"
            value={values.pieces}
            onChange={(v) => setField('pieces', v)}
          />
          <Field
            label="Weight"
            value={values.weight}
            onChange={(v) => setField('weight', v)}
          />
          <Field
            label="Measurement"
            value={values.measurement}
            onChange={(v) => setField('measurement', v)}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-[var(--color-neutral-700)]">Charge lines</h3>
            <Button type="button" variant="secondary" onClick={addLine} disabled={saving}>
              Add line
            </Button>
          </div>
          <div className="space-y-2">
            {values.lines.map((line, index) => (
              <div
                key={line.id || `new-${index}`}
                className="grid gap-2 sm:grid-cols-4 border border-[var(--color-neutral-200)] rounded-md p-2"
              >
                <div className="sm:col-span-4">
                  <Input
                    label="Description"
                    value={line.description}
                    onChange={(e) => setLine(index, { description: e.target.value })}
                  />
                </div>
                <Input
                  label="Qty"
                  value={line.qty}
                  onChange={(e) => setLine(index, { qty: e.target.value })}
                />
                <Input
                  label="Rate"
                  value={line.rate}
                  onChange={(e) => setLine(index, { rate: e.target.value })}
                />
                <Input
                  label="Amount"
                  value={line.amount}
                  onChange={(e) => setLine(index, { amount: e.target.value })}
                />
                <div className="sm:col-span-4 flex justify-end">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => removeLine(index)}
                    disabled={saving || values.lines.length <= 1}
                  >
                    Remove line
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
