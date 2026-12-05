import { generateInvoicePdf } from '@/features/invoices/utils/generateInvoicePdf';
import type { InvoicePdfModel } from '@/features/invoices/utils/generateInvoicePdf';
import { commercialNoteToPdfModel } from '@/features/invoices/utils/commercialNoteToPdfModel';
import { getCommercialExtraFormatUiLayout } from '../data/commercialExtraFormatUiLayouts';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './generateInvoiceFormatLayoutPdf';

const DEBIT_NOTE_FORMAT_RE = /^DEBIT_NOTE_REPORT_FORMAT_(\d+)$/i;

/** Catalogue Debit Note Report Format-1…10 (no Fresa pin — classic KingFisher face). */
export function isDebitNoteReportFormatCode(code: string): boolean {
  return DEBIT_NOTE_FORMAT_RE.test(code.trim());
}

export function parseDebitNoteReportFormatNumber(code: string): number | undefined {
  const m = code.trim().match(DEBIT_NOTE_FORMAT_RE);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Formats 2–10 reuse the same classic debit-note face as Format-1.
 * Only Format-1 is listed in the catalogue / dashboard.
 */
export function shouldExposeDebitNoteReportFormatInCatalogue(code: string): boolean {
  const n = parseDebitNoteReportFormatNumber(code);
  if (n == null) return true;
  return n === 1;
}

function parseMoney(raw: string | undefined): number {
  if (!raw) return 0;
  const n = Number(String(raw).replace(/,/g, '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function parseQty(raw: string | undefined): number {
  if (!raw?.trim()) return 1;
  const n = Number(String(raw).replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : 1;
}

/**
 * Build the classic DEBIT NOTE / STATEMENT OF CHARGES PDF for catalogue codes
 * DEBIT_NOTE_REPORT_FORMAT_1…10 — dynamic org logo + company header/footer.
 * Live invoice/debit context overlays demo when present; never embeds Fresa identity.
 */
export async function generateDebitNoteReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isDebitNoteReportFormatCode(code)) return null;
  const formatNumber = parseDebitNoteReportFormatNumber(code) ?? 1;
  const layout = getCommercialExtraFormatUiLayout(code);
  const demo = layout?.demo;

  let orgChrome: Awaited<ReturnType<typeof resolveReportOrgChrome>> | null = null;
  try {
    orgChrome = await resolveReportOrgChrome();
  } catch {
    orgChrome = null;
  }

  const companyName =
    data.companyName?.trim() || orgChrome?.company?.trim() || '';
  const companyAddress =
    data.companyAddress?.trim() || orgChrome?.address?.trim() || '';
  const companyPhone = data.companyPhone?.trim() || orgChrome?.phone?.trim() || '';
  const companyEmail = data.companyEmail?.trim() || orgChrome?.email?.trim() || '';
  const companyWeb = data.companyWeb?.trim() || orgChrome?.web?.trim() || '';
  const logoUrl =
    options.logoUrl?.trim() ||
    data.logoUrl?.trim() ||
    orgChrome?.logoUrl?.trim() ||
    resolveCommercialPdfLogoUrl() ||
    undefined;

  const demoRows = demo?.tableRows ?? [];
  const linesFromDemo = demoRows.map((row) => {
    const qty = parseQty(row[2]);
    const rate = parseMoney(row[3]);
    const amount = parseMoney(row[5]) || qty * rate;
    return {
      description: row[1] || 'Charge',
      quantity: qty,
      unit_price: rate,
      line_total: amount,
    };
  });

  const liveLines = (data.lines ?? []).map((line) => ({
    description: line.description || 'Charge',
    quantity: parseQty(line.qty),
    unit_price: parseMoney(line.rate),
    line_total: parseMoney(line.amount),
  }));

  const lines = liveLines.length ? liveLines : linesFromDemo.length
    ? linesFromDemo
    : [
        {
          description: 'Freight adjustment',
          quantity: 1,
          unit_price: 100,
          line_total: 100,
        },
      ];

  const subtotal =
    parseMoney(data.subtotal) ||
    parseMoney(demo?.subtotal) ||
    lines.reduce((s, l) => s + (l.line_total || 0), 0);
  const taxTotal = parseMoney(data.tax) || parseMoney(demo?.tax) || 0;
  const total =
    parseMoney(data.total) ||
    parseMoney(demo?.total) ||
    subtotal + taxTotal;

  const billToName =
    data.billToName?.trim() ||
    demo?.billToName?.trim() ||
    demo?.partyMid?.lines?.[0]?.trim() ||
    '';
  const billToAddress =
    data.billToAddress?.trim() ||
    demo?.billToAddress?.trim() ||
    (demo?.partyMid?.lines?.slice(1) || []).join(', ') ||
    '';

  const noteNumber =
    data.invoiceNumber?.trim() ||
    demo?.invoiceNo?.replace(/^QTN/i, 'DN') ||
    `DN-${String(1000 + formatNumber).padStart(4, '0')}`;

  const note = {
    id: `debit-format-${formatNumber}`,
    debit_note_number: noteNumber,
    invoice_number: noteNumber,
    party_name: billToName || undefined,
    currency_code: data.currencyCode?.trim() || demo?.currency || 'AED',
    invoice_date: data.invoiceDate || demo?.invoiceDate || undefined,
    due_date: data.dueDate || demo?.dueDate || undefined,
    subtotal,
    tax_total: taxTotal,
    total_amount: total,
    remarks:
      data.remarks ||
      demo?.remarks ||
      (formatNumber > 1 ? `Format-${formatNumber}` : undefined),
    lines,
  };

  const addressLines = companyAddress
    ? companyAddress.split(/\n|,/).map((s) => s.trim()).filter(Boolean).slice(0, 3)
    : [];

  const model: InvoicePdfModel = commercialNoteToPdfModel(note, 'debit', {
    company: {
      name: companyName || undefined,
      addressLines: addressLines.length ? addressLines : undefined,
      phone: companyPhone || undefined,
      email: companyEmail || undefined,
      website: companyWeb || undefined,
      logoUrl,
      tagline: 'FREIGHT - LOGISTICS - GENERAL TRADING',
    },
    displayNumber: noteNumber,
  });

  // Prefer catalogue / live bill-to over empty party (commercialNote maps party_name).
  if (billToName) {
    model.billTo = {
      client: billToName,
      phone: data.billToPhone || undefined,
      email: data.billToEmail || undefined,
      addressLines: billToAddress
        ? billToAddress.split(/\n/).map((s) => s.trim()).filter(Boolean).slice(0, 4)
        : undefined,
    };
    model.shipTo = { ...model.billTo };
  }

  // Catalogue format index stays visible without inventing a second layout family.
  if (formatNumber >= 2) {
    model.copyLabel = `FORMAT-${formatNumber}`;
  }

  return generateInvoicePdf(model);
}
