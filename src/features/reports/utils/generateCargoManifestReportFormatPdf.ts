import { PDFDocument, StandardFonts, rgb, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  CYAN,
  INK,
  ORANGE,
  PdfFlow,
  RULE,
  cleanLines,
  drawBarFooter,
  drawLetterhead,
  drawParagraph,
  drawTable,
  formatNum,
  formatPrintedDate,
  measure,
  normKey,
  parseNum,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type Align,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const CARGO_MANIFEST_REPORT_FORMAT_BASE_CODE = 'CARGO_MANIFEST_REPORT_FORMAT';

/** Landscape A4 (matches reports/specs/CARGO_MANIFEST_REPORT_FORMAT.json). */
const PAGE_W = 842;
const PAGE_H = 595;
const MARGIN = 24;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const META = 7.2;
const META_LINE = 9.2;
const TITLE_INK = rgb(12 / 255, 74 / 255, 110 / 255);
const PANEL = rgb(239 / 255, 248 / 255, 254 / 255);

const HEADERS = [
  'BL No.',
  'Origin',
  'Dest.',
  'Shipper & Address',
  'Consignee & Address',
  'Commodity Description',
  'Marks & No.',
  'No. of Pcs',
  'G.Weight',
  'Volume',
  'Remarks',
] as const;
const SHARES = [0.09, 0.07, 0.07, 0.15, 0.15, 0.13, 0.07, 0.06, 0.07, 0.06, 0.08] as const;
const ALIGN: Align[] = ['l', 'l', 'l', 'l', 'l', 'l', 'l', 'r', 'r', 'r', 'l'];

/** Only the base catalogue code; Format-2…21 are removed from the catalogue. */
export function isCargoManifestReportFormatBaseCode(code: string): boolean {
  return code.trim().toUpperCase() === CARGO_MANIFEST_REPORT_FORMAT_BASE_CODE;
}

type DemoGrid = Array<{ k: string; v: string }>;

function demoValue(grid: DemoGrid | undefined, nk: string): string {
  for (const row of grid || []) if (normKey(row.k) === nk) return scrubFresa(row.v);
  return '';
}

/** Fill gaps with the layout demo only when the record is not entity-bound. */
function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const grid = demo.fieldGrid as DemoGrid | undefined;
  const row = demo.tableRows?.[0] || [];
  const stc = cleanLines(demo.termsLines as string[] | undefined).find((l) => /^STC:/i.test(l));
  const hasCargo = Boolean(
    data.tableRows?.length ||
      data.containerNo ||
      data.commodity ||
      data.pieces ||
      data.grossWeight ||
      data.measurement,
  );
  return {
    ...data,
    shipperLines: data.shipperLines?.length
      ? data.shipperLines
      : cleanLines(demo.partyLeft?.lines).filter((l) => !/fresa/i.test(l)),
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : cleanLines(demo.partyMid?.lines).filter((l) => !/fresa/i.test(l)),
    notifyLines: data.notifyLines?.length
      ? data.notifyLines
      : cleanLines(demo.partyNotify?.lines).filter((l) => !/fresa/i.test(l)),
    hblNo: data.hblNo || data.hawbNo || demoValue(grid, 'hblno'),
    mawbNo: data.mawbNo || demoValue(grid, 'mblno'),
    vesselFlight: data.vesselFlight || demoValue(grid, 'vessel/voyage'),
    pol: data.pol || data.portOfLoading || demoValue(grid, 'portofloading'),
    pod: data.pod || data.portOfDischarge || demoValue(grid, 'portofdischarge'),
    etd: data.etd || demoValue(grid, 'etd'),
    eta: data.eta || demoValue(grid, 'eta'),
    jobNumber: data.jobNumber || data.shipmentNumber || demoValue(grid, 'job/shipment'),
    containerNo: data.containerNo || (hasCargo ? '' : scrubFresa(row[0])),
    containerType: data.containerType || (hasCargo ? '' : scrubFresa(row[1])),
    sealNo: data.sealNo || (hasCargo ? '' : scrubFresa(row[2])),
    pieces: data.pieces || (hasCargo ? '' : scrubFresa(row[3])),
    grossWeight: data.grossWeight || (hasCargo ? '' : scrubFresa(row[4])),
    measurement: data.measurement || (hasCargo ? '' : scrubFresa(row[5])),
    commodity: data.commodity || (hasCargo ? '' : stc?.replace(/^STC:\s*/i, '') || ''),
  };
}

function partyBlock(prefix: string, lines: string[] | undefined): string {
  const cleaned = cleanLines(lines);
  if (!cleaned.length) return '';
  return [`(${prefix}) ${cleaned[0]}`, ...cleaned.slice(1)].join('\n');
}

function commodityCell(data: InvoiceFormatPdfData): string {
  const raw = safePdfText(data.commodity || '', '').trim();
  const freight = safePdfText(data.freightTermsNote || '', '').trim();
  const stc = raw ? (/^STC:/i.test(raw) ? raw : `STC: ${raw}`) : '';
  return [stc, freight].filter(Boolean).join('\n');
}

function padRow(cells: string[], n: number): string[] {
  const out = cells.slice(0, n).map((c) => String(c ?? '').replace(/\r/g, '').trim());
  while (out.length < n) out.push('');
  return out;
}

function buildRows(data: InvoiceFormatPdfData): string[][] {
  const n = HEADERS.length;
  if (data.tableRows?.length) return data.tableRows.map((r) => padRow(r, n));
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const bl = t(data.hblNo || data.hawbNo || data.jobNumber);
  const shipper = [partyBlock('SH', data.shipperLines), partyBlock('NT', data.notifyLines)]
    .filter(Boolean)
    .join('\n');
  const consignee = cleanLines(data.consigneeLines).join('\n');
  const commodity = commodityCell(data);
  const marks = t(data.marks);
  const pcs = t(data.pieces);
  const weight = t(data.grossWeight);
  const volume = t(data.measurement);
  if (!(bl || shipper || consignee || commodity || marks || pcs || weight || volume)) return [];
  return [
    [bl, t(data.pol || data.portOfLoading), t(data.pod || data.portOfDischarge), shipper, consignee, commodity, marks, pcs, weight, volume, ''],
  ];
}

/**
 * Cargo Manifest Report Format (landscape): org letterhead, CARGO MANIFEST
 * title, Delivery Agent | meta | ports + container meta, orange-header cargo
 * table with growing wrap cells (header + meta repeat on every page), totals,
 * KingFisher footer.
 */
export async function generateCargoManifestReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isCargoManifestReportFormatBaseCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(CARGO_MANIFEST_REPORT_FORMAT_BASE_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const printedBy = safePdfText(data.printedBy || '', '');
  const printedDate = formatPrintedDate(data);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();

  const vessel = (() => {
    const v = t(src.vesselFlight);
    const voyage = t(src.voyageNo);
    return v && voyage && !v.includes(voyage) ? `${v} / ${voyage}` : v || voyage;
  })();
  const ppccNote = t(src.freightTermsNote);
  const ppcc = /prepaid/i.test(ppccNote) ? 'PREPAID' : /collect/i.test(ppccNote) ? 'COLLECT' : ppccNote;
  const containerLine = [t(src.containerNo), t(src.containerType)].filter(Boolean).join(' / ');

  const agentLines = [
    org.company,
    org.address,
    [org.phone ? `PHONE: ${org.phone}` : '', org.email ? `EMAIL: ${org.email}` : '']
      .filter(Boolean)
      .join(' '),
  ].filter(Boolean);

  const midFields: Array<[string, string]> = [
    ['MBL No.', t(src.mawbNo || src.bookingNo)],
    ['Vessel / Voyage', vessel],
    ['ETD', t(src.etd)],
    ['ETA', t(src.eta)],
    ['Carrier', t(src.carrier)],
    ['Job No.', t(src.jobNumber || src.shipmentNumber)],
    ['PP/CC', ppcc],
  ];
  const rightFields: Array<[string, string]> = [
    ['POR', t(src.placeOfReceipt)],
    ['POL', t(src.pol || src.portOfLoading)],
    ['POD', t(src.pod || src.portOfDischarge)],
    ['POF', t(src.placeOfDelivery || src.pod || src.portOfDischarge)],
    ['Container No.', containerLine],
    ['Seal No.', t(src.sealNo)],
  ];

  const rows = buildRows(src);
  const sumPcs = rows.reduce((s, r) => s + parseNum(r[7]), 0);
  const sumWeight = rows.reduce((s, r) => s + parseNum(r[8]), 0);
  const sumVolume = rows.reduce((s, r) => s + parseNum(r[9]), 0);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 38,
    allowProductFallback: true,
  });

  const drawTitle = (page: PDFPage, y: number): number => {
    const text = 'CARGO MANIFEST';
    page.drawText(text, {
      x: MARGIN + (CONTENT_W - measure(bold, text, 13)) / 2,
      y: y - 13,
      size: 13,
      font: bold,
      color: TITLE_INK,
    });
    page.drawLine({
      start: { x: MARGIN, y: y - 19 },
      end: { x: PAGE_W - MARGIN, y: y - 19 },
      thickness: 1.2,
      color: CYAN,
    });
    return y - 26;
  };

  const drawMeta = (page: PDFPage, yTop: number): number => {
    const leftW = CONTENT_W * 0.3;
    const midW = CONTENT_W * 0.38;
    const rightW = CONTENT_W - leftW - midW;
    const midLabelW = 78;
    const rightLabelW = 68;
    const pad = 5;

    const agentWrapped = agentLines.flatMap((l) => wrapLines(font, l, META, leftW - pad * 2));
    const stack = (
      fields: Array<[string, string]>,
      labelW: number,
      colW: number,
    ): Array<{ label: string; lines: string[] }> =>
      fields.map(([label, value]) => ({
        label: `${label} :`,
        lines: wrapLines(font, value, META, colW - pad * 2 - labelW - 6),
      }));
    const mid = stack(midFields, midLabelW, midW);
    const right = stack(rightFields, rightLabelW, rightW);
    const heightOf = (s: Array<{ lines: string[] }>) =>
      s.reduce((h, r) => h + Math.max(1, r.lines.length) * META_LINE, 0);
    const leftH = META_LINE + agentWrapped.length * META_LINE;
    const h = Math.max(leftH, heightOf(mid), heightOf(right)) + pad * 2;

    page.drawRectangle({ x: MARGIN, y: yTop - h, width: CONTENT_W, height: h, color: PANEL });
    page.drawRectangle({
      x: MARGIN,
      y: yTop - h,
      width: CONTENT_W,
      height: h,
      borderColor: RULE,
      borderWidth: 0.6,
    });

    let ly = yTop - pad - META;
    page.drawText('Delivery Agent', { x: MARGIN + pad, y: ly, size: META, font: bold, color: INK });
    ly -= META_LINE;
    for (const line of agentWrapped) {
      page.drawText(line, { x: MARGIN + pad, y: ly, size: META, font, color: INK });
      ly -= META_LINE;
    }

    const paint = (s: Array<{ label: string; lines: string[] }>, x: number, labelW: number) => {
      let y = yTop - pad - META;
      for (const r of s) {
        page.drawText(r.label, { x: x + pad, y, size: META, font: bold, color: INK });
        const lines = r.lines.length ? r.lines : [''];
        lines.forEach((line, i) => {
          if (line) page.drawText(line, { x: x + pad + labelW + 6, y: y - i * META_LINE, size: META, font, color: INK });
        });
        y -= lines.length * META_LINE;
      }
    };
    paint(mid, MARGIN + leftW, midLabelW);
    paint(right, MARGIN + leftW + midW, rightLabelW);
    return yTop - h - 8;
  };

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) => drawMeta(page, drawTitle(page, PAGE_H - INSET - 10)),
  });
  flow.begin((page) => {
    const afterLetterhead = drawLetterhead(page, logo, org, fonts, {
      pageW: PAGE_W,
      margin: MARGIN,
      top: PAGE_H - INSET - 8,
      logoMaxW: 100,
      logoMaxH: 38,
      companyMaxW: 300,
    });
    return drawMeta(page, drawTitle(page, afterLetterhead));
  });

  const widths = SHARES.map((s) => CONTENT_W * s);
  const tableRows: TableRow[] = rows.map((cells) => ({ cells }));
  if (rows.length && (sumPcs || sumWeight || sumVolume)) {
    tableRows.push({
      bold: true,
      fill: PANEL,
      cells: [
        '',
        '',
        '',
        '',
        '',
        '',
        'Total :',
        sumPcs ? sumPcs.toLocaleString('en-US') : '',
        formatNum(sumWeight),
        formatNum(sumVolume),
        '',
      ],
    });
  }
  drawTable(
    flow,
    {
      x: MARGIN,
      widths,
      headerFill: ORANGE,
      headerInk: INK,
      border: RULE,
      size: 6.8,
      hdrSize: 6.8,
      lineH: 8.4,
      hdrLineH: 8,
      padX: 2.5,
      padY: 2.5,
      align: ALIGN,
    },
    [...HEADERS],
    tableRows,
    fonts,
  );
  flow.consume(8);

  const remarks = safePdfText(data.remarks || '', '').trim();
  if (remarks) {
    drawParagraph(flow, `Remarks : ${remarks}`, {
      font,
      size: 7,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 9,
    });
  }

  const total = flow.pages.length;
  flow.pages.forEach((page, i) => {
    drawBarFooter(
      page,
      fonts,
      { x: MARGIN, width: CONTENT_W, y: FOOTER_Y, h: FOOTER_H },
      {
        left: `Printed By : ${printedBy}`,
        mid: `Printed Date : ${printedDate}`,
        right: `Powered by KingFisher Wings   Page ${i + 1} of ${total}`,
      },
    );
  });

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
