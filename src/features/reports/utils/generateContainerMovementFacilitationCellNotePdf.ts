import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  NAVY,
  PdfFlow,
  WHITE,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawLetterhead,
  drawTable,
  drawTitleBand,
  formatPrintedDate,
  normKey,
  resolveOrgBlock,
  scrubFresa,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const CONTAINER_MOVEMENT_FACILITATION_CELL_NOTE_CODE =
  'CONTAINER_MOVEMENT_FACILITATION_CELL_NOTE_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const BODY = 7;
const TITLE_PREFIX = 'CONTAINER MOVEMENT FACILITATION CELL NOTE';

const HEADERS = [
  'Vessel / Voyage',
  'BL No',
  'MBL No',
  'Place of Delivery',
  'No of Pcs',
  'Gross Weight in (K.gs)',
  'Name and Address of Consignee',
  'Service Type',
  'Place of Receipt',
];
const SHARES = [0.14, 0.12, 0.11, 0.09, 0.07, 0.08, 0.22, 0.07, 0.10];
const ALIGN: Align[] = ['l', 'l', 'l', 'l', 'r', 'r', 'l', 'l', 'l'];

export function isContainerMovementFacilitationCellNoteCode(code: string): boolean {
  return code.trim().toUpperCase() === CONTAINER_MOVEMENT_FACILITATION_CELL_NOTE_CODE;
}

type DemoGrid = Array<{ k: string; v: string }>;

function demoValue(grid: DemoGrid | undefined, nk: string): string {
  for (const row of grid || []) if (normKey(row.k) === nk) return scrubFresa(row.v);
  return '';
}

function withDemo(data: InvoiceFormatPdfData, demo: InvoiceFormatUiDemo | undefined): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const grid = demo.fieldGrid as DemoGrid | undefined;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  return {
    ...data,
    consigneeLines: data.consigneeLines?.length ? data.consigneeLines : demoLines(demo.partyMid?.lines),
    jobNumber: data.jobNumber || demoValue(grid, 'job/shipment'),
    mawbNo: data.mawbNo || demoValue(grid, 'mblno'),
    hblNo: data.hblNo || data.hawbNo || demoValue(grid, 'hblno'),
    vesselFlight: data.vesselFlight || demoValue(grid, 'vessel/voyage'),
    pod: data.pod || data.portOfDischarge || demoValue(grid, 'portofdischarge'),
    pol: data.pol || data.portOfLoading || demoValue(grid, 'portofloading'),
    loadType: data.loadType || (demoValue(grid, 'servicetype').split('/')[0]?.trim() ?? ''),
    pieces: data.pieces || demoValue(grid, 'no.ofpackages'),
    grossWeight: data.grossWeight || demoValue(grid, 'grossweight'),
  };
}

/**
 * Container Movement Facilitation Cell Note — portrait A4: org letterhead,
 * blue title band with the FULL title (wraps at word boundaries, never
 * shredded), nine-column table whose headers wrap and whose rows grow with the
 * tallest cell (consignee address is multi-line), colourful KingFisher footer.
 */
export async function generateContainerMovementFacilitationCellNotePdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isContainerMovementFacilitationCellNoteCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(CONTAINER_MOVEMENT_FACILITATION_CELL_NOTE_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const vessel = (() => {
    const v = t(src.vesselFlight);
    const voyage = t(src.voyageNo);
    return v && voyage && !v.includes(voyage) ? `${v} / ${voyage}` : v || voyage;
  })();
  const jobNo = t(src.jobNumber || src.shipmentNumber);
  const title = jobNo ? `${TITLE_PREFIX} - ${jobNo}` : TITLE_PREFIX;

  const rows: TableRow[] = [
    {
      cells: [
        vessel,
        t(src.hblNo || src.hawbNo),
        t(src.mawbNo),
        t(src.placeOfDelivery || src.pod || src.portOfDischarge),
        t(src.pieces),
        t(src.grossWeight),
        cleanLines(src.consigneeLines).join('\n'),
        t(src.loadType),
        t(src.placeOfReceipt || src.pol || src.portOfLoading),
      ],
    },
  ];

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 42,
    allowProductFallback: true,
  });

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'Container Movement Facilitation Cell Note', {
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
      top: PAGE_H - INSET - 10,
      logoMaxW: 100,
      logoMaxH: 42,
    }),
  );

  // Title band: wraps on word boundaries (size 11 fits the base title on one
  // line; a long job number simply moves to a second line).
  drawTitleBand(flow, {
    x: MARGIN,
    width: CONTENT_W,
    text: title,
    fill: ACCENT_BLUE,
    ink: WHITE,
    size: 11,
    bold,
    gapAfter: 8,
  });

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: SHARES.map((s) => CONTENT_W * s),
      headerFill: ACCENT_BLUE,
      headerInk: WHITE,
      border: NAVY,
      size: BODY,
      hdrSize: 6.6,
      lineH: 8.8,
      hdrLineH: 8,
      padX: 2.5,
      padY: 3,
      align: ALIGN,
    },
    HEADERS,
    rows,
    fonts,
  );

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
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
