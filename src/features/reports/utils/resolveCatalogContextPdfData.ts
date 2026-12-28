import { enrichJobsWithDisplayNames } from '@/features/customers/utils/resolveCustomerDisplayNames';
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
import { accountsFaceFor } from '../accounts/generateAccountsFacePdf';
import { financeKindFor, loadAccountsFinance, loadOutstanding, outstandingFor } from '../accounts/finance/loadAccountsFinance';
import { loadMyReportList, loadMyReportPlainList } from '../myReports/loadMyReportList';
import { isMyReportPlain, isMyReportPlainList } from '../myReports/myReportPlain';
import { loadMyReportForm } from '../myReports/loadMyReportForm';
import { isMyReportForm } from '../myReports/myReportForms';
import { myReportListFor } from '../myReports/myReportLayout';
import { isCreditNoteReportFormatCode } from './generateCreditNoteReportFormatPdf';
import { isDebitNoteReportFormatCode } from './generateDebitNoteReportFormatPdf';
import { loadCreditNoteReportRecord, loadDebitNoteReportRecord } from './loadCreditNoteReportRecord';
import { formatInvoicePrintedAt } from './invoiceUserFooter';
import { partyToFormatPdfLines } from './partyToFormatPdfLines';
import {
  applyReportCompanyBrandingToPdfData,
  resolveReportCompanyBranding,
} from './resolveReportCompanyBranding';
import { withTotalFromChargeLines } from './sumInvoiceFormatChargeAmounts';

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
      id: c.id?.trim() || undefined,
      description: c.description || c.charge_code || 'Charge',
      qty: c.quantity != null ? String(c.quantity) : undefined,
      rate: money(c.unit_price),
      amount: money(c.sale_amount ?? c.line_total ?? c.unit_price),
      currency: c.currency_code || undefined,
      taxAmount: money(c.tax_amount),
      ...chargeTaxFields(c),
    }));
}

/** True when at least one line has qty/rate/amount (ignore description-only stubs). */
function hasPricedLines(
  lines: Array<{ amount?: string; qty?: string; rate?: string }> | null | undefined,
): boolean {
  return Boolean(
    lines?.some(
      (line) =>
        Boolean(String(line.amount || '').trim()) ||
        Boolean(String(line.qty || '').trim()) ||
        Boolean(String(line.rate || '').trim()),
    ),
  );
}

function storedNumber(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'string' && value.trim()) return value.trim();
  return undefined;
}

function pickTrimmed(...values: Array<string | null | undefined>): string | undefined {
  for (const value of values) {
    const trimmed = typeof value === 'string' ? value.trim() : '';
    if (trimmed) return trimmed;
  }
  return undefined;
}

function nestedLabel(
  bag: { name?: string | null; code?: string | null } | null | undefined,
): string | undefined {
  if (!bag) return undefined;
  return pickTrimmed(bag.name, bag.code);
}

function containersFromJob(job: {
  containers?: JobContainer[] | null;
  primary_container_number?: string | null;
  container_number?: string | null;
}): Pick<
  InvoiceFormatPdfData,
  'containerNo' | 'sealNo' | 'grossWeight' | 'measurement' | 'containerType' | 'netWeight'
> {
  const rows = job.containers ?? [];
  const numbers = [
    ...new Set(
      rows
        .map((c) => c.container_number?.trim())
        .filter((n): n is string => Boolean(n)),
    ),
  ];
  const seals = [
    ...new Set(
      rows
        .map((c) => c.seal_number?.trim())
        .filter((n): n is string => Boolean(n)),
    ),
  ];
  const types = [
    ...new Set(
      rows
        .map((c) =>
          pickTrimmed(
            (c as { container_type_name?: string }).container_type_name,
            (c as { container_type_code?: string }).container_type_code,
            (c as { iso_size?: string }).iso_size,
          ),
        )
        .filter((n): n is string => Boolean(n)),
    ),
  ];
  const weightSum = rows.reduce(
    (sum, c) => sum + (typeof c.gross_weight === 'number' && Number.isFinite(c.gross_weight) ? c.gross_weight : 0),
    0,
  );
  const cbmSum = rows.reduce(
    (sum, c) => sum + (typeof c.cbm === 'number' && Number.isFinite(c.cbm) ? c.cbm : 0),
    0,
  );
  const netSum = rows.reduce((sum, c) => {
    const n = (c as { net_weight?: number; net_weight_kg?: number }).net_weight;
    const nKg = (c as { net_weight_kg?: number }).net_weight_kg;
    const val =
      typeof n === 'number' && Number.isFinite(n)
        ? n
        : typeof nKg === 'number' && Number.isFinite(nKg)
          ? nKg
          : 0;
    return sum + val;
  }, 0);
  return {
    containerNo:
      numbers.length
        ? numbers.join(', ')
        : pickTrimmed(job.primary_container_number, job.container_number),
    sealNo: seals.length ? seals.join(', ') : undefined,
    // Never treat container count as package count — HBL faces need cargo/job pieces.
    grossWeight: weightSum > 0 ? String(weightSum) : undefined,
    measurement: cbmSum > 0 ? String(cbmSum) : undefined,
    containerType: types.length ? types.join(', ') : undefined,
    netWeight: netSum > 0 ? String(netSum) : undefined,
  };
}

function cargoTotalsFromJob(job: {
  cargo?: Array<{
    packages?: number | null;
    gross_weight?: number | null;
    measurement?: number | null;
    description?: string | null;
    commodity?: string | null;
    marks_numbers?: string | null;
  }> | null;
  pieces?: number | null;
  gross_weight?: number | null;
  volume_cbm?: number | null;
  net_weight?: number | null;
  net_weight_kg?: number | null;
}): Pick<InvoiceFormatPdfData, 'pieces' | 'grossWeight' | 'measurement' | 'netWeight' | 'commodity'> {
  const rows = job.cargo ?? [];
  const pkgSum = rows.reduce(
    (sum, r) => sum + (typeof r.packages === 'number' && Number.isFinite(r.packages) ? r.packages : 0),
    0,
  );
  const weightSum = rows.reduce(
    (sum, r) =>
      sum + (typeof r.gross_weight === 'number' && Number.isFinite(r.gross_weight) ? r.gross_weight : 0),
    0,
  );
  const cbmSum = rows.reduce(
    (sum, r) =>
      sum + (typeof r.measurement === 'number' && Number.isFinite(r.measurement) ? r.measurement : 0),
    0,
  );
  const descriptions = rows
    .map((r) => pickTrimmed(r.description, r.commodity))
    .filter((v): v is string => Boolean(v));
  return {
    pieces:
      pkgSum > 0
        ? String(pkgSum)
        : job.pieces != null
          ? String(job.pieces)
          : undefined,
    grossWeight:
      weightSum > 0
        ? String(weightSum)
        : job.gross_weight != null
          ? String(job.gross_weight)
          : undefined,
    measurement:
      cbmSum > 0
        ? String(cbmSum)
        : job.volume_cbm != null
          ? String(job.volume_cbm)
          : undefined,
    netWeight:
      job.net_weight != null
        ? String(job.net_weight)
        : job.net_weight_kg != null
          ? String(job.net_weight_kg)
          : undefined,
    commodity: descriptions.length ? descriptions.join('\n') : undefined,
  };
}

function containerRowsFromJob(job: {
  containers?: JobContainer[] | null;
  cargo?: Array<{
    marks_numbers?: string | null;
    description?: string | null;
    commodity?: string | null;
    packages?: number | null;
    gross_weight?: number | null;
    measurement?: number | null;
  }> | null;
}): InvoiceFormatPdfData['containerRows'] {
  const rows = job.containers ?? [];
  if (!rows.length) return undefined;
  const cargo = job.cargo ?? [];
  return rows.map((c) => {
    const linked = cargo.filter(
      (row) =>
        row &&
        ((c.container_number &&
          (row as { container_number?: string }).container_number === c.container_number) ||
          (c.id && (row as { container_id?: string }).container_id === c.id)),
    );
    const marks =
      linked.map((r) => pickTrimmed(r.marks_numbers)).filter(Boolean).join(', ') ||
      pickTrimmed(c.container_number) ||
      '';
    const packages =
      linked.reduce(
        (sum, r) => sum + (typeof r.packages === 'number' && Number.isFinite(r.packages) ? r.packages : 0),
        0,
      ) || undefined;
    const description =
      linked.map((r) => pickTrimmed(r.description, r.commodity)).filter(Boolean).join('\n') || '';
    const weight =
      typeof c.gross_weight === 'number' && Number.isFinite(c.gross_weight)
        ? String(c.gross_weight)
        : linked.reduce(
            (sum, r) =>
              sum +
              (typeof r.gross_weight === 'number' && Number.isFinite(r.gross_weight)
                ? r.gross_weight
                : 0),
            0,
          ) || undefined;
    const measurement =
      typeof c.cbm === 'number' && Number.isFinite(c.cbm)
        ? String(c.cbm)
        : linked.reduce(
            (sum, r) =>
              sum +
              (typeof r.measurement === 'number' && Number.isFinite(r.measurement)
                ? r.measurement
                : 0),
            0,
          ) || undefined;
    return {
      marks,
      packages: packages != null && packages > 0 ? String(packages) : '',
      description,
      weight: weight != null && Number(weight) > 0 ? String(weight) : '',
      measurement: measurement != null && Number(measurement) > 0 ? String(measurement) : '',
    };
  });
}

function marksFromJob(job: {
  cargo?: Array<{ marks_numbers?: string | null; description?: string | null }> | null;
  containers?: JobContainer[] | null;
  primary_container_number?: string | null;
  container_number?: string | null;
  customer_remarks?: string | null;
  notes?: string | null;
}): string | undefined {
  const fromCargo = (job.cargo ?? [])
    .map((row) => pickTrimmed(row.marks_numbers))
    .filter((value): value is string => Boolean(value));
  if (fromCargo.length) return fromCargo.join(', ');
  // Fall back to container identity so Marks/Container Nos is not blank on HBL faces.
  const fromContainers = [
    ...new Set(
      (job.containers ?? [])
        .map((c) => c.container_number?.trim())
        .filter((n): n is string => Boolean(n)),
    ),
  ];
  if (fromContainers.length) return fromContainers.join(', ');
  return pickTrimmed(job.primary_container_number, job.container_number);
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
  // Keep invoice priced lines; description-only stubs must not block job charges.
  if (hasPricedLines(base.lines)) delete overlay.lines;
  if (base.total) {
    delete overlay.subtotal;
    delete overlay.tax;
    delete overlay.total;
  }
  if (base.referenceNo) delete overlay.referenceNo;
  if (base.jobNumber) {
    // Keep existing job number unless overlay has one.
  }
  return withTotalFromChargeLines(mergePdfData(base, overlay));
}

/** Format charge lines for the Freight Manifest Charges column. */
function formatManifestChargeLines(lines: InvoiceFormatPdfLine[]): string {
  return lines
    .map((line) => {
      const desc = String(line.description || '').trim();
      const amount = String(line.amount || '').trim();
      const currency = String(line.currency || '').trim();
      if (!desc && !amount) return '';
      if (desc && amount) return `${desc} ${currency ? `${currency} ` : ''}${amount}`.trim();
      return desc || amount;
    })
    .filter(Boolean)
    .join('\n');
}

/**
 * Consolidation master → Freight Manifest table rows from house/child jobs.
 * Master meta (MBL, vessel, container) stays in the header; each child is a row.
 */
export async function enrichFreightManifestConsolidationChildren(
  masterJobId: string,
  data: InvoiceFormatPdfData,
): Promise<InvoiceFormatPdfData> {
  if (!isEntityId(masterJobId)) return data;
  try {
    const master = await jobService.getById(masterJobId.trim());
    // House jobs already map to a single row — do not re-list siblings.
    if (master.parent_job_id?.trim()) return data;

    const houses = await jobService.listHouseJobs(masterJobId.trim());
    if (!houses.length) return data;

    const limited = houses.slice(0, 40);
    const rows: string[][] = await Promise.all(
      limited.map(async (house) => {
        let detail = house;
        const needsHydrate =
          !house.shipper_name ||
          !house.consignee_name ||
          house.pieces == null ||
          !(
            house.hbl_number ||
            house.sea_lcl_details?.hbl_number ||
            house.sea_fcl_details?.hbl_number ||
            house.bl_number
          );
        try {
          if (needsHydrate) {
            detail = { ...house, ...(await jobService.getById(house.id)) };
          }
        } catch {
          /* keep list stub */
        }
        if (!detail.cargo?.length) {
          try {
            const cargo = (await jobService.listCargo(house.id)) as Job['cargo'];
            if (cargo?.length) detail = { ...detail, cargo };
          } catch {
            /* optional */
          }
        }

        const mapped = jobRecordToFormatPdfData(detail);
        let chargesText = '';
        try {
          const charges = await jobService.listJobCharges(house.id);
          chargesText = formatManifestChargeLines(chargeLinesFromJobCharges(charges ?? []));
        } catch {
          /* optional */
        }

        const commodity = mapped.commodity
          ? /^STC:/i.test(mapped.commodity)
            ? mapped.commodity
            : `STC: ${mapped.commodity}`
          : '';
        const freight = mapped.freightTermsNote?.trim();
        const commodityBlock = [commodity, freight].filter(Boolean).join('\n');

        return [
          mapped.hblNo || mapped.jobNumber || '',
          mapped.pol || mapped.portOfLoading || '',
          mapped.pod || mapped.portOfDischarge || '',
          (mapped.shipperLines || []).join('\n'),
          (mapped.consigneeLines || []).join('\n'),
          commodityBlock,
          mapped.marks || '',
          mapped.pieces || '',
          mapped.grossWeight || '',
          mapped.measurement || '',
          chargesText,
          mapped.jobNumber || mapped.remarks || '',
        ];
      }),
    );

    // If no child produced charge text, keep master sale lines on the first row.
    if (rows.length && !rows.some((r) => r[10]?.trim()) && hasPricedLines(data.lines)) {
      rows[0]![10] = formatManifestChargeLines(data.lines || []);
    }

    return {
      ...data,
      tableRows: rows,
      // Clear single-job cargo figures so the generator prefers tableRows.
      containerRows: undefined,
    };
  } catch {
    return data;
  }
}

type BillNumber = { bl_type?: string | null; bl_number?: string | null };

/** House number among the bills created on the job. Never a master bill or an air waybill. */
export function houseBillNumber(bills: BillNumber[] | null | undefined): string | undefined {
  const house = (bills ?? []).filter(
    (b) => b.bl_number?.trim() && !/mbl|master|awb/i.test(b.bl_type ?? ''),
  );
  const named = house.find((b) => /hbl|house/i.test(b.bl_type ?? ''));
  return (named ?? house[0])?.bl_number?.trim();
}

/** Map a staff job into layout PDF fields (best-effort). */
export function jobRecordToFormatPdfData(job: {
  job_number?: string | null;
  barcode?: string | null;
  barcode_value?: string | null;
  created_at?: string | null;
  job_date?: string | null;
  etd?: string | null;
  eta?: string | null;
  shipper_id?: string | null;
  shipper_name?: string | null;
  shipper_code?: string | null;
  consignee_id?: string | null;
  consignee_name?: string | null;
  consignee_code?: string | null;
  customer_name?: string | null;
  billing_party_name?: string | null;
  origin_port_code?: string | null;
  origin_port_name?: string | null;
  dest_port_code?: string | null;
  dest_port_name?: string | null;
  place_of_receipt?: string | null;
  place_of_delivery?: string | null;
  pol?: string | null;
  pod?: string | null;
  commodity?: string | null;
  commodity_description?: string | null;
  currency_code?: string | null;
  carrier_name?: string | null;
  vessel_name?: string | null;
  vessel_number?: string | null;
  voyage_number?: string | null;
  flight_number?: string | null;
  flight_no?: string | null;
  arrival_flight_number?: string | null;
  airline_name?: string | null;
  hawb_number?: string | null;
  hawb_no?: string | null;
  mawb_number?: string | null;
  mawb_no?: string | null;
  hbl_number?: string | null;
  mbl_number?: string | null;
  bl_number?: string | null;
  incoterms?: string | null;
  freight_terms?: string | null;
  freight_payable_at?: string | null;
  customer_remarks?: string | null;
  notes?: string | null;
  air_details?: {
    hawb_number?: string | null;
    mawb_number?: string | null;
    flight_number?: string | null;
    flight_date?: string | null;
    freight_type?: string | null;
  } | null;
  booking_number?: string | null;
  carrier_booking_ref?: string | null;
  client_booking_no?: string | null;
  bills_of_lading?: BillNumber[] | null;
  sea_fcl_details?: {
    hbl_number?: string | null;
    hbl_number_from_agent?: string | null;
    mbl_number?: string | null;
    booking_number?: string | null;
    carrier_booking_ref?: string | null;
    vessel_name?: string | null;
    voyage_number?: string | null;
    place_of_receipt?: string | null;
    place_of_delivery?: string | null;
    etd?: string | null;
    eta?: string | null;
    incoterms?: string | null;
    freight_terms?: string | null;
    shipping_line_name?: string | null;
  } | null;
  sea_lcl_details?: {
    hbl_number?: string | null;
    mbl_number?: string | null;
    booking_number?: string | null;
    carrier_booking_ref?: string | null;
    vessel_name?: string | null;
    voyage_number?: string | null;
    place_of_receipt?: string | null;
    place_of_delivery?: string | null;
    etd?: string | null;
    eta?: string | null;
    incoterms?: string | null;
    freight_terms?: string | null;
  } | null;
  origin_port?: { name?: string | null; code?: string | null } | null;
  dest_port?: { name?: string | null; code?: string | null } | null;
  destination_port?: { name?: string | null; code?: string | null } | null;
  shipper?: {
    name?: string | null;
    code?: string | null;
    account_number?: string | null;
    account_no?: string | null;
  } | null;
  consignee?: {
    name?: string | null;
    code?: string | null;
    account_number?: string | null;
    account_no?: string | null;
  } | null;
  shipper_account_number?: string | null;
  shipper_account_no?: string | null;
  consignee_account_number?: string | null;
  consignee_account_no?: string | null;
  carrier?: { name?: string | null; code?: string | null } | null;
  pieces?: number | null;
  gross_weight?: number | null;
  chargeable_weight?: number | null;
  volume_cbm?: number | null;
  containers?: JobContainer[] | null;
  primary_container_number?: string | null;
  container_number?: string | null;
  cargo?: Array<{
    marks_numbers?: string | null;
    description?: string | null;
    commodity?: string | null;
    packages?: number | null;
    gross_weight?: number | null;
    measurement?: number | null;
  }> | null;
  notify_id?: string | null;
  notify_name?: string | null;
  notify?: { name?: string | null; code?: string | null } | null;
  switch_notify_id?: string | null;
  service_scope?: string | null;
  transhipment_port?: string | null;
  net_weight?: number | null;
  net_weight_kg?: number | null;
  job_type?: string | null;
  number_of_originals?: number | null;
}): InvoiceFormatPdfData {
  const sea = job.sea_fcl_details || job.sea_lcl_details || null;
  const origin = pickTrimmed(
    job.origin_port_code,
    job.pol,
    job.origin_port_name,
    nestedLabel(job.origin_port),
    job.place_of_receipt,
    sea?.place_of_receipt,
  );
  const dest = pickTrimmed(
    job.dest_port_code,
    job.pod,
    job.dest_port_name,
    nestedLabel(job.dest_port),
    nestedLabel(job.destination_port),
    job.place_of_delivery,
    sea?.place_of_delivery,
  );
  const receipt = pickTrimmed(job.place_of_receipt, sea?.place_of_receipt, origin);
  const delivery = pickTrimmed(job.place_of_delivery, sea?.place_of_delivery, dest);
  const jobNo = pickTrimmed(job.job_number);
  const shipperName = pickTrimmed(job.shipper_name, nestedLabel(job.shipper));
  const consigneeName = pickTrimmed(
    job.consignee_name,
    nestedLabel(job.consignee),
    job.customer_name,
    job.billing_party_name,
  );
  const shipperLines = shipperName ? [shipperName] : undefined;
  const consigneeLines = consigneeName ? [consigneeName] : undefined;
  const notifyName = pickTrimmed(
    job.notify_name,
    nestedLabel(job.notify),
    (job as { notify_party_name?: string | null }).notify_party_name,
  );
  const notifyLines = notifyName
    ? [notifyName]
    : consigneeLines;
  // bl_number is a BL alias on jobs — use as HBL when nothing names the house bill.
  const hblNo = pickTrimmed(
    job.sea_fcl_details?.hbl_number,
    job.sea_lcl_details?.hbl_number,
    job.sea_fcl_details?.hbl_number_from_agent,
    job.hbl_number,
    houseBillNumber(job.bills_of_lading),
    job.bl_number,
  );
  const mblNo = pickTrimmed(
    job.sea_fcl_details?.mbl_number,
    job.sea_lcl_details?.mbl_number,
    job.mbl_number,
    // Prefer dedicated MBL; only reuse bl_number when it was not already taken as HBL.
    !job.hbl_number && !job.sea_fcl_details?.hbl_number && !job.sea_lcl_details?.hbl_number
      ? undefined
      : job.bl_number,
  );
  const carrierName = pickTrimmed(
    job.carrier_name,
    nestedLabel(job.carrier),
    job.sea_fcl_details?.shipping_line_name,
    job.airline_name,
  );
  const vesselName = pickTrimmed(
    job.vessel_name,
    job.vessel_number,
    job.sea_fcl_details?.vessel_name,
    job.sea_lcl_details?.vessel_name,
  );
  const voyageNo = pickTrimmed(
    job.voyage_number,
    job.sea_fcl_details?.voyage_number,
    job.sea_lcl_details?.voyage_number,
  );
  const bookingNo = pickTrimmed(
    job.booking_number,
    job.carrier_booking_ref,
    job.client_booking_no,
    job.sea_fcl_details?.booking_number,
    job.sea_fcl_details?.carrier_booking_ref,
    job.sea_lcl_details?.booking_number,
    job.sea_lcl_details?.carrier_booking_ref,
  );
  const flightNo = pickTrimmed(
    job.flight_number,
    job.flight_no,
    job.air_details?.flight_number,
    job.arrival_flight_number,
  );
  const vesselFlight = [vesselName || flightNo, voyageNo, carrierName]
    .filter(Boolean)
    .join(' / ');
  const commodity = pickTrimmed(job.commodity, job.commodity_description);
  const incoterm = pickTrimmed(
    job.incoterms,
    job.sea_fcl_details?.incoterms,
    job.sea_lcl_details?.incoterms,
  );
  const freightTerms = pickTrimmed(
    job.freight_terms,
    job.sea_fcl_details?.freight_terms,
    job.sea_lcl_details?.freight_terms,
    job.air_details?.freight_type,
  );
  const etd = formatReportLayoutDate(
    pickTrimmed(job.etd, job.sea_fcl_details?.etd, job.sea_lcl_details?.etd),
  );
  const eta = formatReportLayoutDate(
    pickTrimmed(job.eta, job.sea_fcl_details?.eta, job.sea_lcl_details?.eta),
  );
  const fromContainers = containersFromJob(job);
  const fromCargo = cargoTotalsFromJob(job);
  const marks = marksFromJob(job);
  const remarks = pickTrimmed(job.customer_remarks, job.notes);
  const boeNo = pickTrimmed(
    (job as { boe_number?: string | null }).boe_number,
    job.sea_fcl_details?.customs_entry_number,
    job.sea_lcl_details?.customs_entry_number,
  );
  const igmNo = pickTrimmed(
    (job as { igm_number?: string | null }).igm_number,
    (job as { igm_no?: string | null }).igm_no,
  );
  const preCarriage = pickTrimmed(
    job.service_scope,
    job.transhipment_port,
    (sea as { transhipment_port?: string | null } | null)?.transhipment_port,
  );
  const shippedOnBoard = formatReportLayoutDate(
    pickTrimmed(
      (sea as { sailed_at?: string | null } | null)?.sailed_at,
      (job as { sailed_at?: string | null }).sailed_at,
      job.etd,
      job.sea_fcl_details?.etd,
      job.sea_lcl_details?.etd,
    ),
  );
  const loadType = pickTrimmed(
    (sea as { stuffing_location?: string | null } | null)?.stuffing_location,
    (job as { stuffing_location?: string | null }).stuffing_location,
    job.job_type?.includes('FCL')
      ? 'FCL'
      : job.job_type?.includes('LCL')
        ? 'LCL'
        : undefined,
  );
  const numberOfBls =
    job.number_of_originals != null
      ? String(job.number_of_originals)
      : pickTrimmed(
          (sea as { bl_type?: string | null } | null)?.bl_type,
          (job as { bl_type?: string | null }).bl_type,
        );
  const containerRows = containerRowsFromJob(job);
  return {
    // Job-only catalogue: document no. may equal job no. Invoice merge strips this.
    invoiceNumber: jobNo,
    jobNumber: jobNo,
    shipmentNumber: pickTrimmed(job.barcode, job.barcode_value),
    invoiceDate: formatReportLayoutDate(
      pickTrimmed(job.job_date, job.created_at?.slice(0, 10), job.air_details?.flight_date),
    ),
    etd,
    eta,
    // Party name only — never route·commodity (that spilled into Bill To / Shipper
    // on invoice formats opened from Job → Reports).
    billToName: consigneeName || shipperName,
    billToAddress: undefined,
    shipperLines,
    shipperAccountNo: pickTrimmed(
      job.shipper_account_number,
      job.shipper_account_no,
      job.shipper?.account_number,
      job.shipper?.account_no,
    ),
    consigneeLines,
    consigneeAccountNo: pickTrimmed(
      job.consignee_account_number,
      job.consignee_account_no,
      job.consignee?.account_number,
      job.consignee?.account_no,
    ),
    notifyLines,
    pol: origin,
    pod: dest,
    placeOfReceipt: receipt,
    portOfLoading: origin,
    placeOfDelivery: delivery,
    portOfDischarge: dest,
    commodity: pickTrimmed(fromCargo.commodity, commodity),
    vesselFlight: vesselFlight || undefined,
    voyageNo: voyageNo || undefined,
    bookingNo,
    carrier: carrierName,
    currencyCode: pickTrimmed(job.currency_code),
    hawbNo: pickTrimmed(job.air_details?.hawb_number, job.hawb_number, job.hawb_no),
    mawbNo: pickTrimmed(
      job.air_details?.mawb_number,
      job.mawb_number,
      job.mawb_no,
      // Ocean MBL also feeds faces that read mawbNo as master BL.
      mblNo,
    ),
    hblNo,
    // MBL for master reference; booking stays on bookingNo (HBL faces read both).
    referenceNo: mblNo || bookingNo || hblNo,
    boeNo,
    igmNo,
    pieces: fromCargo.pieces,
    grossWeight: fromCargo.grossWeight || fromContainers.grossWeight,
    measurement: fromCargo.measurement || fromContainers.measurement,
    chargeableWeight: job.chargeable_weight ? String(job.chargeable_weight) : undefined,
    netWeight: fromCargo.netWeight || fromContainers.netWeight,
    containerNo: fromContainers.containerNo,
    sealNo: fromContainers.sealNo,
    containerType: fromContainers.containerType,
    loadType,
    preCarriage,
    shippedOnBoardDate: shippedOnBoard,
    onBoardDate: shippedOnBoard,
    numberOfBls,
    containerRows,
    marks,
    incoterm,
    freightPayableAt: pickTrimmed(job.freight_payable_at),
    freightTermsNote: freightTerms,
    remarks,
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
      try {
        const [enriched] = await enrichJobsWithDisplayNames([job]);
        if (enriched) job = enriched;
      } catch {
        /* display-name enrich optional */
      }
    }
    // Attach cargo when missing so marks / description map into the face.
    if (!job.cargo?.length) {
      try {
        const cargo = (await jobService.listCargo(jobId.trim())) as Job['cargo'];
        if (cargo?.length) job = { ...job, cargo };
      } catch {
        /* cargo optional */
      }
    }
    // A house bill created on the job is a record of its own; GET /jobs/:id may leave it out.
    const sea = job.sea_fcl_details || job.sea_lcl_details;
    const hasHouseNo = sea?.hbl_number?.trim() || job.sea_fcl_details?.hbl_number_from_agent?.trim();
    if (!hasHouseNo && !job.air_details && !houseBillNumber(job.bills_of_lading)) {
      try {
        const bills = (await jobService.listBillsOfLading(jobId.trim())) as Job['bills_of_lading'];
        if (bills?.length) job = { ...job, bills_of_lading: bills };
      } catch {
        /* bills optional */
      }
    }
    let next = mergeJobPdfData(data, jobRecordToFormatPdfData(job));
    // show_all often carries display ports / vessel / parties when GET /jobs is thin.
    try {
      const showAll = await jobService.getShowAll(jobId.trim());
      const bag: Record<string, unknown> = {};
      for (const section of showAll.sections || []) {
        Object.assign(bag, section.data);
      }
      const str = (key: string) => {
        const v = bag[key];
        return typeof v === 'string' && v.trim() ? v.trim() : undefined;
      };
      const nested = (key: string) => {
        const v = bag[key];
        if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
        const rec = v as Record<string, unknown>;
        const name = typeof rec.name === 'string' ? rec.name.trim() : '';
        const code = typeof rec.code === 'string' ? rec.code.trim() : '';
        return name || code || undefined;
      };
      const notifyLabel =
        str('notify_name') || nested('notify') || str('notify_party_name') || nested('notify_party');
      next = mergeJobPdfData(next, {
        shipperLines:
          next.shipperLines?.length
            ? next.shipperLines
            : str('shipper_name')
              ? [str('shipper_name')!]
              : nested('shipper')
                ? [nested('shipper')!]
                : undefined,
        consigneeLines:
          next.consigneeLines?.length
            ? next.consigneeLines
            : str('consignee_name')
              ? [str('consignee_name')!]
              : nested('consignee')
                ? [nested('consignee')!]
                : undefined,
        notifyLines: notifyLabel ? [notifyLabel] : next.notifyLines,
        pol: next.pol || str('origin_port_code') || str('origin_port_name') || nested('origin_port'),
        pod: next.pod || str('dest_port_code') || str('dest_port_name') || nested('dest_port'),
        placeOfReceipt:
          next.placeOfReceipt ||
          str('place_of_receipt') ||
          str('origin_port_name') ||
          nested('origin_port'),
        portOfLoading:
          next.portOfLoading ||
          str('origin_port_code') ||
          str('origin_port_name') ||
          nested('origin_port'),
        placeOfDelivery:
          next.placeOfDelivery ||
          str('place_of_delivery') ||
          str('dest_port_name') ||
          nested('dest_port'),
        portOfDischarge:
          next.portOfDischarge ||
          str('dest_port_code') ||
          str('dest_port_name') ||
          nested('dest_port'),
        vesselFlight:
          next.vesselFlight ||
          [str('vessel_name') || str('vessel_number'), str('voyage_number')]
            .filter(Boolean)
            .join(' / ') ||
          undefined,
        voyageNo: next.voyageNo || str('voyage_number'),
        bookingNo:
          next.bookingNo ||
          str('booking_number') ||
          str('carrier_booking_ref') ||
          str('client_booking_no'),
        hblNo: next.hblNo || str('hbl_number') || str('bl_number'),
        referenceNo:
          next.referenceNo ||
          str('mbl_number') ||
          str('booking_number') ||
          str('hbl_number'),
        mawbNo: next.mawbNo || str('mbl_number') || str('mawb_number'),
        carrier: next.carrier || str('carrier_name') || nested('carrier') || str('shipping_line_name'),
        commodity: next.commodity || str('commodity') || str('commodity_description'),
        freightTermsNote:
          next.freightTermsNote || str('freight_terms') || str('incoterms'),
        incoterm: next.incoterm || str('incoterms'),
        freightPayableAt: next.freightPayableAt || str('freight_payable_at'),
        preCarriage:
          next.preCarriage || str('service_scope') || str('transhipment_port'),
        loadType: next.loadType || str('stuffing_location') || str('bl_type'),
        containerType: next.containerType || str('container_type_name') || str('container_type_code'),
        containerNo: next.containerNo || str('container_number'),
        sealNo: next.sealNo || str('seal_number'),
        pieces: next.pieces || (bag.pieces != null ? String(bag.pieces) : undefined),
        grossWeight:
          next.grossWeight ||
          (bag.gross_weight != null ? String(bag.gross_weight) : undefined),
        measurement:
          next.measurement ||
          (bag.volume_cbm != null ? String(bag.volume_cbm) : undefined),
        netWeight:
          next.netWeight ||
          (bag.net_weight != null ? String(bag.net_weight) : undefined) ||
          (bag.net_weight_kg != null ? String(bag.net_weight_kg) : undefined),
        etd: next.etd || formatReportLayoutDate(str('etd')),
        eta: next.eta || formatReportLayoutDate(str('eta')),
        shippedOnBoardDate:
          next.shippedOnBoardDate ||
          formatReportLayoutDate(str('sailed_at')) ||
          formatReportLayoutDate(str('etd')),
        onBoardDate:
          next.onBoardDate ||
          formatReportLayoutDate(str('sailed_at')) ||
          formatReportLayoutDate(str('etd')),
        numberOfBls:
          next.numberOfBls ||
          (bag.number_of_originals != null ? String(bag.number_of_originals) : undefined) ||
          str('bl_type'),
        boeNo: next.boeNo || str('boe_number') || str('customs_entry_number'),
        igmNo: next.igmNo || str('igm_number') || str('igm_no'),
      });
    } catch {
      /* show_all optional */
    }
    try {
      const customs = await jobService.getDetailTab(jobId.trim(), 'customs_refs');
      const rows = Array.isArray(customs)
        ? customs
        : Array.isArray((customs as { items?: unknown[] }).items)
          ? (customs as { items: unknown[] }).items
          : Array.isArray((customs as { refs?: unknown[] }).refs)
            ? (customs as { refs: unknown[] }).refs
            : [];
      for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const rec = row as Record<string, unknown>;
        const boe = pickTrimmed(
          typeof rec.boe_number === 'string' ? rec.boe_number : undefined,
          typeof rec.boe_no === 'string' ? rec.boe_no : undefined,
          typeof rec.customs_entry_number === 'string'
            ? rec.customs_entry_number
            : undefined,
          typeof rec.entry_number === 'string' ? rec.entry_number : undefined,
          typeof rec.reference === 'string' ? rec.reference : undefined,
        );
        const igm = pickTrimmed(
          typeof rec.igm_number === 'string' ? rec.igm_number : undefined,
          typeof rec.igm_no === 'string' ? rec.igm_no : undefined,
        );
        if (boe && !next.boeNo) {
          next = mergePdfData(next, { boeNo: boe });
        }
        if (igm && !next.igmNo) {
          next = mergePdfData(next, { igmNo: igm });
        }
        if (next.boeNo && next.igmNo) break;
      }
    } catch {
      /* customs refs optional */
    }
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
            notifyLines: next.notifyLines?.length ? next.notifyLines : lines,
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
    // Dedicated Notify party when job/booking exposes notify_id (HBL Notify block).
    const notifyPartyId = pickTrimmed(
      (job as { notify_id?: string | null }).notify_id,
      (job as { switch_notify_id?: string | null }).switch_notify_id,
    );
    if (isEntityId(notifyPartyId)) {
      try {
        const notify = await partyService.getById(notifyPartyId!);
        const lines = partyToFormatPdfLines(notify);
        if (lines.length) next = mergePdfData(next, { notifyLines: lines });
      } catch {
        /* keep consignee fallback */
      }
    } else {
      try {
        const booking = await jobService.getDetailTab(jobId.trim(), 'booking_form');
        const bag =
          booking && typeof booking === 'object' && !Array.isArray(booking)
            ? (booking as Record<string, unknown>)
            : {};
        const parties = Array.isArray(bag.parties)
          ? bag.parties
          : Array.isArray(bag.items)
            ? bag.items
            : [];
        for (const row of parties) {
          if (!row || typeof row !== 'object') continue;
          const rec = row as Record<string, unknown>;
          const role = String(rec.role || rec.party_role || rec.type || '').toUpperCase();
          if (!/NOTIFY/.test(role)) continue;
          const id = pickTrimmed(
            typeof rec.party_id === 'string' ? rec.party_id : undefined,
            typeof rec.id === 'string' ? rec.id : undefined,
          );
          if (isEntityId(id)) {
            const notify = await partyService.getById(id!);
            const lines = partyToFormatPdfLines(notify);
            if (lines.length) {
              next = mergePdfData(next, { notifyLines: lines });
              break;
            }
          }
          const name = pickTrimmed(
            typeof rec.name === 'string' ? rec.name : undefined,
            typeof rec.party_name === 'string' ? rec.party_name : undefined,
          );
          if (name) {
            next = mergePdfData(next, { notifyLines: [name] });
            break;
          }
        }
      } catch {
        /* booking_form optional */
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
  opts?: { formatCode?: string; parameters?: Record<string, string> },
): Promise<InvoiceFormatPdfData> {
  // Accounts ledgers, vouchers and aging read the finance services. A failure is shown, not printed as a blank report.
  const creditNoteId = opts?.parameters?.credit_note_id?.trim();
  if (creditNoteId && opts?.formatCode && isCreditNoteReportFormatCode(opts.formatCode)) {
    return { entityBound: true, creditNote: await loadCreditNoteReportRecord(creditNoteId) };
  }
  const debitNoteId = opts?.parameters?.debit_note_id?.trim();
  if (debitNoteId && opts?.formatCode && isDebitNoteReportFormatCode(opts.formatCode)) {
    return { entityBound: true, debitNote: await loadDebitNoteReportRecord(debitNoteId) };
  }
  // MY REPORTS lists cover many records: they are read by date and branch, not from the open job.
  if (opts?.formatCode && myReportListFor(opts.formatCode)) {
    const [record, myReportList] = await Promise.all([resolveCatalogContextPdfData(context), loadMyReportList(opts.formatCode, opts.parameters)]);
    return { ...record, myReportList };
  }
  if (opts?.formatCode && isMyReportForm(opts.formatCode)) {
    return { entityBound: true, printedBy: useAuthStore.getState().user?.email?.trim() || undefined, myReportForms: await loadMyReportForm(opts.formatCode, context ?? {}, opts.parameters) };
  }
  if (opts?.formatCode && isMyReportPlain(opts.formatCode)) {
    const by = useAuthStore.getState().user?.email?.trim() || undefined;
    const [record, myReportForms] = await Promise.all([
      resolveCatalogContextPdfData(context),
      isMyReportPlainList(opts.formatCode) ? loadMyReportPlainList(opts.formatCode, opts.parameters, by) : loadMyReportForm(opts.formatCode, context ?? {}, opts.parameters),
    ]);
    return { ...record, entityBound: true, printedBy: by, myReportForms };
  }
  const accountsFace = opts?.formatCode ? accountsFaceFor(opts.formatCode) : undefined;
  const financeKind = financeKindFor(accountsFace);
  if (financeKind) {
    const [record, finance] = await Promise.all([
      resolveCatalogContextPdfData(context),
      loadAccountsFinance(financeKind, context ?? {}, opts?.parameters),
    ]);
    return finance ? { ...record, finance } : record;
  }
  const outstandingMode = outstandingFor(accountsFace);
  if (outstandingMode && context) {
    const [record, outstanding] = await Promise.all([resolveCatalogContextPdfData(context), loadOutstanding(outstandingMode, context)]);
    return outstanding ? { ...record, outstanding } : record;
  }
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
  let invoiceHadPricedLines = false;
  if (isEntityId(invoiceId)) {
    try {
      const invoice = await invoiceService.getById(invoiceId);
      const mapped = invoiceRecordToFormatPdfData(invoice);
      invoiceHadPricedLines = hasPricedLines(mapped.lines);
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
          if (invoiceHadPricedLines || hasPricedLines(data.lines)) {
            delete (fromPayload as { lines?: unknown }).lines;
          }
          data = mergePdfData(data, fromPayload);
          if (hasPricedLines(data.lines)) invoiceHadPricedLines = true;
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
    // Job charges when the open invoice has no priced lines (description-only
    // stubs / empty payload must not block job hydrate — Format-9 PARTICULARS).
    if (!hasPricedLines(data.lines) && !invoiceHadPricedLines) {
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

  // Freight Manifest (LCL Exports / Groupage Imports) from a consolidation
  // master → one table row per house / child job under the master header meta.
  if (
    (formatCode === 'FREIGHT_MANIFEST_LCL_EXPORTS_REPORT_FORMAT' ||
      formatCode === 'FREIGHT_MANIFEST_FOR_GROUPAGE_IMPORTS_LCL_REPORT_FORMAT') &&
    jobIdsToLoad.length
  ) {
    data = await enrichFreightManifestConsolidationChildren(jobIdsToLoad[0]!, data);
  }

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

  // Formats with charge lines: Total = sum of all charge amounts.
  return withTotalFromChargeLines(data);
}
