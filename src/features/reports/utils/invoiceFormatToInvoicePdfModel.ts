import type {
  InvoicePdfChargeLine,
  InvoicePdfModel,
} from '@/features/invoices/utils/generateInvoicePdf';
import type { InvoiceFormatPreview } from '../types/invoiceFormatPreview.types';
import type { CreditNoteReportRecord } from './generateCreditNoteReportFormatPdf';
import type { DebitNoteReportRecord } from './generateDebitNoteReportFormatPdf';
import type { AccountsFinanceData } from '../accounts/finance/buildAccountsFinance';
import type { MyReportListData } from '../myReports/myReportLayout';
import type { MyReportForm } from '../myReports/myReportForms';

export type InvoiceFormatPdfLine = {
  /** Invoice line or job charge id when hydrated from a live record. */
  id?: string;
  description: string;
  qty?: string;
  rate?: string;
  amount?: string;
  currency?: string;
  /** Present only when the charge or invoice line carries a tax amount. */
  taxAmount?: string;
  /** India tax-invoice columns. Omitted when the charge has no value. */
  sac?: string;
  taxable?: string;
  sgstRate?: string;
  sgstAmount?: string;
  cgstRate?: string;
  cgstAmount?: string;
  igstRate?: string;
  igstAmount?: string;
};

export type InvoiceFormatPdfData = {
  /**
   * When true (entity deep-link / selected quotation|invoice|job|party), missing
   * mapped fields render as N/A instead of demo sample values.
   */
  entityBound?: boolean;
  /** Tenant / org display name for shared header chrome (dynamic, not per-format). */
  companyName?: string;
  companyAddress?: string;
  companyWeb?: string;
  companyPhone?: string;
  companyEmail?: string;
  /** Registered organization logo URL from org profile (never invent a placeholder). */
  logoUrl?: string;
  /** Footer "Printed By" value from session user or org. */
  printedBy?: string;
  /** Footer "Printed Date" value. Defaults to now when omitted. */
  printedDate?: string;
  invoiceNumber?: string;
  quotationNumber?: string;
  jobNumber?: string;
  shipmentNumber?: string;
  referenceNo?: string;
  /** Carrier / client booking reference when present on the job. */
  bookingNo?: string;
  /** Voyage number when distinct from vesselFlight. */
  voyageNo?: string;
  /** House air waybill number from the open job or shipment. */
  hawbNo?: string;
  /** Master air waybill number from the open job. */
  mawbNo?: string;
  /** Master bill of lading number from the open job (ocean). */
  mblNo?: string;
  /** House bill of lading number from the open job or shipment. */
  hblNo?: string;
  invoiceDate?: string;
  dueDate?: string;
  validUntil?: string;
  etd?: string;
  eta?: string;
  billToName?: string;
  billToAddress?: string;
  billToPhone?: string;
  billToEmail?: string;
  /** Party VAT / GSTIN for bill-to block (never invent). */
  billToGstin?: string;
  /** Org VAT for header (from organization profile). */
  vatNo?: string;
  /** Org TIN when present on profile. */
  tinNo?: string;
  /** Invoice remarks / narration. */
  remarks?: string;
  /** Bill of Entry / customs entry from the linked job. */
  boeNo?: string;
  /** Import General Manifest from the linked job. */
  igmNo?: string;
  /** Dynamic Shipper / From block lines from party or job. */
  shipperLines?: string[];
  /** Shipper IATA / carrier account number when the job stores one. */
  shipperAccountNo?: string;
  /** Dynamic Consignee / To / Customer block lines. */
  consigneeLines?: string[];
  /** Consignee IATA / carrier account number when the job stores one. */
  consigneeAccountNo?: string;
  /** Dynamic Notify / third party block lines. */
  notifyLines?: string[];
  pol?: string;
  pod?: string;
  commodity?: string;
  vesselFlight?: string;
  incoterm?: string;
  currencyCode?: string;
  lines?: InvoiceFormatPdfLine[];
  /**
   * Prefer these over charge-line remapping — HBL / container grids
   * (e.g. FG_HBL_HKG BL draft).
   */
  tableHeaders?: string[];
  tableRows?: string[][];
  subtotal?: string;
  tax?: string;
  total?: string;
  /** Ready-to-print ledger, aging, voucher or statement data for Accounts finance faces. */
  finance?: AccountsFinanceData;
  /** Live rows of a MY REPORTS list. */
  myReportList?: MyReportListData;
  /** Live values of a MY REPORTS form; one entry per printed document. */
  myReportForms?: MyReportForm[];
  /** Unpaid invoices of the customer, for Accounts invoices that list them. */
  outstanding?: Pick<AccountsFinanceData, 'rows' | 'aging'>;
  /** The credit note chosen on the reports screen, for Credit Note Report Format-1…10. */
  creditNote?: CreditNoteReportRecord;
  /** The debit note chosen on the reports screen, for Debit Note Report Format-1…10. */
  debitNote?: DebitNoteReportRecord;
  /** Figures stored on the invoice record. `lineSum` is the line total they belong to. Used by Accounts faces. */
  storedTotals?: {
    subtotal?: number;
    tax?: number;
    total?: number;
    paid?: number;
    balance?: number;
    exchangeRate?: number;
    taxRate?: number;
    lineSum?: number;
  };
  /** Cargo figures from the job or shipment. Omitted when the record has none. */
  pieces?: string;
  grossWeight?: string;
  measurement?: string;
  /** Air freight: the weight that is charged, in kg. */
  chargeableWeight?: string;
  /** Optional net weight (HBL Format-147 cargo + annex). */
  netWeight?: string;
  containerNo?: string;
  containerType?: string;
  sealNo?: string;
  /** Optional FCL/LCL. */
  loadType?: string;
  /** Optional shipped-on-board date. */
  shippedOnBoardDate?: string;
  onBoardDate?: string;
  /** Optional freight payable-at place. */
  freightPayableAt?: string;
  /** Optional cargo freight-terms note (e.g. ALL DESTINATION CHARGES…). */
  freightTermsNote?: string;
  /** Ocean HBL cargo marks / totals-in-words. */
  marks?: string;
  containersInWords?: string;
  /** Multi-container rows for HBL Draft Format-6. */
  containerRows?: Array<{
    marks: string;
    packages: string;
    description: string;
    weight: string;
    measurement: string;
  }>;
  placeOfReceipt?: string;
  portOfLoading?: string;
  placeOfDelivery?: string;
  portOfDischarge?: string;
  preCarriage?: string;
  numberOfBls?: string;
  /** Default organization bank account. Omitted when none is stored. */
  bankName?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankIban?: string;
  bankSwift?: string;
  /** Bank branch / city line under Bank Details → Address (org hub when bank has none). */
  bankAddress?: string;
  /** Optional HAWB face slots (catalogue fixture or enriched shipment). */
  carrier?: string;
  declaredCarriage?: string;
  declaredCustoms?: string;
  insurance?: string;
  handling?: string;
  accounting?: string;
  otherCharges?: string;
  executedAt?: string;
  executedOn?: string;
  /** Optional measured-face footer override (e.g. Page 1 of 2). */
  pageLabel?: string;
};

export const REPORT_FIELD_NA = 'N/A';

export function reportFieldOrNa(
  value: string | null | undefined,
  entityBound: boolean,
): string | undefined {
  const v = String(value ?? '').trim();
  if (v) return v;
  return entityBound ? REPORT_FIELD_NA : undefined;
}

function parseMoney(raw?: string): number | undefined {
  if (raw == null || !String(raw).trim()) return undefined;
  const n = Number(String(raw).replace(/,/g, ''));
  return Number.isFinite(n) ? n : undefined;
}

function parseQty(raw?: string): number | undefined {
  if (raw == null || !String(raw).trim()) return undefined;
  const n = Number(String(raw).replace(/,/g, ''));
  return Number.isFinite(n) ? n : undefined;
}

const DEMO_LINES: InvoicePdfChargeLine[] = [
  {
    description: 'Freight - Jebel Ali to Singapore',
    detail: 'Ocean FCL',
    qty: 1,
    unit: 'SHPT',
    rate: 1250,
    amount: 1250,
  },
  {
    description: 'Documentation fee',
    qty: 1,
    unit: 'DOC',
    rate: 75,
    amount: 75,
  },
  {
    description: 'THC origin',
    qty: 1,
    unit: 'CNT',
    rate: 120,
    amount: 120,
  },
];

function titlesForPreview(preview: InvoiceFormatPreview): {
  documentTitle: string;
  documentSubtitle: string;
  detailsSectionTitle: string;
  numberLabel: string;
  dateLabel: string;
  copyLabel: string;
  currencyCode: string;
  vatRate: number;
  pageSize: 'A4' | 'Letter';
  shipmentCommodity: string;
} {
  const kind = preview.layoutKind;
  const pageSize = preview.paper === 'Letter' || kind === 'usa' ? 'Letter' : 'A4';

  if (kind === 'debit_vietnam') {
    return {
      documentTitle: 'DEBIT NOTE',
      documentSubtitle: 'DEBIT NOTE / STATEMENT OF CHARGES',
      detailsSectionTitle: 'DEBIT NOTE DETAILS',
      numberLabel: 'Debit No.',
      dateLabel: 'Debit Date',
      copyLabel: 'ORIGINAL',
      currencyCode: 'USD',
      vatRate: 0,
      pageSize: 'A4',
      shipmentCommodity: 'Freight charges',
    };
  }

  if (kind === 'tax_india' || preview.showGst) {
    return {
      documentTitle: 'TAX INVOICE',
      documentSubtitle: 'TAX INVOICE / STATEMENT OF CHARGES',
      detailsSectionTitle: 'INVOICE DETAILS',
      numberLabel: 'Invoice No.',
      dateLabel: 'Invoice Date',
      copyLabel: 'ORIGINAL',
      currencyCode: 'INR',
      vatRate: 18,
      pageSize: 'A4',
      shipmentCommodity: 'Freight & logistics',
    };
  }

  if (kind === 'arabic_rtl' || preview.showArabic || preview.rtl) {
    return {
      documentTitle: 'INVOICE',
      documentSubtitle: 'TAX INVOICE / STATEMENT OF CHARGES',
      detailsSectionTitle: 'INVOICE DETAILS',
      numberLabel: 'Invoice No.',
      dateLabel: 'Invoice Date',
      copyLabel: 'ORIGINAL',
      currencyCode: 'AED',
      vatRate: 5,
      pageSize: 'A4',
      shipmentCommodity: 'Freight & logistics',
    };
  }

  if (kind === 'usa') {
    return {
      documentTitle: 'INVOICE',
      documentSubtitle: 'COMMERCIAL INVOICE / STATEMENT OF CHARGES',
      detailsSectionTitle: 'INVOICE DETAILS',
      numberLabel: 'Invoice No.',
      dateLabel: 'Invoice Date',
      copyLabel: 'ORIGINAL',
      currencyCode: 'USD',
      vatRate: 0,
      pageSize,
      shipmentCommodity: 'Freight & logistics',
    };
  }

  if (kind === 'warehouse') {
    return {
      documentTitle: 'INVOICE',
      documentSubtitle: 'WAREHOUSE INVOICE / STATEMENT OF CHARGES',
      detailsSectionTitle: 'INVOICE DETAILS',
      numberLabel: 'Invoice No.',
      dateLabel: 'Invoice Date',
      copyLabel: 'ORIGINAL',
      currencyCode: 'AED',
      vatRate: 5,
      pageSize: 'A4',
      shipmentCommodity: 'Warehouse / storage',
    };
  }

  if (kind === 'land') {
    return {
      documentTitle: 'INVOICE',
      documentSubtitle: 'LAND FREIGHT INVOICE / STATEMENT OF CHARGES',
      detailsSectionTitle: 'INVOICE DETAILS',
      numberLabel: 'Invoice No.',
      dateLabel: 'Invoice Date',
      copyLabel: 'ORIGINAL',
      currencyCode: 'AED',
      vatRate: 5,
      pageSize: 'A4',
      shipmentCommodity: 'Land freight',
    };
  }

  if (kind === 'summary') {
    return {
      documentTitle: 'INVOICE',
      documentSubtitle: 'SUMMARY INVOICE / STATEMENT OF CHARGES',
      detailsSectionTitle: 'INVOICE DETAILS',
      numberLabel: 'Invoice No.',
      dateLabel: 'Invoice Date',
      copyLabel: 'ORIGINAL',
      currencyCode: 'AED',
      vatRate: 5,
      pageSize: 'A4',
      shipmentCommodity: 'Freight & logistics',
    };
  }

  if (kind === 'simple') {
    return {
      documentTitle: 'INVOICE',
      documentSubtitle: 'INVOICE / STATEMENT OF CHARGES',
      detailsSectionTitle: 'INVOICE DETAILS',
      numberLabel: 'Invoice No.',
      dateLabel: 'Invoice Date',
      copyLabel: 'ORIGINAL',
      currencyCode: 'AED',
      vatRate: 5,
      pageSize: 'A4',
      shipmentCommodity: 'Freight & logistics',
    };
  }

  return {
    documentTitle: 'INVOICE',
    documentSubtitle: 'TAX INVOICE / STATEMENT OF CHARGES',
    detailsSectionTitle: 'INVOICE DETAILS',
    numberLabel: 'Invoice No.',
    dateLabel: 'Invoice Date',
    copyLabel: 'ORIGINAL',
    currencyCode: 'AED',
    vatRate: 5,
    pageSize,
    shipmentCommodity: 'Freight & logistics',
  };
}

/**
 * Map catalog Invoice Report Format-* preview (+ optional live data)
 * onto the shared KingFisher / Fresa-style tax-invoice PDF model.
 */
export function invoiceFormatToInvoicePdfModel(
  preview: InvoiceFormatPreview,
  data: InvoiceFormatPdfData = {},
): InvoicePdfModel {
  const meta = titlesForPreview(preview);
  const currency = (data.currencyCode || meta.currencyCode).trim().toUpperCase() || meta.currencyCode;

  const lines: InvoicePdfChargeLine[] =
    data.lines?.length
      ? data.lines.map((line) => {
          const qty = parseQty(line.qty);
          const rate = parseMoney(line.rate);
          const amount = parseMoney(line.amount);
          return {
            description: line.description || 'Charge',
            qty,
            unit: qty != null ? 'UNIT' : undefined,
            rate,
            amount: amount ?? (qty != null && rate != null ? qty * rate : undefined),
          };
        })
      : data.entityBound
        ? []
        : DEMO_LINES;

  const linesSum = lines.reduce((sum, line) => sum + (line.amount ?? 0), 0);
  const hasLineAmounts = lines.some((line) => line.amount != null);
  const subtotal =
    (hasLineAmounts ? linesSum : undefined) ??
    parseMoney(data.subtotal) ??
    linesSum;
  // When entity-bound, never invent VAT from layout vatRate — use backend tax only.
  const vatAmount = data.entityBound
    ? (parseMoney(data.tax) ?? 0)
    : (parseMoney(data.tax) ??
      (meta.vatRate > 0 ? Math.round(subtotal * (meta.vatRate / 100) * 100) / 100 : 0));
  // Formats with charge lines: Total = sum of those charge amounts.
  const grandTotal = hasLineAmounts
    ? linesSum
    : (parseMoney(data.total) ?? subtotal + vatAmount);
  // Discount is not invented — pass through only if present on data (else 0 for demo chrome).
  const discountAmount = parseMoney((data as { discount?: string }).discount) ?? 0;

  const formatLabel = preview.name.replace(/Fresa/gi, 'KingFisher');

  return {
    pageSize: meta.pageSize,
    documentTitle: meta.documentTitle,
    documentSubtitle: meta.documentSubtitle,
    detailsSectionTitle: meta.detailsSectionTitle,
    numberLabel: meta.numberLabel,
    dateLabel: meta.dateLabel,
    copyLabel: meta.copyLabel,
    invoiceNumber:
      data.invoiceNumber ||
      (data.entityBound
        ? REPORT_FIELD_NA
        : `KFW-INV-2026-00${String(preview.formatNumber).padStart(2, '0')}`),
    invoiceDate:
      data.invoiceDate || (data.entityBound ? REPORT_FIELD_NA : '14-Sep-2026'),
    dueDate:
      data.dueDate ||
      data.validUntil ||
      (data.entityBound ? REPORT_FIELD_NA : '28-Sep-2026'),
    jobRef:
      data.jobNumber ||
      data.shipmentNumber ||
      (data.entityBound ? REPORT_FIELD_NA : `JOB-2026-${1000 + preview.formatNumber}`),
    currencyCode: currency,
    vatRate: meta.vatRate,
    billTo: {
      client:
        data.billToName ||
        (data.entityBound ? REPORT_FIELD_NA : 'Demo Customer Trading Co.'),
      attn: data.entityBound ? REPORT_FIELD_NA : 'Accounts Payable',
      phone: data.entityBound ? REPORT_FIELD_NA : '+971 4 000 0000',
      email: data.entityBound ? REPORT_FIELD_NA : 'ap@demo-customer.example',
      addressLines: data.billToAddress
        ? [data.billToAddress]
        : data.entityBound
          ? [REPORT_FIELD_NA]
          : ['Plot 12, JAFZA', 'Dubai, UAE'],
      vatNumber: preview.showGst
        ? data.entityBound
          ? REPORT_FIELD_NA
          : '29AAAAA0000A1Z5'
        : undefined,
    },
    shipment: data.entityBound
      ? {
          blAwb:
            data.hblNo ||
            data.hawbNo ||
            data.mawbNo ||
            data.referenceNo ||
            data.shipmentNumber ||
            REPORT_FIELD_NA,
          vesselFlight: data.vesselFlight || REPORT_FIELD_NA,
          pol: data.pol || REPORT_FIELD_NA,
          pod: data.pod || REPORT_FIELD_NA,
          containerNo: data.containerNo || REPORT_FIELD_NA,
          etdEta:
            [data.etd, data.eta].filter(Boolean).join(' / ') || REPORT_FIELD_NA,
          commodity: data.commodity || REPORT_FIELD_NA,
          grossWtCbm:
            [data.grossWeight, data.measurement].filter(Boolean).join(' / ') ||
            REPORT_FIELD_NA,
        }
      : {
          blAwb: 'BL-DEMO-0042',
          vesselFlight: kindVessel(preview),
          pol: 'Jebel Ali',
          pod: preview.layoutKind === 'usa' ? 'New York' : 'Singapore',
          containerNo: 'MSCU1234567',
          etdEta: '01-Oct-2026 / 18-Oct-2026',
          commodity: meta.shipmentCommodity,
          grossWtCbm: '12,500 kg / 28.4 CBM',
        },
    lines: data.entityBound && !data.lines?.length
      ? [{ description: REPORT_FIELD_NA }]
      : lines,
    subtotal,
    discount: discountAmount,
    taxableAmount: subtotal,
    vatAmount,
    otherCharges: 0,
    grandTotal,
    advanceReceived: 0,
    balanceDue: grandTotal,
    remarks:
      `KingFisher layout for Format-${preview.formatNumber} (${formatLabel}). ` +
      'This is a computer-generated tax invoice / statement of charges. Payment is due by the due date.',
    company: {
      name: data.companyName || 'KingFisher Logistic',
      tagline: 'FREIGHT - LOGISTICS - GENERAL TRADING',
      phone: data.companyPhone || undefined,
      email: data.companyEmail || undefined,
      website: data.companyWeb || undefined,
      logoUrl: data.logoUrl || undefined,
    },
  };
}

function kindVessel(preview: InvoiceFormatPreview): string {
  if (preview.layoutKind === 'land') return 'Truck / Road';
  if (preview.layoutKind === 'warehouse') return '—';
  if (preview.layoutKind === 'usa') return 'MAERSK DEMO / AA123';
  return 'MSC ISABELLA / V.042E';
}
