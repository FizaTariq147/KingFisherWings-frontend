import { invoiceService } from '@/features/invoices/services/invoice.service';
import { jobService } from '@/features/jobs/services/job.service';
import type { PatchShowAllDto } from '@/features/jobs/types/job.types';
import type { InvoiceFormatPdfData, InvoiceFormatPdfLine } from './invoiceFormatToInvoicePdfModel';
import type { ReportContextIds } from './reportParameterUtils';

export type FormatEditChargeLine = {
  id?: string;
  description: string;
  qty: string;
  rate: string;
  amount: string;
};

/** Editable fields on the format PDF Edit values panel. */
export type FormatEditValues = {
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  jobNumber: string;
  shipper: string;
  consignee: string;
  notify: string;
  placeOfReceipt: string;
  placeOfDelivery: string;
  pol: string;
  pod: string;
  vesselFlight: string;
  currencyCode: string;
  containerNo: string;
  pieces: string;
  weight: string;
  measurement: string;
  remarks: string;
  lines: FormatEditChargeLine[];
};

export function formatEditValuesFromPdfData(data?: InvoiceFormatPdfData | null): FormatEditValues {
  const lines = (data?.lines ?? []).map((line) => ({
    id: line.id,
    description: line.description || '',
    qty: line.qty || '',
    rate: line.rate || '',
    amount: line.amount || '',
  }));
  return {
    invoiceNumber: data?.invoiceNumber || '',
    invoiceDate: data?.invoiceDate || '',
    dueDate: data?.dueDate || '',
    jobNumber: data?.jobNumber || '',
    shipper: (data?.shipperLines || []).join('\n'),
    consignee: (data?.consigneeLines || []).join('\n'),
    notify: (data?.notifyLines || []).join('\n'),
    placeOfReceipt: data?.placeOfReceipt || data?.pol || '',
    placeOfDelivery: data?.placeOfDelivery || data?.pod || '',
    pol: data?.portOfLoading || data?.pol || '',
    pod: data?.portOfDischarge || data?.pod || '',
    vesselFlight: data?.vesselFlight || '',
    currencyCode: data?.currencyCode || '',
    containerNo: data?.containerNo || '',
    pieces: data?.pieces || '',
    weight: data?.grossWeight || '',
    measurement: data?.measurement || '',
    remarks: data?.remarks || '',
    lines: lines.length
      ? lines
      : [{ description: '', qty: '', rate: '', amount: '' }],
  };
}

const MONTHS: Record<string, number> = {
  JAN: 0,
  FEB: 1,
  MAR: 2,
  APR: 3,
  MAY: 4,
  JUN: 5,
  JUL: 6,
  AUG: 7,
  SEP: 8,
  OCT: 9,
  NOV: 10,
  DEC: 11,
};

/** Convert layout / form date text to ISO yyyy-mm-dd for PATCH bodies. */
export function toApiDate(value?: string | null): string | undefined {
  const raw = String(value ?? '').trim();
  if (!raw) return undefined;
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const m = raw.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{2,4})$/);
  if (m) {
    const month = MONTHS[m[2].toUpperCase()];
    if (month == null) return undefined;
    const yearNum = Number(m[3]);
    const year = m[3].length === 2 ? 2000 + yearNum : yearNum;
    const day = Number(m[1]);
    const d = new Date(Date.UTC(year, month, day));
    if (Number.isNaN(d.getTime())) return undefined;
    return d.toISOString().slice(0, 10);
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString().slice(0, 10);
}

function firstLine(text: string): string | undefined {
  const line = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .find(Boolean);
  return line || undefined;
}

function parseMoney(raw: string): number | undefined {
  const cleaned = String(raw || '')
    .replace(/,/g, '')
    .replace(/[^\d.-]/g, '')
    .trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

function parseQty(raw: string): number | undefined {
  const cleaned = String(raw || '')
    .replace(/,/g, '')
    .trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

function vesselParts(vesselFlight: string): { vessel?: string; voyage?: string } {
  const raw = vesselFlight.trim();
  if (!raw) return {};
  const parts = raw.split(/\s*\/\s*/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) return { vessel: parts[0], voyage: parts.slice(1).join(' / ') };
  return { vessel: raw };
}

function linesChanged(
  next: FormatEditChargeLine[],
  previous?: InvoiceFormatPdfLine[] | null,
): boolean {
  const prev = previous ?? [];
  const meaningful = next.filter(
    (line) => line.description.trim() || line.qty.trim() || line.rate.trim() || line.amount.trim(),
  );
  if (meaningful.length !== prev.length) return true;
  return meaningful.some((line, i) => {
    const p = prev[i];
    return (
      (line.description || '') !== (p?.description || '') ||
      (line.qty || '') !== (p?.qty || '') ||
      (line.rate || '') !== (p?.rate || '') ||
      (line.amount || '') !== (p?.amount || '')
    );
  });
}

function lineUnitPrice(
  line: FormatEditChargeLine,
  previous?: InvoiceFormatPdfLine | null,
): number | undefined {
  const rate = parseMoney(line.rate);
  const amount = parseMoney(line.amount);
  const qty = parseQty(line.qty);
  const prevRate = previous ? parseMoney(previous.rate || '') : undefined;
  const prevAmount = previous ? parseMoney(previous.amount || '') : undefined;
  const amountChanged =
    amount != null && (prevAmount == null || Math.abs(amount - prevAmount) > 0.0001);
  const rateUnchanged =
    rate == null || (prevRate != null && Math.abs(rate - prevRate) < 0.0001);
  // Prefer Amount when the user edited Amount and left Rate alone (common Edit values path).
  if (amountChanged && rateUnchanged) {
    if (qty != null && qty > 0) return amount! / qty;
    return amount;
  }
  if (rate != null) return rate;
  if (amount == null) return undefined;
  if (qty != null && qty > 0) return amount / qty;
  return amount;
}

export type SaveFormatEditValuesArgs = {
  context?: ReportContextIds | null;
  values: FormatEditValues;
  previous?: InvoiceFormatPdfData | null;
};

export type SaveFormatEditValuesResult = {
  saved: string[];
  skipped: string[];
};

/**
 * PATCH open invoice and/or job from the format Edit values panel.
 *
 * Backend gaps (cannot persist without API changes):
 * - Invoice number / job number (not on update DTOs)
 * - Notify party name without notify_id (no display-name field; party masters not created here)
 * - Shipper/Consignee address lines (show_all only has *_name)
 * - New job charges without charge_code_id
 * - Place of receipt/delivery outside SEA_FCL/SEA_LCL
 *
 * Creates new invoice lines via addLine when description + price are present.
 */
export async function saveFormatEditValues({
  context,
  values,
  previous,
}: SaveFormatEditValuesArgs): Promise<SaveFormatEditValuesResult> {
  const invoiceId = context?.invoice_id?.trim();
  let jobId = context?.job_id?.trim();
  const saved: string[] = [];
  const skipped: string[] = [];

  if (
    values.invoiceNumber.trim() &&
    values.invoiceNumber.trim() !== (previous?.invoiceNumber || '').trim()
  ) {
    skipped.push('Invoice No (backend update DTO has no invoice_number)');
  }
  if (
    values.jobNumber.trim() &&
    values.jobNumber.trim() !== (previous?.jobNumber || '').trim()
  ) {
    skipped.push('Job No (system-assigned; not patchable here)');
  }
  if (values.notify.trim() && values.notify.trim() !== (previous?.notifyLines || []).join('\n').trim()) {
    skipped.push('Notify (needs notify_id / display-name on backend — party masters not created)');
  }
  const shipperLines = values.shipper
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const consigneeLines = values.consignee
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (shipperLines.length > 1) {
    skipped.push(
      'Shipper address lines (backend show_all only persists shipper_name — party address API not wired)',
    );
  }
  if (consigneeLines.length > 1) {
    skipped.push(
      'Consignee address lines (backend show_all only persists consignee_name — party address API not wired)',
    );
  }

  if (invoiceId) {
    try {
      const invoice = await invoiceService.getById(invoiceId);
      jobId = jobId || invoice.job_id?.trim() || undefined;
    } catch {
      /* keep context job_id */
    }

    const invoiceDto: {
      currency_code?: string;
      invoice_date?: string;
      due_date?: string;
      remarks?: string;
    } = {};
    const currency = values.currencyCode.trim().toUpperCase();
    if (currency && /^[A-Z]{3}$/.test(currency)) invoiceDto.currency_code = currency;
    const invoiceDate = toApiDate(values.invoiceDate);
    if (invoiceDate) invoiceDto.invoice_date = invoiceDate;
    const dueDate = toApiDate(values.dueDate);
    if (dueDate) invoiceDto.due_date = dueDate;
    if (values.remarks.trim()) invoiceDto.remarks = values.remarks.trim();
    else if (previous?.remarks && !values.remarks.trim()) invoiceDto.remarks = '';

    if (Object.keys(invoiceDto).length) {
      await invoiceService.update(invoiceId, invoiceDto);
      saved.push('invoice header');
    }

    if (linesChanged(values.lines, previous?.lines)) {
      let lineOps = 0;
      const prevLines = previous?.lines ?? [];
      for (let index = 0; index < values.lines.length; index += 1) {
        const line = values.lines[index]!;
        if (
          !line.description.trim() &&
          !line.qty.trim() &&
          !line.rate.trim() &&
          !line.amount.trim()
        ) {
          continue;
        }
        const prevLine =
          (line.id && prevLines.find((p) => p.id === line.id)) || prevLines[index] || null;
        const unitPrice = lineUnitPrice(line, prevLine);
        const qty = parseQty(line.qty);
        const lineId = line.id?.trim();
        if (lineId) {
          const dto: {
            description?: string;
            quantity?: number;
            unit_price?: number;
          } = {};
          if (line.description.trim()) dto.description = line.description.trim();
          if (qty != null) dto.quantity = qty;
          if (unitPrice != null) dto.unit_price = unitPrice;
          if (Object.keys(dto).length) {
            await invoiceService.updateLine(invoiceId, lineId, dto);
            lineOps += 1;
          }
        } else if (line.description.trim() && unitPrice != null) {
          await invoiceService.addLine(invoiceId, {
            description: line.description.trim(),
            quantity: qty ?? 1,
            unit_price: unitPrice,
          });
          lineOps += 1;
        } else if (line.description.trim()) {
          skipped.push(
            `Charge "${line.description.trim().slice(0, 40)}" (new lines need Rate or Amount)`,
          );
        }
      }
      // Drop invoice lines removed from the panel (ids present previously, missing now).
      const nextIds = new Set(
        values.lines.map((line) => line.id?.trim()).filter((id): id is string => Boolean(id)),
      );
      for (const prev of prevLines) {
        const prevId = prev.id?.trim();
        if (!prevId || nextIds.has(prevId)) continue;
        try {
          await invoiceService.removeLine(invoiceId, prevId);
          lineOps += 1;
        } catch {
          skipped.push(`Remove charge line ${prevId} (backend rejected)`);
        }
      }
      if (lineOps) saved.push(`invoice lines (${lineOps})`);
    }
  }

  const needsJob =
    Boolean(firstLine(values.shipper)) ||
    Boolean(firstLine(values.consignee)) ||
    Boolean(values.pol.trim()) ||
    Boolean(values.pod.trim()) ||
    Boolean(values.vesselFlight.trim()) ||
    Boolean(values.placeOfReceipt.trim()) ||
    Boolean(values.placeOfDelivery.trim()) ||
    Boolean(values.containerNo.trim()) ||
    Boolean(values.pieces.trim()) ||
    Boolean(values.weight.trim()) ||
    Boolean(values.measurement.trim());

  if (needsJob && !jobId) {
    skipped.push(
      'Shipper / Consignee / ports / vessel / cargo (invoice has no linked job_id — backend must expose job link or invoice shipping fields)',
    );
  }

  if (!jobId) {
    if (!saved.length) {
      throw new Error(
        skipped.length
          ? `Nothing saved. ${skipped.join('; ')}.`
          : 'Nothing to save for this invoice.',
      );
    }
    return { saved, skipped };
  }

  const shipper = firstLine(values.shipper);
  const consignee = firstLine(values.consignee);
  const { vessel, voyage } = vesselParts(values.vesselFlight);
  const showAll: PatchShowAllDto = {};
  if (shipper) showAll.shipper_name = shipper;
  if (consignee) showAll.consignee_name = consignee;
  // Persist display names only — never send the typed name as origin_port_code
  // (that field expects a port code and rejects free-text names).
  if (values.pol.trim()) {
    showAll.origin_port_name = values.pol.trim();
  }
  if (values.pod.trim()) {
    showAll.dest_port_name = values.pod.trim();
  }
  if (vessel) showAll.vessel_name = vessel;
  if (voyage) showAll.voyage_number = voyage;
  if (values.containerNo.trim()) showAll.container_number = values.containerNo.trim();
  const pieces = parseQty(values.pieces);
  if (pieces != null) showAll.pieces = Math.round(pieces);
  const weight = parseMoney(values.weight);
  if (weight != null) showAll.gross_weight = weight;
  const measurement = parseMoney(values.measurement);
  if (measurement != null) showAll.volume_cbm = measurement;
  const jobDate = toApiDate(values.invoiceDate);
  if (jobDate && !invoiceId) showAll.job_date = jobDate;

  if (Object.keys(showAll).length) {
    await jobService.patchShowAll(jobId, showAll);
    saved.push('job show_all');
  }

  if (!invoiceId && values.remarks.trim()) {
    try {
      await jobService.update(jobId, { notes: values.remarks.trim() });
      saved.push('job notes');
    } catch {
      skipped.push('Job remarks/notes (update rejected)');
    }
  }

  const placeReceipt = values.placeOfReceipt.trim();
  const placeDelivery = values.placeOfDelivery.trim();
  if (placeReceipt || placeDelivery || vessel || voyage) {
    try {
      const job = await jobService.getById(jobId);
      const jobType = String(job.job_type || '').toUpperCase();
      const detail: {
        place_of_receipt?: string;
        place_of_delivery?: string;
        vessel_name?: string;
        voyage_number?: string;
      } = {};
      if (placeReceipt) detail.place_of_receipt = placeReceipt;
      if (placeDelivery) detail.place_of_delivery = placeDelivery;
      if (vessel) detail.vessel_name = vessel;
      if (voyage) detail.voyage_number = voyage;
      if (Object.keys(detail).length) {
        if (jobType === 'SEA_FCL' || jobType.includes('FCL')) {
          await jobService.updateSeaFclDetails(jobId, detail);
          saved.push('sea FCL details');
        } else if (jobType === 'SEA_LCL' || jobType.includes('LCL')) {
          await jobService.updateSeaLclDetails(jobId, detail);
          saved.push('sea LCL details');
        } else {
          skipped.push(
            'Place of receipt/delivery (job is not SEA_FCL/SEA_LCL — needs mode detail API)',
          );
        }
      }
    } catch {
      skipped.push('Sea place/vessel detail patch failed');
    }
  }

  if (!invoiceId && linesChanged(values.lines, previous?.lines)) {
    let chargeOps = 0;
    for (const line of values.lines) {
      const chargeId = line.id?.trim();
      if (!chargeId) {
        if (line.description.trim()) {
          skipped.push(
            `Job charge "${line.description.trim().slice(0, 40)}" (new job charges need charge_code_id from backend costing UI)`,
          );
        }
        continue;
      }
      const dto: {
        description?: string;
        quantity?: number;
        unit_price?: number;
      } = {};
      if (line.description.trim()) dto.description = line.description.trim();
      const qty = parseQty(line.qty);
      if (qty != null) dto.quantity = qty;
      const prevJobLine =
        (previous?.lines || []).find((p) => p.id === chargeId) || null;
      const unitPrice = lineUnitPrice(line, prevJobLine);
      if (unitPrice != null) dto.unit_price = unitPrice;
      if (Object.keys(dto).length) {
        await jobService.updateCharge(jobId, chargeId, dto);
        chargeOps += 1;
      }
    }
    if (chargeOps) saved.push(`job charges (${chargeOps})`);
  }

  if (!saved.length) {
    throw new Error(
      skipped.length
        ? `Nothing saved. ${skipped.join('; ')}.`
        : 'Nothing to save.',
    );
  }

  return { saved, skipped };
}
