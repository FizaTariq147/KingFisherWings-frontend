import type { InvoiceFormatPreview } from '../types/invoiceFormatPreview.types';
import type { InvoiceFormatPdfData, InvoiceFormatPdfLine } from './invoiceFormatToInvoicePdfModel';
import { sumInvoiceFormatChargeAmounts, withTotalFromChargeLines } from './sumInvoiceFormatChargeAmounts';
import { formatReportLayoutDate } from './formatReportLayoutDate';
import {
  generateInvoiceFormatPreviewPdf,
  type GenerateInvoiceFormatPreviewPdfOptions,
} from './generateInvoiceFormatPreviewPdf';

export type { InvoiceFormatPdfData, InvoiceFormatPdfLine };

export type GenerateInvoiceFormatLayoutPdfOptions = GenerateInvoiceFormatPreviewPdfOptions;

/**
 * Client PDF matching the KingFisher layout preview exactly.
 * Renders the same React preview used in the catalog, then captures it to PDF.
 * Org name + logo come from resolveReportOrgChrome (or options.chrome / logoUrl).
 */
export async function generateInvoiceFormatLayoutPdf(
  preview: InvoiceFormatPreview,
  data: InvoiceFormatPdfData = {},
  options: GenerateInvoiceFormatLayoutPdfOptions = {},
): Promise<Blob> {
  return generateInvoiceFormatPreviewPdf(preview, data, options);
}

/** Map a staff invoice record into layout PDF data (best-effort). */
export function invoiceRecordToFormatPdfData(invoice: {
  invoice_number?: string | null;
  number?: string | null;
  invoice_date?: string | null;
  due_date?: string | null;
  job_id?: string | null;
  job_number?: string | null;
  lpo_number?: string | null;
  party_name?: string | null;
  currency_code?: string | null;
  remarks?: string | null;
  internal_notes?: string | null;
  subtotal?: number | null;
  tax_total?: number | null;
  total_amount?: number | null;
  paid_amount?: number | null;
  outstanding_balance?: number | null;
  exchange_rate?: number | null;
  vat_rate?: number | null;
  lines?: Array<{
    id?: string | null;
    description?: string | null;
    charge_code?: string | null;
    charge_code_id?: string | null;
    quantity?: number | null;
    unit_price?: number | null;
    amount?: number | null;
    line_total?: number | null;
    tax_amount?: number | null;
    sac?: string | null;
    sac_code?: string | null;
  }>;
}): InvoiceFormatPdfData {
  const money = (n: number | null | undefined) =>
    n == null || Number.isNaN(Number(n))
      ? undefined
      : Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const partyName = invoice.party_name?.trim() || undefined;
  const remarks =
    invoice.remarks?.trim() || invoice.internal_notes?.trim() || undefined;
  const stored = (n: number | null | undefined) =>
    n == null || !Number.isFinite(Number(n)) ? undefined : Number(n);
  const lines = (invoice.lines ?? [])
    .map((line) => ({
      id: line.id?.trim() || undefined,
      description: (line.description || line.charge_code || '').trim() || 'Charge',
      qty: line.quantity != null ? String(line.quantity) : undefined,
      rate: money(line.unit_price),
      amount: money(line.amount ?? line.line_total),
      taxAmount: money(line.tax_amount),
      taxable: money(line.amount ?? line.line_total),
      sac: line.sac?.trim() || line.sac_code?.trim() || undefined,
    }))
    .filter((line) => line.description || line.amount || line.qty);
  return withTotalFromChargeLines({
    invoiceNumber: invoice.invoice_number || invoice.number || undefined,
    jobNumber: invoice.job_number?.trim() || undefined,
    invoiceDate: formatReportLayoutDate(invoice.invoice_date),
    dueDate: formatReportLayoutDate(invoice.due_date),
    referenceNo: invoice.lpo_number || undefined,
    billToName: partyName,
    consigneeLines: partyName ? [partyName] : undefined,
    currencyCode: invoice.currency_code || undefined,
    remarks,
    subtotal: money(invoice.subtotal),
    tax: money(invoice.tax_total),
    total: money(invoice.total_amount),
    storedTotals: {
      subtotal: stored(invoice.subtotal),
      tax: stored(invoice.tax_total),
      total: stored(invoice.total_amount),
      paid: stored(invoice.paid_amount),
      balance: stored(invoice.outstanding_balance),
      exchangeRate: stored(invoice.exchange_rate),
      taxRate: stored(invoice.vat_rate),
      lineSum: sumInvoiceFormatChargeAmounts(lines),
    },
    // Prefer invoice charge lines — job charges are only a fallback when empty.
    lines: lines.length ? lines : undefined,
  });
}

/** Map a staff quotation record into layout PDF data (best-effort). */
export function quotationRecordToFormatPdfData(quotation: {
  quotation_number?: string | null;
  quote_no?: string | null;
  quotation_date?: string | null;
  created_at?: string | null;
  valid_until?: string | null;
  job_number?: string | null;
  job_id?: string | null;
  booking_id?: string | null;
  customer_id?: string | null;
  customer_name?: string | null;
  contact_name?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  currency_code?: string | null;
  origin_port_code?: string | null;
  dest_port_code?: string | null;
  origin_port_name?: string | null;
  dest_port_name?: string | null;
  commodity?: string | null;
  incoterm?: string | null;
  carrier_name?: string | null;
  carrier_preference?: string | null;
  subtotal?: number | null;
  tax_total?: number | null;
  total_amount?: number | null;
  revenue_total?: number | null;
  lines?: Array<{
    description?: string | null;
    charge_code?: string | null;
    quantity?: number | null;
    unit_price?: number | null;
    amount?: number | null;
    line_total?: number | null;
  }>;
}): InvoiceFormatPdfData {
  const money = (n: number | null | undefined) =>
    n == null || Number.isNaN(Number(n))
      ? undefined
      : Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const origin =
    quotation.origin_port_code || quotation.origin_port_name || undefined;
  const dest = quotation.dest_port_code || quotation.dest_port_name || undefined;

  const lines = (quotation.lines ?? []).map((line) => ({
    description: line.description || line.charge_code || 'Charge',
    qty: line.quantity != null ? String(line.quantity) : undefined,
    rate: money(line.unit_price),
    amount: money(line.amount ?? line.line_total),
  }));
  const total = money(quotation.total_amount ?? quotation.revenue_total);

  const quoteNo = quotation.quotation_number || quotation.quote_no || undefined;
  const consigneeLines = [
    quotation.customer_name,
    quotation.contact_name ? `Attn: ${quotation.contact_name}` : null,
    quotation.contact_phone,
    quotation.contact_email,
  ].filter((v): v is string => Boolean(v && String(v).trim()));

  return withTotalFromChargeLines({
    invoiceNumber: quoteNo,
    quotationNumber: quoteNo,
    jobNumber: quotation.job_number || undefined,
    shipmentNumber: quotation.booking_id || undefined,
    invoiceDate: formatReportLayoutDate(
      quotation.quotation_date || quotation.created_at?.slice(0, 10) || undefined,
    ),
    dueDate: formatReportLayoutDate(quotation.valid_until),
    validUntil: formatReportLayoutDate(quotation.valid_until),
    billToName: quotation.customer_name || undefined,
    // Keep bill-to address for party blocks; route/commodity belong in meta fields.
    billToAddress: undefined,
    billToPhone: quotation.contact_phone || undefined,
    billToEmail: quotation.contact_email || undefined,
    consigneeLines: consigneeLines.length ? consigneeLines : undefined,
    pol: origin,
    pod: dest,
    commodity: quotation.commodity || undefined,
    vesselFlight: quotation.carrier_name || quotation.carrier_preference || undefined,
    carrier: quotation.carrier_name || quotation.carrier_preference || undefined,
    incoterm: quotation.incoterm || undefined,
    currencyCode: quotation.currency_code || undefined,
    subtotal: money(quotation.subtotal) ?? total,
    tax: money(quotation.tax_total),
    total,
    // Always replace demo charge rows when we have a live quote (even a single total line).
    lines: lines.length
      ? lines
      : total
        ? [{ description: 'Quotation total', qty: '1', amount: total }]
        : undefined,
  });
}
