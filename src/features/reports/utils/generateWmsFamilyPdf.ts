/**
 * WMS – ASN catalogue family (Advance Shipping Note, Stock, GRN, GDO).
 * Each code gets a distinct title/badge/section order/header colour from its
 * UI layout. Growing PdfFlow cells — nothing truncates, overlaps, or collapses.
 */
import { PDFDocument, StandardFonts, type RGB } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { isWmsFormatCode } from '../constants/wmsFormatCatalog';
import { getWmsFormatUiLayout, listWmsFormatUiLayouts } from '../data/wmsFormatUiLayouts';
import type { InvoiceFormatUiBlock, InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import { resolveWmsAsnCanonicalCode } from './wmsAsnDuplicateCatalog';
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
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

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
const HDR = 7.2;
const LINE_H = 10;
const LABEL = 8;

export type WmsFamilyKind = 'asn' | 'stock' | 'grn' | 'gdo';

export type WmsFaceProfile = {
  code: string;
  kind: WmsFamilyKind;
  title: string;
  badge: string;
  band: boolean;
  titleFill: RGB;
  headerFill: RGB;
  metaCols: 2 | 3;
  headers: string[];
  showParties: boolean;
  showSummaryHero: boolean;
  showContainer: boolean;
  showAging: boolean;
  showOutstanding: boolean;
  showLetter: boolean;
  showTerms: boolean;
  showJobDesc: boolean;
  showStamp: boolean;
  order: string[];
};

const HEADER_CYCLE: RGB[] = [NAVY, ACCENT_BLUE, CYAN, ORANGE, PANEL_GREY, FILL_GREY];

function kindOf(code: string): WmsFamilyKind {
  const c = code.toUpperCase();
  if (c.startsWith('WMS_STOCK')) return 'stock';
  if (c.startsWith('WMS_GRN')) return 'grn';
  if (c.startsWith('WMS_GDO')) return 'gdo';
  return 'asn';
}

function blockOf<T extends InvoiceFormatUiBlock['type']>(
  blocks: InvoiceFormatUiBlock[],
  type: T,
): Extract<InvoiceFormatUiBlock, { type: T }> | undefined {
  return blocks.find((b) => b.type === type) as Extract<InvoiceFormatUiBlock, { type: T }> | undefined;
}

function headerFillFor(
  layout: InvoiceFormatUiLayout,
  index: number,
): RGB {
  const charge = blockOf(layout.blocks, 'chargeTable');
  const color = charge && 'headerColor' in charge ? charge.headerColor : undefined;
  if (color === 'primary') return NAVY;
  if (color === 'accent') return ACCENT_BLUE;
  if (color === 'cyan') return CYAN;
  if (color === 'orange') return ORANGE;
  if (color === 'fill') return PANEL_GREY;
  return HEADER_CYCLE[index % HEADER_CYCLE.length]!;
}

function titleFillFor(layout: InvoiceFormatUiLayout, index: number): RGB {
  const title = blockOf(layout.blocks, 'docTitle');
  if (title?.band) {
    if (title.bandStyle === 'soft') return CYAN;
    if (title.bandStyle === 'fill') return PANEL_GREY;
    return NAVY;
  }
  return HEADER_CYCLE[(index + 2) % HEADER_CYCLE.length]!;
}

function defaultTitle(kind: WmsFamilyKind, formatNumber: number, code: string): string {
  if (kind === 'stock') return `WMS STOCK - FORMAT ${formatNumber || ''}`.trim();
  if (kind === 'grn') return `WMS GRN - FORMAT ${formatNumber || ''}`.trim();
  if (kind === 'gdo') return `WMS GDO - FORMAT ${formatNumber || ''}`.trim();
  if (/LOCATION_SUMMARY/i.test(code)) return 'ADVANCE SHIPPING NOTE - LOCATION SUMMARY';
  if (/LOCATION_WISE_2/i.test(code)) return 'ADVANCE SHIPPING NOTE - LOCATION WISE 2';
  if (/LOCATION_WISE/i.test(code)) return 'ADVANCE SHIPPING NOTE - LOCATION WISE';
  if (/SUMMARY/i.test(code)) return 'ADVANCE SHIPPING NOTE - SUMMARY';
  if (/FORMAT_1$/i.test(code)) return 'ADVANCE SHIPPING NOTE - FORMAT 1';
  if (/REPORT_FORMAT_(\d+)/i.test(code)) {
    const n = code.match(/REPORT_FORMAT_(\d+)/i)?.[1];
    return `ADVANCE SHIPPING NOTE - FORMAT ${n}`;
  }
  return 'ADVANCE SHIPPING NOTE';
}

function uniqueBadge(kind: WmsFamilyKind, code: string, formatNumber: number): string {
  const short = code
    .replace(/^ADVANCE_SHIPPING_NOTE_?/i, 'ASN ')
    .replace(/^WMS_/i, '')
    .replace(/_/g, ' ')
    .trim();
  return `${kind.toUpperCase()} · ${short || `Format ${formatNumber}`}`;
}

export function resolveWmsFaceProfile(code: string): WmsFaceProfile | null {
  const key = resolveWmsAsnCanonicalCode(code);
  if (!isWmsFormatCode(key) && !getWmsFormatUiLayout(key)) return null;
  const layout = getWmsFormatUiLayout(key);
  const layouts = listWmsFormatUiLayouts();
  const index = Math.max(0, layouts.findIndex((l) => l.code.toUpperCase() === key));
  const kind = kindOf(key);
  const formatNumber = layout?.formatNumber || index + 1;
  const titleBlock = layout ? blockOf(layout.blocks, 'docTitle') : undefined;
  const fieldGrid = layout ? blockOf(layout.blocks, 'fieldGrid') : undefined;
  const blocks = layout?.blocks || [];
  const types = blocks.map((b) => b.type);

  // The official page prints its own sample number in the title; the live number stands in the ASN No. row.
  const titleRaw = scrubFresa(titleBlock?.text)?.replace(/\s*(ASN No\.?\s*[-:]?\s*)?ASN\/0{2,}\d+/i, '').trim() || defaultTitle(kind, formatNumber, key);
  // Ensure report formats stay distinct even when pin title text repeats / collapses.
  let title =
    /REPORT_FORMAT_(\d+)/i.test(key) && !/FORMAT\s+\d+/i.test(titleRaw)
      ? `${titleRaw} - FORMAT ${key.match(/REPORT_FORMAT_(\d+)/i)?.[1]}`
      : titleRaw;
  // Layout shells sometimes cut "LOCATION WISE" / "LOCATION SUMMARY" — restore from code.
  if (/LOCATION_WISE_2/i.test(key) && !/LOCATION\s*WISE\s*2/i.test(title)) {
    title = defaultTitle(kind, formatNumber, key);
  } else if (/LOCATION_WISE/i.test(key) && !/LOCATION_WISE_2/i.test(key) && !/LOCATION\s*WISE/i.test(title)) {
    title = defaultTitle(kind, formatNumber, key);
  } else if (/LOCATION_SUMMARY/i.test(key) && !/LOCATION\s*SUMMARY/i.test(title)) {
    title = defaultTitle(kind, formatNumber, key);
  }

  const order: string[] = ['title', 'badge'];
  for (const t of types) {
    if (t === 'companyHeader' || t === 'docTitle' || t === 'colorfulFooter' || t === 'formatBadge') {
      continue;
    }
    if (t === 'partyTriple') order.push('parties');
    else if (t === 'letterBody') order.push('letter');
    else if (t === 'summaryHero') order.push('summary');
    else if (t === 'fieldGrid' || t === 'exportMetaStrip') order.push('meta');
    else if (t === 'chargeTable') order.push('table');
    else if (t === 'containerStrip' || t === 'containerNote') order.push('container');
    else if (t === 'agingSummary') order.push('aging');
    else if (t === 'outstandingTable') order.push('outstanding');
    else if (t === 'jobDescription') order.push('jobDesc');
    else if (t === 'termsBank') order.push('terms');
    else if (t === 'stampSignature' || t === 'signatureRow') order.push('stamp');
  }
  if (!order.includes('meta')) order.splice(2, 0, 'meta');
  if (!order.includes('table')) order.push('table');
  // Warehouse docs always close with a signature row even when the JSON shell omitted it.
  if (!order.includes('stamp')) order.push('stamp');

  const headers =
    layout?.demo?.tableHeaders?.map((h) => scrubFresa(h) || h).filter(Boolean) ||
    (kind === 'asn' && /LOCATION/i.test(key)
      ? ['SNO', 'Product', 'Location', 'Serial', 'Qty']
      : kind === 'asn' && /SUMMARY/i.test(key)
        ? ['SNo', 'Product', 'Qty', 'Pack', 'Weight', 'Volume']
        : kind === 'asn' && /FORMAT_1$/i.test(key)
          ? ['S.No.', 'Product Code', 'Product Name', 'Category', 'COO', 'Qty', 'Pack Code', 'Weight', 'Volume']
          : ['#', 'SKU', 'Description', 'Qty', 'UOM', 'Location']);

  return {
    code: key,
    kind,
    title,
    badge: uniqueBadge(kind, key, formatNumber),
    band: Boolean(titleBlock?.band),
    titleFill: layout ? titleFillFor(layout, index) : NAVY,
    headerFill: layout ? headerFillFor(layout, index) : NAVY,
    metaCols: (fieldGrid && 'cols' in fieldGrid && fieldGrid.cols === 3 ? 3 : 2) as 2 | 3,
    headers,
    showParties: types.includes('partyTriple'),
    showSummaryHero: types.includes('summaryHero'),
    showContainer: types.includes('containerStrip') || types.includes('containerNote'),
    showAging: types.includes('agingSummary'),
    showOutstanding: types.includes('outstandingTable'),
    showLetter: types.includes('letterBody'),
    showTerms: types.includes('termsBank'),
    showJobDesc: types.includes('jobDescription'),
    showStamp: true,
    order,
  };
}

export function isWmsFamilyPdfCode(code: string): boolean {
  return resolveWmsFaceProfile(code) != null;
}

export function listWmsFamilyPdfCodes(): string[] {
  return listWmsFormatUiLayouts().map((l) => l.code);
}

function withDemo(data: InvoiceFormatPdfData, layout: InvoiceFormatUiLayout | undefined): InvoiceFormatPdfData {
  if (data.entityBound || !layout?.demo) return data;
  const demo = layout.demo;
  const field = (k: string) =>
    scrubFresa(demo.fieldGrid?.find((f) => f.k.toLowerCase() === k.toLowerCase())?.v) || undefined;
  return {
    ...data,
    invoiceNumber: data.invoiceNumber || scrubFresa(demo.invoiceNo) || undefined,
    referenceNo: data.referenceNo || field('Reference') || field('ASN No.') || scrubFresa(demo.invoiceNo),
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || undefined,
    billToName: data.billToName || scrubFresa(demo.billToName) || field('Customer'),
    billToAddress: data.billToAddress || scrubFresa(demo.billToAddress),
    containerNo: data.containerNo || field('Container No.'),
    hblNo: data.hblNo || data.hawbNo || field('HBL / HAWB No.'),
    hawbNo: data.hawbNo || field('HBL / HAWB No.'),
    boeNo: data.boeNo || field('BOE No.'),
    jobNumber: data.jobNumber || field('Client No.') || field('Source Ref'),
    placeOfDelivery: data.placeOfDelivery || field('Warehouse') || field('Location'),
    commodity: data.commodity || scrubFresa(demo.remarks) || undefined,
    total: data.total || scrubFresa(demo.total) || undefined,
    tableHeaders: data.tableHeaders?.length ? data.tableHeaders : demo.tableHeaders,
    tableRows: data.tableRows?.length
      ? data.tableRows
      : demo.tableRows?.map((row) => row.map((c) => scrubFresa(c) || '')),
  };
}

function equalShares(n: number): number[] {
  return Array.from({ length: n }, () => 1 / Math.max(n, 1));
}

/** Wider product / location / description columns so warehouse text can wrap instead of crowding. */
function columnShares(headers: string[]): number[] {
  const weights = headers.map((h) => {
    if (/^(#|s\.?no|sno)$/i.test(h)) return 0.55;
    if (/qty|weight|volume|amount/i.test(h)) return 0.7;
    if (/uom|pack|coo|serial|category/i.test(h)) return 0.85;
    if (/location|product|desc|name|sku|code/i.test(h)) return 1.55;
    return 1;
  });
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  return weights.map((w) => w / sum);
}

function alignFor(headers: string[]): Align[] {
  return headers.map((h) => (/qty|weight|volume|amount|#|sno|s\.no/i.test(h) ? 'r' : 'l'));
}

/** Continuation chrome title: fit available width without hard character cut. */
function fitContinuationTitle(title: string, bold: Fonts['bold'], maxW: number): string {
  return wrapLines(bold, title, 8, maxW)[0] || title;
}

function tableRowsFromData(
  data: InvoiceFormatPdfData,
  headers: string[],
  entityBound: boolean,
): TableRow[] {
  if (data.tableRows?.length) {
    return data.tableRows.map((row) => ({
      cells: headers.map((_, i) => safePdfText(row[i] || '', '').trim()),
    }));
  }
  if (data.lines?.length) {
    return data.lines.map((line, i) => {
      const cells = headers.map((h) => {
        const key = h.toLowerCase();
        if (/^(#|s\.?no|sno)$/i.test(h)) return String(i + 1);
        if (/sku|code|product code/i.test(key)) return safePdfText(line.id || '', '').trim();
        if (/desc|product|name|charge/i.test(key)) return safePdfText(line.description || '', '').trim();
        if (/qty/i.test(key)) return safePdfText(line.qty || '', '').trim();
        if (/uom|pack/i.test(key)) return '';
        if (/rate|amount/i.test(key)) return safePdfText(line.amount || line.rate || '', '').trim();
        if (/location/i.test(key)) return safePdfText(data.placeOfDelivery || '', '').trim();
        if (/weight/i.test(key)) return safePdfText(data.grossWeight || '', '').trim();
        if (/volume/i.test(key)) return safePdfText(data.measurement || '', '').trim();
        return '';
      });
      return { cells };
    });
  }
  if (entityBound) return [{ cells: headers.map(() => '') }];
  return [{ cells: headers.map((_, i) => (i === 0 ? '1' : '')) }];
}

/**
 * WMS ASN / Stock / GRN / GDO — portrait A4 dedicated faces from UI layout profiles.
 */
export async function generateWmsFamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const canonical = resolveWmsAsnCanonicalCode(code);
  const profile = resolveWmsFaceProfile(canonical);
  if (!profile) return null;

  const layout = getWmsFormatUiLayout(canonical);
  const src = withDemo(data, layout);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const client =
    [t(src.billToName), t(src.billToAddress)].filter(Boolean).join('\n') ||
    cleanLines(src.consigneeLines).join('\n');
  const shipper = cleanLines(src.shipperLines).join('\n');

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
      drawContinuationHeader(
        page,
        org,
        fonts,
        fitContinuationTitle(profile.title, bold, CONTENT_W * 0.52),
        {
          pageW: PAGE_W,
          pageH: PAGE_H,
          margin: MARGIN,
          inset: INSET,
        },
      ),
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

  const drawTitle = () => {
    const ink =
      profile.titleFill === CYAN ||
      profile.titleFill === PANEL_GREY ||
      profile.titleFill === FILL_GREY ||
      profile.titleFill === ORANGE
        ? INK
        : WHITE;
    drawTitleBand(flow, {
      x: MARGIN,
      width: CONTENT_W,
      text: profile.title,
      fill: profile.band ? profile.titleFill : NAVY,
      ink: profile.band ? ink : WHITE,
      size: 11,
      bold,
      gapAfter: 2,
    });
  };

  const drawBadge = () => {
    flow.ensure(14);
    const page = flow.page;
    const label = profile.badge;
    const tw = measure(bold, label, 7);
    page.drawRectangle({
      x: MARGIN,
      y: flow.y - 12,
      width: Math.min(CONTENT_W, tw + 14),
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
  };

  const drawParties = () => {
    if (profile.kind === 'asn') {
      partyRow([
        ['Client', client],
        ['Shipper', shipper || client],
      ]);
    } else {
      partyRow([['Customer', client]]);
    }
  };

  const drawLetter = () => {
    const text =
      t(src.remarks) ||
      (data.entityBound
        ? profile.kind === 'asn'
          ? 'Advance shipping note for the warehouse receipt below.'
          : `Please find the ${profile.kind.toUpperCase()} report details below.`
        : scrubFresa(layout?.demo?.letterBody) ||
          scrubFresa(layout?.demo?.termsLines?.[0]) ||
          '');
    if (!text) return;
    drawParagraph(flow, text, {
      font,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 10,
      color: INK,
      gap: 5,
    });
  };

  const drawSummary = () => {
    const asn = t(src.referenceNo || src.invoiceNumber);
    const heading = profile.kind === 'asn' ? 'ASN SUMMARY' : `${profile.kind.toUpperCase()} SUMMARY`;
    const detail = `Ref : ${asn || '-'}   |   Date : ${t(src.invoiceDate) || '-'}   |   Total : ${t(src.total) || '-'}`;
    const innerW = CONTENT_W - 12;
    const headLines = wrapLines(bold, heading, BODY, innerW);
    const detailLines = wrapLines(font, detail, META, innerW);
    const h = 8 + headLines.length * 11 + detailLines.length * 10;
    flow.ensure(h + 4);
    const page = flow.page;
    const top = flow.y;
    page.drawRectangle({
      x: MARGIN,
      y: top - h,
      width: CONTENT_W,
      height: h,
      color: CYAN,
      borderColor: RULE,
      borderWidth: 0.5,
    });
    let ty = top - 12;
    for (const line of headLines) {
      page.drawText(line, { x: MARGIN + 6, y: ty, size: BODY, font: bold, color: NAVY });
      ty -= 11;
    }
    for (const line of detailLines) {
      page.drawText(line, { x: MARGIN + 6, y: ty, size: META, font, color: INK });
      ty -= 10;
    }
    flow.consume(h + 4);
  };

  const drawMeta = () => {
    const pairs: Array<[string, string]> = [];
    if (profile.kind === 'asn') {
      pairs.push(
        ['ASN No.', t(src.referenceNo || src.invoiceNumber)],
        ['Date', t(src.invoiceDate)],
        ['Client No.', t(src.jobNumber)],
        ['BOE No.', t(src.boeNo)],
        ['Container No.', t(src.containerNo)],
        ['HBL / HAWB', t(src.hblNo || src.hawbNo)],
        ['Warehouse', t(src.placeOfDelivery)],
        ['Customer', t(src.billToName)],
      );
    } else {
      pairs.push(
        ['Warehouse', t(src.placeOfDelivery)],
        ['Customer', t(src.billToName)],
        ['Reference', t(src.referenceNo || src.invoiceNumber)],
        ['Date', t(src.invoiceDate)],
        ['Job Ref.', t(src.jobNumber)],
        ['Layout', profile.badge],
      );
    }
    // Keep layout demo field keys that are not already covered when browsing.
    if (!data.entityBound && layout?.demo?.fieldGrid?.length) {
      for (const f of layout.demo.fieldGrid) {
        if (!pairs.some(([k]) => k.toLowerCase() === f.k.toLowerCase())) {
          pairs.push([f.k, scrubFresa(f.v) || '']);
        }
      }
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
      pairs,
      fonts,
    );
    flow.consume(4);
  };

  const drawMainTable = () => {
    const headers = profile.headers;
    const shares = /LOCATION/i.test(profile.code) ? columnShares(headers) : equalShares(headers.length);
    const widths = shares.map((s) => CONTENT_W * s);
    const rows = tableRowsFromData(src, headers, Boolean(data.entityBound));
    const headerInk =
      profile.headerFill === CYAN ||
      profile.headerFill === PANEL_GREY ||
      profile.headerFill === FILL_GREY ||
      profile.headerFill === ORANGE
        ? INK
        : WHITE;
    drawTable(
      flow,
      {
        x: MARGIN,
        widths,
        headerFill: profile.headerFill,
        headerInk,
        border: RULE,
        size: BODY - 0.5,
        hdrSize: HDR,
        lineH: LINE_H,
        hdrLineH: 7,
        padX: 1.5,
        padY: 2.2,
        align: alignFor(headers),
      },
      headers,
      rows,
      fonts,
    );
    flow.consume(4);
  };

  const drawContainer = () => {
    drawTable(
      flow,
      {
        x: MARGIN,
        widths: [CONTENT_W * 0.34, CONTENT_W * 0.33, CONTENT_W * 0.33],
        headerFill: PANEL_GREY,
        headerInk: INK,
        border: RULE,
        size: BODY,
        hdrSize: HDR,
        lineH: LINE_H,
        hdrLineH: 7,
        padX: 2,
        padY: 2.2,
        align: ['l', 'l', 'l'],
      },
      ['Container', 'Type', 'Seal / Notes'],
      [
        {
          cells: [
            t(src.containerNo),
            t(src.containerType) || t(src.loadType),
            t(src.sealNo) || t(src.commodity),
          ],
        },
      ],
      fonts,
    );
    flow.consume(4);
  };

  const drawAging = () => {
    drawTable(
      flow,
      {
        x: MARGIN,
        widths: [CONTENT_W / 4, CONTENT_W / 4, CONTENT_W / 4, CONTENT_W / 4],
        headerFill: PANEL_BLUE,
        headerInk: INK,
        border: RULE,
        size: BODY,
        hdrSize: HDR,
        lineH: LINE_H,
        hdrLineH: 7,
        padX: 2,
        padY: 2.2,
        align: ['r', 'r', 'r', 'r'],
      },
      ['Qty', 'Weight', 'Volume', 'Total'],
      [
        {
          cells: [
            t(src.pieces),
            t(src.grossWeight),
            t(src.measurement),
            t(src.total),
          ],
          bold: true,
        },
      ],
      fonts,
    );
    flow.consume(4);
  };

  const drawOutstanding = () => {
    drawParagraph(flow, `Outstanding / balance note: ${t(src.total) || '-'}`, {
      font,
      size: META,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 9,
      color: MUTED,
      gap: 4,
    });
  };

  const drawJobDesc = () => {
    const text = t(src.commodity) || t(src.remarks);
    if (!text && data.entityBound) return;
    drawParagraph(flow, text || scrubFresa(layout?.demo?.narration) || 'Goods as per attached packing list.', {
      font,
      size: META,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 9,
      color: INK,
      gap: 4,
    });
  };

  const drawTerms = () => {
    const terms =
      (!data.entityBound && layout?.demo?.termsLines?.map((l) => scrubFresa(l)).filter(Boolean).join(' ')) ||
      (profile.kind === 'asn'
        ? 'Goods received subject to verification of quantity, condition and documents.'
        : 'Warehouse figures are as on the printed date. Discrepancies must be advised within 48 hours.');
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

  const drawStamp = () => {
    flow.ensure(50);
    const page = flow.page;
    const top = flow.y;
    const half = CONTENT_W / 2;
    const boxH = 44;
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
    const left = profile.kind === 'grn' ? 'Received By' : profile.kind === 'gdo' ? 'Dispatched By' : 'Prepared By';
    const right = profile.kind === 'gdo' ? 'Received By' : 'Authorised Signatory';
    page.drawText(left, {
      x: MARGIN + 4,
      y: top - LABEL - 2,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    page.drawText(right, {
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
      case 'title':
        drawTitle();
        break;
      case 'badge':
        drawBadge();
        break;
      case 'parties':
        if (profile.showParties) drawParties();
        break;
      case 'letter':
        if (profile.showLetter) drawLetter();
        break;
      case 'summary':
        if (profile.showSummaryHero) drawSummary();
        break;
      case 'meta':
        drawMeta();
        break;
      case 'table':
        drawMainTable();
        break;
      case 'container':
        if (profile.showContainer) drawContainer();
        break;
      case 'aging':
        if (profile.showAging) drawAging();
        break;
      case 'outstanding':
        if (profile.showOutstanding) drawOutstanding();
        break;
      case 'jobDesc':
        if (profile.showJobDesc) drawJobDesc();
        break;
      case 'terms':
        if (profile.showTerms) drawTerms();
        break;
      case 'stamp':
        if (profile.showStamp) drawStamp();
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
