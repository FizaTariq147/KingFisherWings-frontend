import { invoiceService } from '@/features/invoices/services/invoice.service';
import { loadInvoiceJobForPdf } from '@/features/invoices/utils/loadInvoiceJobForPdf';
import { jobService } from '@/features/jobs/services/job.service';
import type { Job, JobCharge, JobContainer } from '@/features/jobs/types/job.types';
import { organizationService } from '@/features/organization/services/organization.service';
import { partyService } from '@/features/parties/services/party.service';
import { quotationService } from '@/features/quotations/services/quotation.service';
import { shipmentService } from '@/features/shipments/services/shipment.service';
import type { Shipment } from '@/features/shipments/types/shipment.types';
import { useAuthStore } from '@/store/authStore';
import { fetchTenantCompanyOptions } from '@/features/users/hooks/useTenantCompanies';
import type { ReportContextIds } from './reportParameterUtils';
import {
  invoiceRecordToFormatPdfData,
  quotationRecordToFormatPdfData,
  type InvoiceFormatPdfData,
  type InvoiceFormatPdfLine,
} from './generateInvoiceFormatLayoutPdf';
import { formatReportLayoutDate } from './formatReportLayoutDate';
import { formatInvoicePrintedAt } from './invoiceUserFooter';
import { partyToFormatPdfLines } from './partyToFormatPdfLines';
import {
  applyReportCompanyBrandingToPdfData,
  resolveReportCompanyBranding,
} from './resolveReportCompanyBranding';

/** Accept UUID v1–v8 (lib isUuid is v1–v5 only and skips modern v7 ids). */
function isEntityId(value: string | undefined | null): value is string {
  if (!value) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value.trim(),
  );
}

function money(n: number | null | undefined): string | undefined {
  if (n == null || Number.isNaN(Number(n))) return undefined;
  return Number(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function chargeText(source: object, keys: string[], asMoney = false): string | undefined {
  const record = source as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return asMoney ? money(value) : String(value);
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function chargeTaxFields(charge: JobCharge & { tax_amount?: number | null }): Partial<InvoiceFormatPdfLine> {
  const bags = [charge, charge.sale].filter((item): item is object => Boolean(item));
  const pick = (keys: string[], asMoney = false) => {
    for (const bag of bags) {
      const found = chargeText(bag, keys, asMoney);
      if (found) return found;
    }
    return undefined;
  };
  return {
    sac: pick(['sac', 'sac_code', 'sacCode']),
    taxable: pick(['taxable_amount', 'taxableAmount'], true),
    sgstRate: pick(['sgst_rate', 'sgstRate']),
    sgstAmount: pick(['sgst_amount', 'sgstAmount'], true),
    cgstRate: pick(['cgst_rate', 'cgstRate']),
    cgstAmount: pick(['cgst_amount', 'cgstAmount'], true),
    igstRate: pick(['igst_rate', 'igstRate', 'ugst_rate', 'ugstRate']),
    igstAmount: pick(['igst_amount', 'igstAmount', 'ugst_amount', 'ugstAmount'], true),
  };
}

function chargeLinesFromJobCharges(
  charges: Array<JobCharge & { tax_amount?: number | null }>,
): InvoiceFormatPdfLine[] {
  return charges
    .filter((c) => !c.is_cost)
    .map((c) => ({
      description: c.description || c.charge_code || 'Charge',
      qty: c.quantity != null ? String(c.quantity) : undefined,
      rate: money(c.unit_price),
      amount: money(c.sale_amount ?? c.line_total ?? c.unit_price),
      currency: c.currency_code || undefined,
      taxAmount: money(c.tax_amount),
      ...chargeTaxFields(c),
    }));
}

function storedNumber(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'string' && value.trim()) return value.trim();
  return undefined;
}

function containersFromJob(job: {
  containers?: JobContainer[] | null;
  primary_container_number?: string | null;
}): Pick<InvoiceFormatPdfData, 'containerNo' | 'sealNo' | 'pieces' | 'grossWeight' | 'measurement'> {
  const rows = job.containers ?? [];
  const numbers = rows
    .map((c) => c.container_number?.trim())
    .filter((n): n is string => Boolean(n));
  const seals = rows
    .map((c) => c.seal_number?.trim())
    .filter((n): n is string => Boolean(n));
  const weightSum = rows.reduce(
    (sum, c) => sum + (typeof c.gross_weight === 'number' && Number.isFinite(c.gross_weight) ? c.gross_weight : 0),
    0,
  );
  const cbmSum = rows.reduce(
    (sum, c) => sum + (typeof c.cbm === 'number' && Number.isFinite(c.cbm) ? c.cbm : 0),
    0,
  );
  return {
    containerNo:
      numbers.length
        ? numbers.join(', ')
        : job.primary_container_number?.trim() || undefined,
    sealNo: seals.length ? seals.join(', ') : undefined,
    pieces: numbers.length ? String(numbers.length) : undefined,
    grossWeight: weightSum > 0 ? String(weightSum) : undefined,
    measurement: cbmSum > 0 ? String(cbmSum) : undefined,
  };
}

/**
 * Merge job overlay onto existing PDF data without clobbering invoice identity
 * (number, dates, bill-to, lines, totals) when an invoice is already bound.
 */
/** Merge job fields under an invoice/base record without clobbering invoice identity or charges. */
export function mergeJobPdfData(
  base: InvoiceFormatPdfData,
  jobOverlay: InvoiceFormatPdfData,
): InvoiceFormatPdfData {
  const overlay: InvoiceFormatPdfData = { ...jobOverlay };
  const invoiceBound = Boolean(base.invoiceNumber) || Boolean(base.entityBound && base.total);
  if (base.invoiceNumber || invoiceBound) {
    delete overlay.invoiceNumber;
    delete overlay.invoiceDate;
  }
  if (base.dueDate) delete overlay.dueDate;
  if (base.currencyCode) delete overlay.currencyCode;
  if (base.billToName) {
    delete overlay.billToName;
    delete overlay.billToAddress;
    delete overlay.billToPhone;
    delete overlay.billToEmail;
  }
  if (base.lines?.length) delete overlay.lines;
  if (base.total) {
    delete overlay.subtotal;
    delete overlay.tax;
    delete overlay.total;
  }
  if (base.referenceNo) delete overlay.referenceNo;
  if (base.jobNumber) {
    // Keep existing job number unless overlay has one.
  }
  return mergePdfData(base, overlay);
}

/** Map a staff job into layout PDF fields (best-effort). */
export function jobRecordToFormatPdfData(job: {
  job_number?: string | null;
  barcode?: string | null;
  barcode_value?: string | null;
  created_at?: string | null;
  etd?: string | null;
  eta?: string | null;
  shipper_id?: string | null;
  shipper_name?: string | null;
  consignee_id?: string | null;
  consignee_name?: string | null;
  origin_port_code?: string | null;
  origin_port_name?: string | null;
  dest_port_code?: string | null;
  dest_port_name?: string | null;
  place_of_receipt?: string | null;
  place_of_delivery?: string | null;
  pol?: string | null;
  pod?: string | null;
  commodity?: string | null;
  currency_code?: string | null;
  carrier_name?: string | null;
  vessel_name?: string | null;
  voyage_number?: string | null;
  hawb_number?: string | null;
  hawb_no?: string | null;
  mawb_number?: string | null;
  mawb_no?: string | null;
  hbl_number?: string | null;
  bl_number?: string | null;
  air_details?: { hawb_number?: string | null; mawb_number?: string | null } | null;
  sea_fcl_details?: {
    hbl_number?: string | null;
    mbl_number?: string | null;
    vessel_name?: string | null;
    voyage_number?: string | null;
  } | null;
  sea_lcl_details?: {
    hbl_number?: string | null;
    mbl_number?: string | null;
    vessel_name?: string | null;
    voyage_number?: string | null;
  } | null;
  pieces?: number | null;
  gross_weight?: number | null;
  volume_cbm?: number | null;
  containers?: JobContainer[] | null;
  primary_container_number?: string | null;
}): InvoiceFormatPdfData {
  const origin =
    job.origin_port_code ||
    job.pol ||
    job.origin_port_name ||
    job.place_of_receipt ||
    undefined;
  const dest =
    job.dest_port_code ||
    job.pod ||
    job.dest_port_name ||
    job.place_of_delivery ||
    undefined;
  const receipt = job.place_of_receipt || origin;
  const delivery = job.place_of_delivery || dest;
  const route = origin || dest ? [origin, dest].filter(Boolean).join(' → ') : undefined;
  const jobNo = job.job_number || undefined;
  const shipperLines = job.shipper_name?.trim() ? [job.shipper_name.trim()] : undefined;
  const consigneeLines = job.consignee_name?.trim()
    ? [job.consignee_name.trim()]
    : undefined;
  const pieces = job.pieces != null ? String(job.pieces) : undefined;
  const grossWeight = job.gross_weight != null ? String(job.gross_weight) : undefined;
  const hblNo =
    job.sea_fcl_details?.hbl_number ||
    job.sea_lcl_details?.hbl_number ||
    job.hbl_number ||
    undefined;
  const mblNo =
    job.sea_fcl_details?.mbl_number ||
    job.sea_lcl_details?.mbl_number ||
    job.bl_number ||
    undefined;
  const vesselName =
    job.vessel_name ||
    job.sea_fcl_details?.vessel_name ||
    job.sea_lcl_details?.vessel_name ||
    undefined;
  const voyageNo =
    job.voyage_number ||
    job.sea_fcl_details?.voyage_number ||
    job.sea_lcl_details?.voyage_number ||
    undefined;
  const vesselFlight = [vesselName, voyageNo, job.carrier_name].filter(Boolean).join(' / ');
  const fromContainers = containersFromJob(job);
  return {
    // Job-only catalogue: document no. may equal job no. Invoice merge strips this.
    invoiceNumber: jobNo,
    jobNumber: jobNo,
    shipmentNumber: job.barcode || job.barcode_value || undefined,
    invoiceDate: formatReportLayoutDate(job.created_at?.slice(0, 10)),
    etd: formatReportLayoutDate(job.etd),
    eta: formatReportLayoutDate(job.eta),
    billToName: job.consignee_name || job.shipper_name || undefined,
    billToAddress: [route, job.commodity].filter(Boolean).join(' · ') || undefined,
    shipperLines,
    consigneeLines,
    notifyLines: consigneeLines,
    pol: origin,
    pod: dest,
    placeOfReceipt: receipt,
    portOfLoading: origin,
    placeOfDelivery: delivery,
    portOfDischarge: dest,
    commodity: job.commodity || undefined,
    vesselFlight: vesselFlight || undefined,
    carrier: job.carrier_name || undefined,
    currencyCode: job.currency_code || undefined,
    hawbNo: job.air_details?.hawb_number || job.hawb_number || job.hawb_no || undefined,
    mawbNo: job.air_details?.mawb_number || job.mawb_number || job.mawb_no || undefined,
    hblNo: hblNo || undefined,
    referenceNo: mblNo || undefined,
    pieces: fromContainers.pieces || pieces,
    grossWeight: fromContainers.grossWeight || grossWeight,
    measurement:
      fromContainers.measurement ||
      grossWeight ||
      (job.volume_cbm != null ? String(job.volume_cbm) : undefined),
    containerNo: fromContainers.containerNo,
    sealNo: fromContainers.sealNo,
    accounting: jobNo ? `JOB NO.: ${jobNo}` : undefined,
    executedAt: origin || undefined,
  };
}

/** Map a staff shipment into layout PDF fields (best-effort). */
export function shipmentRecordToFormatPdfData(shipment: Shipment): InvoiceFormatPdfData {
  const origin =
    shipment.pol ||
    shipment.origin_port_name ||
    (typeof shipment.place_of_receipt === 'string' ? shipment.place_of_receipt : undefined);
  const dest =
    shipment.pod ||
    shipment.dest_port_name ||
    (typeof shipment.place_of_delivery === 'string' ? shipment.place_of_delivery : undefined);
  const route = origin || dest ? [origin, dest].filter(Boolean).join(' → ') : undefined;
  const shipmentNo =
    shipment.shipment_number || shipment.reference || shipment.hbl_number || undefined;
  const partyName = shipment.party_name || shipment.customer_name || undefined;
  const shipperName =
    typeof shipment.shipper_name === 'string' ? shipment.shipper_name.trim() : '';
  const consigneeName =
    typeof shipment.consignee_name === 'string' ? shipment.consignee_name.trim() : '';
  const vesselFlight = [shipment.vessel_name, shipment.voyage_number, shipment.carrier_name]
    .filter(Boolean)
    .join(' / ');
  return {
    invoiceNumber: shipmentNo,
    jobNumber: shipment.job_number || undefined,
    shipmentNumber: shipmentNo,
    quotationNumber: shipment.quotation_number || undefined,
    invoiceDate: formatReportLayoutDate(shipment.created_at?.slice(0, 10)),
    etd: formatReportLayoutDate(shipment.etd),
    eta: formatReportLayoutDate(shipment.eta),
    billToName: consigneeName || partyName,
    billToAddress:
      [route, shipment.commodity || shipment.cargo_details].filter(Boolean).join(' · ') ||
      undefined,
    shipperLines: shipperName ? [shipperName] : undefined,
    consigneeLines: consigneeName ? [consigneeName] : partyName ? [partyName] : undefined,
    pol: origin || undefined,
    pod: dest || undefined,
    commodity: shipment.commodity || shipment.cargo_details || undefined,
    vesselFlight: vesselFlight || undefined,
    currencyCode: shipment.currency_code || undefined,
    referenceNo: shipment.mbl_number || shipment.hbl_number || undefined,
    hblNo: shipment.hbl_number || undefined,
    mawbNo: shipment.mbl_number || undefined,
    pieces: storedNumber(shipment.pieces),
    grossWeight: storedNumber(shipment.gross_weight),
    measurement: storedNumber(shipment.volume_cbm),
    containerNo: shipment.container_number || undefined,
    containerType: shipment.container_type_name || undefined,
  };
}

async function enrichPdfDataFromJobId(
  jobId: string | undefined | null,
  data: InvoiceFormatPdfData,
): Promise<InvoiceFormatPdfData> {
  if (!isEntityId(jobId?.trim())) return data;
  try {
    // Prefer the classic invoice enricher (containers + display names) when UUID-shaped.
    let job: Job | null = await loadInvoiceJobForPdf(jobId.trim());
    if (!job) {
      job = await jobService.getById(jobId.trim());
      try {
        const rawContainers = await jobService.listContainers(jobId.trim());
        if (rawContainers?.length) {
          job = { ...job, containers: rawContainers as JobContainer[] };
        }
      } catch {
        /* containers optional */
      }
    }
    let next = mergeJobPdfData(data, jobRecordToFormatPdfData(job));
    if (isEntityId(job.shipper_id)) {
      try {
        const shipper = await partyService.getById(job.shipper_id);
        const lines = partyToFormatPdfLines(shipper);
        if (lines.length) next = mergePdfData(next, { shipperLines: lines });
      } catch {
        /* keep name-only */
      }
    }
    if (isEntityId(job.consignee_id)) {
      try {
        const consignee = await partyService.getById(job.consignee_id);
        const lines = partyToFormatPdfLines(consignee);
        const gstin = consignee.vat_number?.trim() || undefined;
        if (lines.length) {
          next = mergePdfData(next, {
            consigneeLines: lines,
            // Only fill bill-to from consignee when invoice has not set it.
            ...(next.billToName
              ? {}
              : {
                  billToName: consignee.name || next.billToName,
                  billToAddress: lines.slice(1).join(', ') || next.billToAddress,
                  billToPhone: consignee.phone || next.billToPhone,
                  billToEmail: consignee.email || next.billToEmail,
                  billToGstin: gstin || next.billToGstin,
                }),
          });
        }
      } catch {
        /* keep name-only */
      }
    }
    return next;
  } catch {
    return data;
  }
}

async function enrichFromPartyId(
  partyId: string | undefined | null,
  role: 'shipper' | 'consignee' | 'billTo',
  data: InvoiceFormatPdfData,
): Promise<InvoiceFormatPdfData> {
  if (!isEntityId(partyId?.trim())) return data;
  try {
    const party = await partyService.getById(partyId.trim());
    const lines = partyToFormatPdfLines(party);
    if (!lines.length) return data;
    if (role === 'shipper') return mergePdfData(data, { shipperLines: lines });
    if (role === 'consignee') {
      const gstin = party.vat_number?.trim() || undefined;
      return mergePdfData(data, {
        consigneeLines: lines,
        billToName: party.name || data.billToName,
        billToAddress: lines.slice(1).join(', ') || data.billToAddress,
        billToPhone: party.phone || data.billToPhone,
        billToEmail: party.email || data.billToEmail,
        billToGstin: gstin || data.billToGstin,
      });
    }
    const gstin = party.vat_number?.trim() || undefined;
    return mergePdfData(data, {
      billToName: party.name || data.billToName,
      billToAddress: lines.slice(1).join(', ') || data.billToAddress,
      billToPhone: party.phone || data.billToPhone,
      billToEmail: party.email || data.billToEmail,
      billToGstin: gstin || data.billToGstin,
      consigneeLines: data.consigneeLines?.length ? data.consigneeLines : lines,
    });
  } catch {
    return data;
  }
}

/** Freight-forwarder company as Shipper when job shipper is not on the quote/invoice. */
async function enrichShipperFromCompanyId(
  companyId: string | undefined | null,
  data: InvoiceFormatPdfData,
): Promise<InvoiceFormatPdfData> {
  if (data.shipperLines?.length) return data;
  try {
    const companies = await fetchTenantCompanyOptions();
    const match =
      (companyId && isEntityId(companyId)
        ? companies.find((c) => c.id === companyId.trim())
        : undefined) || companies[0];
    const name = match?.name?.trim();
    if (!name) return data;
    return mergePdfData(data, { shipperLines: [name] });
  } catch {
    return data;
  }
}

/** Normalize optional backend format-payload keys onto layout PDF data. */
function normalizeFormatPayload(raw: Record<string, unknown>): InvoiceFormatPdfData {
  const str = (k: string) => {
    const v = raw[k];
    return typeof v === 'string' && v.trim() ? v.trim() : undefined;
  };
  return {
    invoiceNumber: str('invoiceNumber') || str('invoice_number') || str('number'),
    quotationNumber: str('quotationNumber') || str('quotation_number') || str('quote_no'),
    jobNumber: str('jobNumber') || str('job_number') || str('jobRef') || str('job_ref'),
    shipmentNumber: str('shipmentNumber') || str('shipment_number') || str('shipment_no'),
    referenceNo: str('referenceNo') || str('reference_no') || str('lpo_number'),
    invoiceDate: formatReportLayoutDate(str('invoiceDate') || str('invoice_date')),
    dueDate: formatReportLayoutDate(str('dueDate') || str('due_date')),
    validUntil: formatReportLayoutDate(str('validUntil') || str('valid_until')),
    etd: formatReportLayoutDate(str('etd')),
    eta: formatReportLayoutDate(str('eta')),
    billToName: str('billToName') || str('party_name') || str('customer_name'),
    billToAddress: str('billToAddress') || str('bill_to_address'),
    currencyCode: str('currencyCode') || str('currency_code'),
    subtotal: str('subtotal'),
    tax: str('tax') || str('tax_total'),
    total: str('total') || str('total_amount'),
  };
}

/** Map a party master into layout PDF fields (best-effort). */
export function partyRecordToFormatPdfData(party: {
  code?: string | null;
  name?: string | null;
  address?: string | null;
  city?: string | null;
  country_code?: string | null;
  currency_code?: string | null;
  email?: string | null;
  phone?: string | null;
}): InvoiceFormatPdfData {
  const address = [party.address, party.city, party.country_code].filter(Boolean).join(', ');
  return {
    invoiceNumber: party.code || undefined,
    billToName: party.name || undefined,
    billToAddress:
      [address, party.email, party.phone].filter(Boolean).join(' · ') || undefined,
    currencyCode: party.currency_code || undefined,
  };
}

function mergePdfData(
  base: InvoiceFormatPdfData,
  overlay: InvoiceFormatPdfData,
): InvoiceFormatPdfData {
  return {
    ...base,
    ...Object.fromEntries(
      Object.entries(overlay).filter(([, v]) => {
        if (v == null || v === '') return false;
        if (Array.isArray(v) && v.length === 0) return false;
        return true;
      }),
    ),
    entityBound: base.entityBound || overlay.entityBound || undefined,
    lines: overlay.lines?.length ? overlay.lines : base.lines,
    shipperLines: overlay.shipperLines?.length ? overlay.shipperLines : base.shipperLines,
    consigneeLines: overlay.consigneeLines?.length
      ? overlay.consigneeLines
      : base.consigneeLines,
    notifyLines: overlay.notifyLines?.length ? overlay.notifyLines : base.notifyLines,
  };
}

export function catalogContextCacheKey(context?: ReportContextIds | null): string {
  if (!context) return '';
  return [
    context.invoice_id || '',
    context.quotation_id || '',
    context.job_id || '',
    context.party_id || '',
    context.shipment_id || '',
  ].join('|');
}

/**
 * Load live entity fields for catalogue layout PDFs from deep-link context.
 * Prefer invoice → quotation → job → party. Failures are ignored (demo layout remains).
 * Optional formatCode enables invoice format-payload enrich when invoice_id is set.
 */
export async function resolveCatalogContextPdfData(
  context?: ReportContextIds | null,
  opts?: { formatCode?: string },
): Promise<InvoiceFormatPdfData> {
  if (!context) return {};

  let data: InvoiceFormatPdfData = {};
  const errors: string[] = [];
  const partyId = context.party_id?.trim();
  const shipmentId = context.shipment_id?.trim();
  const hasEntityContext =
    isEntityId(context.invoice_id?.trim()) ||
    isEntityId(context.quotation_id?.trim()) ||
    isEntityId(context.job_id?.trim()) ||
    isEntityId(partyId) ||
    isEntityId(shipmentId);

  if (hasEntityContext) {
    data.entityBound = true;
  }

  if (isEntityId(partyId)) {
    try {
      const party = await partyService.getById(partyId);
      const lines = partyToFormatPdfLines(party);
      data = mergePdfData(data, {
        ...partyRecordToFormatPdfData(party),
        billToPhone: party.phone || undefined,
        billToEmail: party.email || undefined,
        consigneeLines: lines.length ? lines : undefined,
      });
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'party');
    }
  }

  let linkedJobId: string | undefined;
  let linkedCustomerId: string | undefined;
  let linkedInvoicePartyId: string | undefined;
  let linkedCompanyId: string | undefined;
  let linkedQuotationId: string | undefined;

  if (isEntityId(shipmentId)) {
    try {
      const shipment = await shipmentService.getById(shipmentId);
      data = mergePdfData(data, shipmentRecordToFormatPdfData(shipment));
      linkedJobId = shipment.job_id?.trim() || linkedJobId;
      linkedQuotationId = shipment.quotation_id?.trim() || linkedQuotationId;
      linkedCustomerId =
        shipment.customer_id?.trim() || shipment.party_id?.trim() || linkedCustomerId;
      linkedCompanyId = shipment.company_id?.trim() || linkedCompanyId;
      // Party masters on shipment (Fresa HBL/AN/DO fields) — best-effort enrich.
      const shipperId =
        typeof shipment.shipper_id === 'string' ? shipment.shipper_id.trim() : '';
      const consigneeId =
        typeof shipment.consignee_id === 'string' ? shipment.consignee_id.trim() : '';
      const notifyId =
        typeof shipment.notify_party_id === 'string'
          ? shipment.notify_party_id.trim()
          : '';
      if (isEntityId(shipperId)) {
        data = await enrichFromPartyId(shipperId, 'shipper', data);
      }
      if (isEntityId(consigneeId)) {
        data = await enrichFromPartyId(consigneeId, 'consignee', data);
      } else if (linkedCustomerId) {
        data = await enrichFromPartyId(linkedCustomerId, 'consignee', data);
      }
      if (isEntityId(notifyId)) {
        try {
          const notify = await partyService.getById(notifyId);
          const lines = partyToFormatPdfLines(notify);
          if (lines.length) data = mergePdfData(data, { notifyLines: lines });
        } catch {
          /* keep empty notify */
        }
      }
      if (!data.lines?.length) {
        try {
          const charges = await shipmentService.listCharges(shipmentId);
          const saleLines = (charges ?? [])
            .filter((c) => !c.is_cost)
            .map((c) => ({
              description: c.description || c.charge_code || 'Charge',
              qty: c.quantity != null ? String(c.quantity) : undefined,
              rate: money(c.unit_price),
              amount: money(c.line_total ?? c.unit_price),
              ...chargeTaxFields(c as JobCharge),
            }));
          if (saleLines.length) data = mergePdfData(data, { lines: saleLines });
        } catch {
          /* optional */
        }
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'shipment');
    }
  }

  // Quotation / invoice before job so job overlay never clobbers document identity.
  const quotationId = context.quotation_id?.trim() || linkedQuotationId;
  if (isEntityId(quotationId)) {
    try {
      const quotation = await quotationService.getById(quotationId);
      data = mergePdfData(data, quotationRecordToFormatPdfData(quotation));
      linkedJobId = quotation.job_id?.trim() || linkedJobId;
      linkedCustomerId = quotation.customer_id?.trim() || linkedCustomerId;
      linkedCompanyId = quotation.company_id?.trim() || linkedCompanyId;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'quotation');
    }
  }

  const invoiceId = context.invoice_id?.trim();
  let invoiceHadLines = false;
  if (isEntityId(invoiceId)) {
    try {
      const invoice = await invoiceService.getById(invoiceId);
      const mapped = invoiceRecordToFormatPdfData(invoice);
      invoiceHadLines = Boolean(mapped.lines?.length);
      data = mergePdfData(data, mapped);
      linkedJobId = invoice.job_id?.trim() || linkedJobId;
      linkedInvoicePartyId = invoice.party_id?.trim() || linkedInvoicePartyId;
      linkedCompanyId = invoice.company_id?.trim() || linkedCompanyId;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'invoice');
    }
    if (opts?.formatCode) {
      try {
        const payload = await invoiceService.getFormatPayload(invoiceId, opts.formatCode);
        if (payload && typeof payload === 'object') {
          const fromPayload = normalizeFormatPayload(payload as Record<string, unknown>);
          // Format payload must not replace invoice charge lines when the invoice already has them.
          if (invoiceHadLines || data.lines?.length) {
            delete (fromPayload as { lines?: unknown }).lines;
          }
          data = mergePdfData(data, fromPayload);
          if (data.lines?.length) invoiceHadLines = true;
        }
      } catch {
        /* optional enrich */
      }
    }
  }

  // Bill-to / Consignee / To from party masters on the selected quotation or invoice.
  if (linkedInvoicePartyId) {
    data = await enrichFromPartyId(linkedInvoicePartyId, 'billTo', data);
  } else if (linkedCustomerId) {
    data = await enrichFromPartyId(linkedCustomerId, 'consignee', data);
  }

  const jobId = context.job_id?.trim();
  const jobIdsToLoad = [jobId, linkedJobId].filter(
    (id, index, all): id is string => Boolean(id) && isEntityId(id) && all.indexOf(id) === index,
  );
  for (const id of jobIdsToLoad) {
    const before = data.jobNumber || data.invoiceNumber;
    data = await enrichPdfDataFromJobId(id, data);
    if (!before && !data.jobNumber && !data.invoiceNumber && !data.shipperLines?.length) {
      errors.push('job');
    }
    // Job charges only when the open invoice has no lines (invoice charges win).
    if (!data.lines?.length && !invoiceHadLines) {
      try {
        const charges = await jobService.listJobCharges(id);
        const saleLines = chargeLinesFromJobCharges(charges ?? []);
        if (saleLines.length) data = mergePdfData(data, { lines: saleLines });
      } catch {
        /* optional */
      }
    }
  }

  // Shipper: prefer job shipper; otherwise tenant company on the quote/invoice.
  // Never invent shipper from org for HBL/HAWB/MAWB — that lands org in the Shipper cell.
  const formatCode = (opts?.formatCode || '').toUpperCase();
  const isBlOrAwb =
    /^(HBL_|FG_HBL_|HAWB_|MAWB_|LEFTOVER_HBL)/.test(formatCode) ||
    /\bHBL\b|\bHAWB\b|\bMAWB\b/.test(formatCode);
  if (!data.shipperLines?.length && !isBlOrAwb) {
    data = await enrichShipperFromCompanyId(linkedCompanyId, data);
  }

  if (data.subtotal != null && typeof data.subtotal !== 'string') {
    data.subtotal = money(Number(data.subtotal));
  }
  if (data.tax != null && typeof data.tax !== 'string') {
    data.tax = money(Number(data.tax));
  }
  if (data.total != null && typeof data.total !== 'string') {
    data.total = money(Number(data.total));
  }

  if (!data.bankName && !data.bankAccountNumber) {
    try {
      const listed = await organizationService.listBankAccounts({ limit: 20, is_active: true });
      const bank =
        listed.accounts.find((account) => account.is_default) || listed.accounts[0];
      if (bank) {
        data = mergePdfData(data, {
          bankName: bank.bank_name || undefined,
          bankAccountName: bank.account_name || undefined,
          bankAccountNumber: bank.account_number || undefined,
          bankIban: bank.iban || undefined,
          bankSwift: bank.swift_code || undefined,
        });
      }
    } catch {
      /* no bank account on file — leave the bank block blank */
    }
  }

  // Entity-bound: keep N/A placeholders even when some fetches fail (no demo fill-in).
  if (hasEntityContext) {
    data.entityBound = true;
  } else if (
    !data.invoiceNumber &&
    !data.billToName &&
    !data.lines?.length &&
    errors.length
  ) {
    data.billToAddress = `Could not load live data (${errors[0]}). Showing layout demo.`;
  }

  // Always overlay tenant org letterhead (name / address / logo) when missing.
  // From-job HBL draft and other measured faces otherwise fall back to "Company".
  try {
    const branding = await resolveReportCompanyBranding();
    data = applyReportCompanyBrandingToPdfData(data, branding);
  } catch {
    /* leave company fields as-is when profile is unavailable */
  }

  // Pin Bank Details → Address uses the org hub/city when the bank row has no branch address.
  // Must run after org branding so companyAddress is available.
  if (
    !data.bankAddress?.trim() &&
    (data.bankName?.trim() || data.bankAccountNumber?.trim()) &&
    data.companyAddress?.trim()
  ) {
    const hub = data.companyAddress
      .split(/[,\n]/)[0]
      ?.trim()
      .replace(/\s+/g, ' ')
      .slice(0, 48);
    if (hub) data = mergePdfData(data, { bankAddress: hub });
  }

  // Footer printed-by from session only — never invent a contact address.
  if (!data.printedBy?.trim()) {
    const email = useAuthStore.getState().user?.email?.trim();
    if (email) data.printedBy = email;
  }
  if (!data.printedDate?.trim()) {
    data.printedDate = formatInvoicePrintedAt();
  }

  return data;
}
