/**
 * Quotation Report Format-1 … Format-15 — dedicated pdf-lib faces.
 * Each format uses a distinct title, charge columns, section order, and chrome
 * so Formats 1–10 no longer look identical. Growing cells only — nothing
 * truncates, overlaps, or collapses. Live quotation/job data when entityBound.
 */
import { PDFDocument, StandardFonts, type RGB } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getQuotationFormatUiLayout } from '../data/quotationFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  CYAN,
  FILL_GREY,
  INK,
  MUTED,
  NAVY,
  ORANGE,
  PANEL_BLUE,
  PANEL_GREY,
  PdfFlow,
  RULE,
  WHITE,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawFieldGrid,
  drawLetterhead,
  drawParagraph,
  drawPartyRow,
  drawTable,
  drawTitleBand,
  formatPrintedDate,
  measure,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData, InvoiceFormatPdfLine } from './invoiceFormatToInvoicePdfModel';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const META = 7.5;
const BODY = 8.5;
const HDR = 7.5;
const LINE_H = 10;
const LABEL = 8;

export type QuotationChargeKind = 'sea6' | 'air6' | 'margin6' | 'compact3' | 'particulars3';
export type QuotationSection =
  | 'letter'
  | 'quoteBar'
  | 'parties'
  | 'offerOnly'
  | 'meta'
  | 'charges'
  | 'container'
  | 'aging'
  | 'totals'
  | 'bank'
  | 'terms'
  | 'sig';

export type QuotationFaceProfile = {
  title: string;
  badge: string;
  chargeKind: QuotationChargeKind;
  headerFill: RGB;
  titleFill: RGB;
  metaCols: 2 | 3;
  airPorts: boolean;
  showNotify: boolean;
  showRevision: boolean;
  showPreparedMeta: boolean;
  signatures: 'none' | 'dual' | 'triple';
  order: QuotationSection[];
};

const PROFILES: Record<number, QuotationFaceProfile> = {
  1: {
    title: 'QUOTATION - FORMAT 1',
    badge: 'Classic FCL',
    chargeKind: 'sea6',
    headerFill: NAVY,
    titleFill: NAVY,
    metaCols: 2,
    airPorts: false,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'dual',
    order: ['quoteBar', 'parties', 'meta', 'charges', 'totals', 'terms', 'sig'],
  },
  2: {
    title: 'QUOTATION - FORMAT 2',
    badge: 'Letter offer',
    chargeKind: 'sea6',
    headerFill: ACCENT_BLUE,
    titleFill: ACCENT_BLUE,
    metaCols: 3,
    airPorts: false,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'none',
    order: ['quoteBar', 'letter', 'parties', 'meta', 'charges', 'totals', 'terms'],
  },
  3: {
    title: 'AIR QUOTATION - FORMAT 3',
    badge: 'Air / Chg Wt',
    chargeKind: 'air6',
    headerFill: CYAN,
    titleFill: NAVY,
    metaCols: 2,
    airPorts: true,
    showNotify: true,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'dual',
    order: ['quoteBar', 'parties', 'meta', 'charges', 'totals', 'terms', 'sig'],
  },
  4: {
    title: 'QUOTATION - FORMAT 4',
    badge: 'Charges first',
    chargeKind: 'sea6',
    headerFill: ORANGE,
    titleFill: ORANGE,
    metaCols: 2,
    airPorts: false,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'dual',
    order: ['quoteBar', 'parties', 'charges', 'meta', 'totals', 'terms', 'sig'],
  },
  5: {
    title: 'QUOTATION - FORMAT 5',
    badge: 'Compact 3-col',
    chargeKind: 'compact3',
    headerFill: CYAN,
    titleFill: NAVY,
    metaCols: 2,
    airPorts: false,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'dual',
    order: ['quoteBar', 'offerOnly', 'meta', 'charges', 'totals', 'sig'],
  },
  6: {
    title: 'QUOTATION - FORMAT 6',
    badge: 'Summary strip',
    chargeKind: 'sea6',
    headerFill: NAVY,
    titleFill: NAVY,
    metaCols: 3,
    airPorts: false,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'none',
    order: ['quoteBar', 'letter', 'meta', 'parties', 'charges', 'aging', 'totals', 'terms'],
  },
  7: {
    title: 'QUOTATION - FORMAT 7',
    badge: 'Notify + container',
    chargeKind: 'sea6',
    headerFill: ACCENT_BLUE,
    titleFill: ACCENT_BLUE,
    metaCols: 2,
    airPorts: false,
    showNotify: true,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'dual',
    order: ['quoteBar', 'parties', 'meta', 'charges', 'container', 'totals', 'terms', 'sig'],
  },
  8: {
    title: 'QUOTATION (BUY / SELL) - FORMAT 8',
    badge: 'Buy / Sell / Profit',
    chargeKind: 'margin6',
    headerFill: ORANGE,
    titleFill: ORANGE,
    metaCols: 2,
    airPorts: false,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'dual',
    order: ['quoteBar', 'parties', 'meta', 'charges', 'totals', 'terms', 'sig'],
  },
  9: {
    title: 'AIR PRE-ALERT QUOTATION - FORMAT 9',
    badge: 'Air pre-alert',
    chargeKind: 'air6',
    headerFill: ORANGE,
    titleFill: NAVY,
    metaCols: 2,
    airPorts: true,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'dual',
    order: ['quoteBar', 'letter', 'charges', 'meta', 'parties', 'totals', 'sig'],
  },
  10: {
    title: 'QUOTATION - FORMAT 10',
    badge: 'Bank settlement',
    chargeKind: 'sea6',
    headerFill: CYAN,
    titleFill: NAVY,
    metaCols: 2,
    airPorts: false,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'dual',
    order: ['quoteBar', 'parties', 'meta', 'charges', 'totals', 'bank', 'terms', 'sig'],
  },
  11: {
    title: 'QUOTATION - FORMAT 11',
    badge: 'Container planning',
    chargeKind: 'sea6',
    headerFill: NAVY,
    titleFill: NAVY,
    metaCols: 3,
    airPorts: false,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'none',
    order: ['quoteBar', 'meta', 'container', 'charges', 'parties', 'totals', 'terms'],
  },
  12: {
    title: 'QUOTATION - FORMAT 12',
    badge: 'Particulars list',
    chargeKind: 'particulars3',
    headerFill: ACCENT_BLUE,
    titleFill: ACCENT_BLUE,
    metaCols: 2,
    airPorts: false,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'dual',
    order: ['quoteBar', 'parties', 'charges', 'meta', 'totals', 'terms', 'sig'],
  },
  13: {
    title: 'QUOTATION - FORMAT 13',
    badge: 'Revision offer',
    chargeKind: 'sea6',
    headerFill: PANEL_GREY,
    titleFill: NAVY,
    metaCols: 2,
    airPorts: false,
    showNotify: false,
    showRevision: true,
    showPreparedMeta: false,
    signatures: 'dual',
    order: ['quoteBar', 'letter', 'meta', 'charges', 'parties', 'totals', 'terms', 'sig'],
  },
  14: {
    title: 'QUOTATION WITH TAX - FORMAT 14',
    badge: 'Air + VAT',
    chargeKind: 'air6',
    headerFill: CYAN,
    titleFill: NAVY,
    metaCols: 2,
    airPorts: true,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: false,
    signatures: 'dual',
    order: ['quoteBar', 'parties', 'meta', 'charges', 'totals', 'terms', 'sig'],
  },
  15: {
    title: 'QUOTATION - FORMAT 15',
    badge: 'Executive approval',
    chargeKind: 'sea6',
    headerFill: CYAN,
    titleFill: NAVY,
    metaCols: 3,
    airPorts: false,
    showNotify: false,
    showRevision: false,
    showPreparedMeta: true,
    signatures: 'triple',
    order: ['quoteBar', 'letter', 'parties', 'meta', 'charges', 'totals', 'terms', 'sig'],
  },
};

export function resolveQuotationReportFormat1to15Number(code: string): number | null {
  const m = code
    .trim()
    .toUpperCase()
    .match(/^QUOTATION_REPORT_FORMAT_(\d+)$/);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= 15 ? n : null;
}

export function isQuotationReportFormat1to15Code(code: string): boolean {
  return resolveQuotationReportFormat1to15Number(code) != null;
}

/** @deprecated use isQuotationReportFormat1to15Code */
export function isQuotationReportFormat1to10Code(code: string): boolean {
  const n = resolveQuotationReportFormat1to15Number(code);
  return n != null && n <= 10;
}

export function resolveQuotationReportFormat1to15Profile(
  code: string,
): QuotationFaceProfile | null {
  const n = resolveQuotationReportFormat1to15Number(code);
  return n == null ? null : PROFILES[n] ?? null;
}

/** @deprecated */
export function resolveQuotationReportFormat1to10Number(code: string): number | null {
  const n = resolveQuotationReportFormat1to15Number(code);
  return n != null && n <= 10 ? n : null;
}

/** @deprecated */
export type QuotationFormat1to10Variant = 'sea' | 'air' | 'margin';

/** @deprecated */
export function resolveQuotationReportFormat1to10Variant(
  code: string,
): QuotationFormat1to10Variant | null {
  const n = resolveQuotationReportFormat1to10Number(code);
  if (n == null) return null;
  if (n === 3 || n === 9) return 'air';
  if (n === 8) return 'margin';
  return 'sea';
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
  profile: QuotationFaceProfile,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const partyLeft = demo.partyLeft?.lines?.map((l) => scrubFresa(l)).filter(Boolean) as
    | string[]
    | undefined;
  const partyMid = demo.partyMid?.lines?.map((l) => scrubFresa(l)).filter(Boolean) as
    | string[]
    | undefined;
  const notify = demo.partyNotify?.lines?.map((l) => scrubFresa(l)).filter(Boolean) as
    | string[]
    | undefined;
  const field = (k: string) =>
    scrubFresa(demo.fieldGrid?.find((f) => f.k.toLowerCase() === k.toLowerCase())?.v) || undefined;

  let demoLines: InvoiceFormatPdfLine[] | undefined;
  if (demo.tableRows?.length) {
    if (profile.chargeKind === 'compact3') {
      demoLines = demo.tableRows.map((row) => ({
        description: `${scrubFresa(row[0]) || ''} ${scrubFresa(row[1]) || ''}`.trim() || 'Charge',
        amount: scrubFresa(row[2]) || undefined,
        currency: demo.currency || undefined,
      }));
    } else if (profile.chargeKind === 'particulars3') {
      demoLines = demo.tableRows
        .filter((row) => row[0] || (row[1] && !/grand total/i.test(row[1] || '')))
        .map((row) => ({
          description: scrubFresa(row[1]) || 'Charge',
          amount: scrubFresa(row[2]) || undefined,
          currency: demo.currency || undefined,
        }));
    } else {
      demoLines = demo.tableRows.map((row) => ({
        description: scrubFresa(row[1]) || 'Charge',
        qty: scrubFresa(row[2]) || undefined,
        rate: scrubFresa(row[3]) || undefined,
        currency: scrubFresa(row[4]) || demo.currency || undefined,
        amount: scrubFresa(row[5]) || undefined,
      }));
    }
  }

  return {
    ...data,
    quotationNumber:
      data.quotationNumber ||
      scrubFresa((demo as { quotationNo?: string }).quotationNo) ||
      scrubFresa(demo.invoiceNo) ||
      undefined,
    invoiceNumber: data.invoiceNumber || scrubFresa(demo.invoiceNo) || undefined,
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || undefined,
    validUntil: data.validUntil || scrubFresa(demo.dueDate) || undefined,
    dueDate: data.dueDate || scrubFresa(demo.dueDate) || undefined,
    billToName: data.billToName || scrubFresa(demo.billToName) || undefined,
    billToAddress: data.billToAddress || scrubFresa(demo.billToAddress) || undefined,
    currencyCode: data.currencyCode || scrubFresa(demo.currency) || undefined,
    shipperLines: data.shipperLines?.length ? data.shipperLines : partyLeft,
    consigneeLines: data.consigneeLines?.length ? data.consigneeLines : partyMid,
    notifyLines: data.notifyLines?.length ? data.notifyLines : notify,
    pol: data.pol || field('POL') || field('Origin Airport'),
    pod: data.pod || field('POD') || field('Dest. Airport'),
    incoterm: data.incoterm || field('Incoterm'),
    containerNo: data.containerNo || field('Container') || scrubFresa(demo.containerRow?.[0]),
    containerType: data.containerType || scrubFresa(demo.containerRow?.[1]),
    grossWeight:
      data.grossWeight || field('Chargeable Wt') || scrubFresa(demo.containerRow?.[2]),
    commodity: data.commodity || field('Service') || field('Layout') || field('Mode') || field('Commodity'),
    loadType: data.loadType || field('Mode'),
    referenceNo: data.referenceNo || field('Revision'),
    subtotal: data.subtotal || scrubFresa(demo.subtotal) || undefined,
    tax: data.tax || scrubFresa(demo.tax) || undefined,
    total: data.total || scrubFresa(demo.total) || undefined,
    remarks: data.remarks || scrubFresa(demo.remarks) || undefined,
    lines: data.lines?.length ? data.lines : demoLines,
  };
}

function chargeHeaders(kind: QuotationChargeKind): string[] {
  if (kind === 'air6') return ['#', 'Charge', 'Chg Wt', 'Rate', 'Currency', 'Amount'];
  if (kind === 'margin6') return ['#', 'Charge', 'Buy', 'Sell', 'Curr', 'Profit'];
  if (kind === 'compact3') return ['Charge Code', 'Description', 'Amount'];
  if (kind === 'particulars3') return ['Sl', 'Particulars', 'Amount'];
  return ['#', 'Charge', 'Qty', 'Rate', 'Currency', 'Amount'];
}

function chargeShares(kind: QuotationChargeKind): number[] {
  if (kind === 'compact3' || kind === 'particulars3') return [0.18, 0.57, 0.25];
  if (kind === 'margin6') return [0.06, 0.34, 0.15, 0.15, 0.1, 0.2];
  return [0.06, 0.38, 0.12, 0.14, 0.12, 0.18];
}

function chargeAlign(kind: QuotationChargeKind): Align[] {
  if (kind === 'compact3' || kind === 'particulars3') return ['l', 'l', 'r'];
  if (kind === 'margin6') return ['c', 'l', 'r', 'r', 'c', 'r'];
  return ['c', 'l', 'r', 'r', 'c', 'r'];
}

function chargeRows(
  lines: InvoiceFormatPdfLine[],
  kind: QuotationChargeKind,
  currency: string,
): TableRow[] {
  if (!lines.length) {
    const empty = kind === 'compact3' || kind === 'particulars3' ? ['', '', ''] : ['', '', '', '', '', ''];
    return [{ cells: empty }];
  }
  return lines.map((line, i) => {
    const curr = safePdfText(line.currency || currency || '', '').trim();
    const desc = safePdfText(line.description || '', '').trim();
    const qty = safePdfText(line.qty || '', '').trim();
    const rate = safePdfText(line.rate || '', '').trim();
    const amount = safePdfText(line.amount || '', '').trim();
    if (kind === 'air6') return { cells: [String(i + 1), desc, qty, rate, curr, amount] };
    if (kind === 'margin6') {
      return { cells: [String(i + 1), desc, '', rate || amount, curr, ''] };
    }
    if (kind === 'compact3') {
      const code = qty || `C${i + 1}`;
      return { cells: [code, desc, amount] };
    }
    if (kind === 'particulars3') {
      return { cells: [String(i + 1), desc, amount] };
    }
    return { cells: [String(i + 1), desc, qty, rate, curr, amount] };
  });
}

function defaultLetter(formatNumber: number, entityBound: boolean): string {
  if (entityBound) {
    const letters: Record<number, string> = {
      2: 'Thank you for your enquiry. Please find our competitive quotation below.',
      6: 'Quotation valid for 30 days from date of issue.',
      9: 'Please find our air freight quotation confirmation below.',
      13: 'This quotation supersedes all previous offers for the same shipment.',
      15: 'We look forward to your confirmation to proceed with booking.',
    };
    return letters[formatNumber] || '';
  }
  return '';
}

/**
 * Quotation Report Format-1…15 — portrait A4 with per-format faces.
 */
export async function generateQuotationReportFormat1to15FamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const formatNumber = resolveQuotationReportFormat1to15Number(code);
  const profile = resolveQuotationReportFormat1to15Profile(code);
  if (formatNumber == null || !profile) return null;

  const layout = getQuotationFormatUiLayout(code);
  const src = withDemo(data, layout?.demo, profile);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const quoteNo = t(src.quotationNumber || src.invoiceNumber);
  const currency = t(src.currencyCode);
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee =
    cleanLines(src.consigneeLines).join('\n') ||
    [t(src.billToName), t(src.billToAddress)].filter(Boolean).join('\n');
  const notify =
    cleanLines(src.notifyLines).join('\n') ||
    [t(src.billToName), t(src.billToAddress)].filter(Boolean).join('\n');
  const offerTo = [t(src.billToName), t(src.billToAddress), t(src.billToPhone), t(src.billToEmail)]
    .filter(Boolean)
    .join('\n');

  const polLabel = profile.airPorts ? 'Origin Airport' : 'POL';
  const podLabel = profile.airPorts ? 'Dest. Airport' : 'POD';
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);
  const container =
    t(src.containerNo) && t(src.containerType)
      ? `${t(src.containerNo)} / ${t(src.containerType)}`
      : t(src.containerNo) || t(src.containerType) || t(src.loadType);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 40,
    allowProductFallback: true,
  });

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, `Quotation Format-${formatNumber}`, {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) =>
    drawLetterhead(page, logo, org, fonts, {
      pageW: PAGE_W,
      margin: MARGIN,
      top: PAGE_H - INSET - 8,
      logoMaxW: 95,
      logoMaxH: 40,
    }),
  );

  drawTitleBand(flow, {
    x: MARGIN,
    width: CONTENT_W,
    text: profile.title,
    fill: profile.titleFill,
    ink: profile.titleFill === CYAN ? INK : WHITE,
    size: 11,
    bold,
    gapAfter: 2,
  });

  // Format badge under title
  {
    flow.ensure(14);
    const page = flow.page;
    const label = `Format-${formatNumber}  |  ${profile.badge}`;
    const tw = measure(bold, label, 7);
    page.drawRectangle({
      x: MARGIN,
      y: flow.y - 12,
      width: Math.min(CONTENT_W, tw + 12),
      height: 12,
      color: PANEL_BLUE,
      borderColor: RULE,
      borderWidth: 0.4,
    });
    page.drawText(label, {
      x: MARGIN + 5,
      y: flow.y - 9,
      size: 7,
      font: bold,
      color: NAVY,
    });
    flow.consume(16);
  }

  const labelW = (labels: string[]) =>
    Math.max(...labels.map((l) => measure(bold, `${l} :`, META))) + 2;
  const partyRow = (parties: Array<[string, string]>) =>
    drawPartyRow(
      flow,
      {
        x: MARGIN,
        width: CONTENT_W,
        size: META,
        lineH: LINE_H,
        padY: 3,
        fill: PANEL_BLUE,
        labelW: labelW(parties.map(([k]) => k)),
        parties,
      },
      fonts,
    );

  const drawQuoteBar = () => {
    flow.ensure(28);
    const page = flow.page;
    const top = flow.y;
    const leftW = CONTENT_W * 0.62;
    const rightW = CONTENT_W - leftW;
    const boxH = 26;
    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: leftW,
      height: boxH,
      color: PANEL_BLUE,
      borderColor: RULE,
      borderWidth: 0.5,
    });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - boxH,
      width: rightW,
      height: boxH,
      color: FILL_GREY,
      borderColor: ACCENT_BLUE,
      borderWidth: 1,
    });
    page.drawText(`Quote no.  ${quoteNo || '-'}`, {
      x: MARGIN + 4,
      y: top - 11,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText(`Date  ${t(src.invoiceDate) || '-'}`, {
      x: MARGIN + 4,
      y: top - 21,
      size: META,
      font,
      color: MUTED,
    });
    page.drawText('VALID UNTIL', {
      x: MARGIN + leftW + 4,
      y: top - 10,
      size: 7,
      font: bold,
      color: ACCENT_BLUE,
    });
    page.drawText(t(src.validUntil || src.dueDate) || '-', {
      x: MARGIN + leftW + 4,
      y: top - 21,
      size: BODY,
      font: bold,
      color: INK,
    });
    flow.consume(boxH + 4);
  };

  const drawLetter = () => {
    const text = data.entityBound
      ? defaultLetter(formatNumber, true)
      : scrubFresa(layout?.demo?.letterBody) ||
        defaultLetter(formatNumber, false) ||
        t(src.remarks);
    if (!text) return;
    drawParagraph(flow, text, {
      font,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 10,
      color: INK,
      gap: 6,
    });
  };

  const drawParties = () => {
    if (profile.showNotify) {
      partyRow([
        ['Shipper', shipper],
        ['Consignee', consignee],
      ]);
      partyRow([
        ['Notify', notify],
        ['Offer to', offerTo || consignee],
      ]);
    } else {
      partyRow([
        ['Shipper', shipper],
        ['Consignee', consignee],
      ]);
      partyRow([['Offer to', offerTo || consignee]]);
    }
  };

  const drawOfferOnly = () => {
    partyRow([['Offer to', offerTo || consignee]]);
  };

  const drawMeta = () => {
    const metaPairs: Array<[string, string]> = [
      [polLabel, pol],
      [podLabel, pod],
      ['Incoterm', t(src.incoterm)],
      ['Currency', currency],
    ];
    if (profile.airPorts) {
      metaPairs.push(['Chargeable Wt', t(src.grossWeight || src.pieces)]);
      metaPairs.push(['Service', t(src.commodity) || 'Air Freight']);
    } else {
      metaPairs.push(['Carrier', t(src.vesselFlight || src.carrier)]);
      metaPairs.push(['Job Ref.', t(src.jobNumber)]);
      metaPairs.push(['Container', container]);
      metaPairs.push(['Commodity', t(src.commodity)]);
    }
    if (profile.showRevision) {
      metaPairs.push(['Revision', t(src.referenceNo) || (data.entityBound ? '' : 'Rev-B')]);
    }
    if (profile.showPreparedMeta) {
      metaPairs.push(['Prepared By', printedBy || (data.entityBound ? '' : 'Commercial Team')]);
      metaPairs.push(['Approved By', data.entityBound ? '' : 'Branch Manager']);
    }
    if (formatNumber === 6) {
      metaPairs.push(['Salesperson', data.entityBound ? printedBy : 'A. Kumar']);
      metaPairs.push(['Branch', t(src.loadType) || '']);
    }
    if (formatNumber === 8) {
      metaPairs.push(['Mode', t(src.loadType) || 'FCL Export']);
    }
    if (formatNumber === 11) {
      metaPairs.unshift(['Mode', t(src.loadType) || t(src.commodity) || 'Sea FCL']);
    }
    drawFieldGrid(
      flow,
      {
        x: MARGIN,
        width: CONTENT_W,
        cols: profile.metaCols,
        size: META,
        lineH: LINE_H,
        padY: 2.2,
        fill: FILL_GREY,
        labelRight: false,
      },
      metaPairs,
      fonts,
    );
    flow.consume(4);
  };

  const drawCharges = () => {
    const headers = chargeHeaders(profile.chargeKind);
    const shares = chargeShares(profile.chargeKind);
    const widths = shares.map((s) => CONTENT_W * s);
    const lines = src.lines?.length ? src.lines : [];
    const headerInk = profile.headerFill === CYAN || profile.headerFill === PANEL_GREY ? INK : WHITE;
    drawTable(
      flow,
      {
        x: MARGIN,
        widths,
        headerFill: profile.headerFill,
        headerInk,
        border: RULE,
        size: BODY,
        hdrSize: HDR,
        lineH: LINE_H,
        hdrLineH: 7.2,
        padX: 2,
        padY: 2.5,
        align: chargeAlign(profile.chargeKind),
      },
      headers,
      chargeRows(lines, profile.chargeKind, currency),
      fonts,
    );
    flow.consume(4);
  };

  const drawContainer = () => {
    const headers = ['Container', 'Type', 'Payload / Wt'];
    const widths = [CONTENT_W * 0.34, CONTENT_W * 0.33, CONTENT_W * 0.33];
    drawTable(
      flow,
      {
        x: MARGIN,
        widths,
        headerFill: PANEL_GREY,
        headerInk: INK,
        border: RULE,
        size: BODY,
        hdrSize: HDR,
        lineH: LINE_H,
        hdrLineH: 7.2,
        padX: 2,
        padY: 2.5,
        align: ['l', 'l', 'l'],
      },
      headers,
      [
        {
          cells: [
            t(src.containerNo) || (data.entityBound ? '' : 'TBA'),
            t(src.containerType) || '',
            t(src.grossWeight) || '',
          ],
        },
      ],
      fonts,
    );
    flow.consume(4);
  };

  const drawAging = () => {
    const headers = ['Freight', 'Local', 'Docs', 'Total'];
    const widths = headers.map(() => CONTENT_W / 4);
    const freight = t(src.lines?.[0]?.amount);
    const local = t(src.lines?.[1]?.amount);
    const docs = t(src.lines?.[2]?.amount);
    drawTable(
      flow,
      {
        x: MARGIN,
        widths,
        headerFill: PANEL_BLUE,
        headerInk: INK,
        border: RULE,
        size: BODY,
        hdrSize: HDR,
        lineH: LINE_H,
        hdrLineH: 7.2,
        padX: 2,
        padY: 2.5,
        align: ['r', 'r', 'r', 'r'],
      },
      headers,
      [{ cells: [freight, local, docs, t(src.total)], bold: true }],
      fonts,
    );
    flow.consume(4);
  };

  const drawTotals = () => {
    const rows: Array<[string, string]> = [
      ['Subtotal', t(src.subtotal)],
      [formatNumber === 14 ? 'Tax / VAT' : 'Tax', t(src.tax)],
      [`Total${currency ? ` (${currency})` : ''}`, t(src.total)],
    ];
    const boxW = 200;
    const boxX = MARGIN + CONTENT_W - boxW;
    const lineH = 12;
    const boxH = rows.length * lineH + 6;
    flow.ensure(boxH + 4);
    const page = flow.page;
    const top = flow.y;
    page.drawRectangle({
      x: boxX,
      y: top - boxH,
      width: boxW,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
      color: FILL_GREY,
    });
    rows.forEach(([lab, val], i) => {
      const y = top - 4 - (i + 1) * lineH + 2;
      const last = i === rows.length - 1;
      page.drawText(lab, {
        x: boxX + 4,
        y,
        size: last ? BODY : META,
        font: last ? bold : font,
        color: INK,
      });
      const display = val || '-';
      const tw = measure(last ? bold : font, display, last ? BODY : META);
      page.drawText(display, {
        x: boxX + boxW - 4 - tw,
        y,
        size: last ? BODY : META,
        font: last ? bold : font,
        color: INK,
      });
    });
    flow.consume(boxH + 6);
  };

  const drawBank = () => {
    const lines = [
      'Bank settlement (for accepted quotes)',
      t(src.billToName) ? `A/c Name: ${org.company}` : `A/c Name: ${org.company}`,
      'Please remit per our commercial advice. Bank details available on request.',
    ];
    flow.ensure(40);
    const page = flow.page;
    const top = flow.y;
    const h = 36;
    page.drawRectangle({
      x: MARGIN,
      y: top - h,
      width: CONTENT_W,
      height: h,
      color: FILL_GREY,
      borderColor: RULE,
      borderWidth: 0.5,
    });
    lines.forEach((line, i) => {
      const wrapped = wrapLines(i === 0 ? bold : font, line, META, CONTENT_W - 10);
      wrapped.forEach((w, wi) => {
        page.drawText(w, {
          x: MARGIN + 4,
          y: top - 10 - (i + wi) * 9,
          size: META,
          font: i === 0 ? bold : font,
          color: INK,
        });
      });
    });
    flow.consume(h + 4);
  };

  const drawTerms = () => {
    const terms =
      (profile.order.includes('letter') ? '' : t(src.remarks)) ||
      (data.entityBound
        ? 'This quotation is not a tax invoice. Rates are subject to carrier space and validity.'
        : layout?.demo?.termsLines?.map((l) => scrubFresa(l)).filter(Boolean).join(' ') ||
          'This quotation is not a tax invoice. Rates are subject to carrier space and validity.');
    if (!terms) return;
    drawParagraph(flow, terms, {
      font,
      size: META,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 9,
      color: MUTED,
      gap: 6,
    });
  };

  const drawSig = () => {
    if (profile.signatures === 'none') return;
    if (profile.signatures === 'triple') {
      flow.ensure(56);
      const page = flow.page;
      const top = flow.y;
      const colW = CONTENT_W / 3;
      const boxH = 50;
      const labels = ['Prepared By', 'Checked By', 'Approved By'];
      labels.forEach((lab, i) => {
        page.drawRectangle({
          x: MARGIN + i * colW,
          y: top - boxH,
          width: colW,
          height: boxH,
          borderColor: RULE,
          borderWidth: 0.55,
        });
        page.drawText(lab, {
          x: MARGIN + i * colW + 4,
          y: top - LABEL - 2,
          size: LABEL,
          font: bold,
          color: NAVY,
        });
        page.drawText('Name / Sign / Date', {
          x: MARGIN + i * colW + 4,
          y: top - boxH + 6,
          size: META,
          font,
          color: MUTED,
        });
      });
      flow.consume(boxH + 2);
      return;
    }
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const half = CONTENT_W / 2;
    const boxH = 50;
    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: half,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    page.drawRectangle({
      x: MARGIN + half,
      y: top - boxH,
      width: half,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    page.drawText('Sales consultant', {
      x: MARGIN + 4,
      y: top - LABEL - 2,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    page.drawText('Customer acceptance', {
      x: MARGIN + half + 4,
      y: top - LABEL - 2,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    page.drawText('Name / Sign / Date', {
      x: MARGIN + 4,
      y: top - boxH + 6,
      size: META,
      font,
      color: MUTED,
    });
    page.drawText('Name / Sign / Date', {
      x: MARGIN + half + 4,
      y: top - boxH + 6,
      size: META,
      font,
      color: MUTED,
    });
    flow.consume(boxH + 2);
  };

  for (const section of profile.order) {
    switch (section) {
      case 'letter':
        drawLetter();
        break;
      case 'quoteBar':
        drawQuoteBar();
        break;
      case 'parties':
        drawParties();
        break;
      case 'offerOnly':
        drawOfferOnly();
        break;
      case 'meta':
        drawMeta();
        break;
      case 'charges':
        drawCharges();
        break;
      case 'container':
        drawContainer();
        break;
      case 'aging':
        drawAging();
        break;
      case 'totals':
        drawTotals();
        break;
      case 'bank':
        drawBank();
        break;
      case 'terms':
        drawTerms();
        break;
      case 'sig':
        drawSig();
        break;
      default:
        break;
    }
  }

  const total = flow.pages.length;
  flow.pages.forEach((page, i) => {
    drawBarFooter(
      page,
      fonts,
      { x: MARGIN, width: CONTENT_W, y: FOOTER_Y, h: FOOTER_H },
      {
        left: `User : ${printedBy}`,
        mid: `Printed Date : ${printedDate}`,
        right: `Powered by KingFisher Wings   Page ${i + 1} of ${total}`,
      },
    );
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

/** @deprecated use generateQuotationReportFormat1to15FamilyPdf */
export async function generateQuotationReportFormat1to10FamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isQuotationReportFormat1to10Code(code)) return null;
  return generateQuotationReportFormat1to15FamilyPdf(code, data, options);
}
