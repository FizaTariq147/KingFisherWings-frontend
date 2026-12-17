/**
 * Delivery Order Report Format-16 (House) — dedicated PdfFlow face.
 * House B/L emphasis, growing wrap cells (no truncate / overlap / collapse).
 */
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import {
  CYAN,
  FILL_GREY,
  INK,
  MUTED,
  NAVY,
  PANEL_BLUE,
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

export const DELIVERY_ORDER_FORMAT_16_HOUSE_CODE = 'DELIVERY_ORDER_REPORT_FORMAT_16';
export const DELIVERY_ORDER_FORMAT16_HOUSE_RPM_REF_1133_CODE =
  'DELIVERY_ORDER_FORMAT16_HOUSE_RPM_REF_1133';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const META = 7.5;
const BODY = 8;
const HDR = 6.5;
const LINE_H = 10;
const LABEL = 8;

const TITLE = 'DELIVERY ORDER — HOUSE B/L';
const BADGE = 'SEA DO · HOUSE Format-16';

const CARGO_HEADERS = [
  'Container',
  'Type',
  'Pkgs',
  'Volume',
  'Net Weight',
  'Gross Weight',
  'Description',
  'Remarks',
] as const;
const CARGO_SHARES = [0.12, 0.08, 0.07, 0.09, 0.11, 0.11, 0.28, 0.14] as const;

const RELEASE =
  'House delivery order — please release the under-mentioned cargo / containers against the house bill of lading to the consignee or their authorised agent, subject to collection of all dues.';

export function isDeliveryOrderFormat16HouseCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === DELIVERY_ORDER_FORMAT_16_HOUSE_CODE) return true;
  if (needle === DELIVERY_ORDER_FORMAT16_HOUSE_RPM_REF_1133_CODE) return true;
  // Do not steal FG_DELIVERY_ORDER_FORMAT_16 / rpm_ref_1306
  if (needle.startsWith('FG_')) return false;
  if (needle.includes('FORMAT16_HOUSE') || needle.includes('FORMAT_16_HOUSE')) return true;
  if (needle.includes('DELIVERY_ORDER') && needle.includes('1133')) return true;
  return false;
}

function pickField(
  data: InvoiceFormatPdfData,
  demoGrid: Array<{ k: string; v: string }> | undefined,
  keys: RegExp[],
  live?: string,
): string {
  const liveVal = safePdfText(live || '', '').trim();
  if (liveVal) return liveVal;
  if (data.entityBound) return '';
  for (const row of demoGrid || []) {
    if (keys.some((re) => re.test(row.k))) {
      const v = scrubFresa(row.v) || '';
      if (v) return v;
    }
  }
  return '';
}

function partyText(
  lines: string[] | undefined,
  fallback: string,
  entityBound: boolean | undefined,
): string {
  const joined = cleanLines(lines).join('\n');
  if (joined) return joined;
  return entityBound ? '' : scrubFresa(fallback) || '';
}

function fitContinuationTitle(title: string, bold: Fonts['bold'], maxW: number): string {
  return wrapLines(bold, title, 8, maxW)[0] || title;
}

function cargoRowsFromData(
  data: InvoiceFormatPdfData,
  demoRows: string[][] | undefined,
  entityBound: boolean,
): TableRow[] {
  if (data.tableRows?.length) {
    return data.tableRows.map((row) => ({
      cells: CARGO_HEADERS.map((_, i) => safePdfText(row[i] || '', '').trim()),
    }));
  }
  const commodity = safePdfText(data.commodity || '', '').trim();
  const container = safePdfText(data.containerNo || '', '').trim();
  if (container || commodity || data.pieces) {
    return [
      {
        cells: [
          container,
          safePdfText(data.containerType || '', '').trim(),
          safePdfText(data.pieces || '', '').trim(),
          safePdfText(data.measurement || '', '').trim(),
          safePdfText((data as { netWeight?: string }).netWeight || '', '').trim(),
          safePdfText(data.grossWeight || '', '').trim(),
          commodity,
          safePdfText(data.remarks || '', '').trim(),
        ],
      },
    ];
  }
  if (entityBound) return [{ cells: CARGO_HEADERS.map(() => '') }];
  if (demoRows?.length) {
    return demoRows.map((row) => ({
      cells: CARGO_HEADERS.map((_, i) => scrubFresa(row[i] || '') || ''),
    }));
  }
  return [
    {
      cells: [
        'ABCU9877666',
        "20' DC",
        '125',
        '24.000',
        '17,000.000',
        '18,000.000',
        'STC: VALVE MATERIALS FOR MACHINERY PARTS',
        'FREIGHT PREPAID',
      ],
    },
  ];
}

/**
 * Portrait A4 — House B/L delivery order with growing wrap cells.
 */
export async function generateDeliveryOrderFormat16HousePdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isDeliveryOrderFormat16HouseCode(code)) return null;

  const layout =
    getDeliveryOrderFormatUiLayout(DELIVERY_ORDER_FORMAT_16_HOUSE_CODE) ||
    getDeliveryOrderFormatUiLayout(code);
  const demo = layout?.demo;
  const demoGrid = demo?.fieldGrid as Array<{ k: string; v: string }> | undefined;

  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const client = partyText(
    data.billToName || data.billToAddress
      ? [data.billToName || '', data.billToAddress || ''].filter(Boolean)
      : undefined,
    (demo as { partyLeft?: { lines?: string[] } })?.partyLeft?.lines?.join('\n') ||
      '4G LOGISTICS INDIA PVT LTD\n10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD\nNUNGAMBAKKAM CHENNAI TAMIL NADU 600084',
    data.entityBound,
  );
  const consignee = partyText(
    data.consigneeLines,
    (demo as { partyMid?: { lines?: string[] } })?.partyMid?.lines?.join('\n') ||
      'AL NASER TRADING COMPANY LLC\n30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE\nAL NABHA SHARJAH UAE',
    data.entityBound,
  );
  const shipper = partyText(
    data.shipperLines,
    (demo as { partyNotify?: { lines?: string[] } })?.partyNotify?.lines?.join('\n') ||
      '4G LOGISTICS INDIA PVT LTD\n10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD\nNUNGAMBAKKAM CHENNAI TAMIL NADU 600084 INDIA',
    data.entityBound,
  );

  const houseBl =
    pickField(data, demoGrid, [/House B\/L|House BL/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? 'PLMAAJEA00081 / 28-JAN-19' : '');
  const masterBl =
    pickField(data, demoGrid, [/Master B\/L|Master BL/i], data.mawbNo) ||
    (!data.entityBound ? 'MBLCOPY87667888 / 28-JAN-19' : '');
  const jobRef =
    pickField(data, demoGrid, [/Job Ref/i], data.invoiceNo || data.jobNumber || data.shipmentNumber) ||
    (!data.entityBound ? 'CEXP190150 / 29-JAN-19' : '');
  const shipmentRef =
    pickField(data, demoGrid, [/Shipment Ref/i], data.shipmentNumber) ||
    (!data.entityBound ? 'B/EXP/19/0254 / 23-JAN-19' : '');
  const beNo = pickField(data, demoGrid, [/B\/E|BOE/i], data.boeNo);
  const hbl =
    pickField(data, demoGrid, [/^HBL/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? houseBl : '');
  const mbl =
    pickField(data, demoGrid, [/^MBL/i], data.mawbNo) || (!data.entityBound ? masterBl : '');
  const etd =
    pickField(data, demoGrid, [/^ETD/i], data.etd) || (!data.entityBound ? '29-JAN-19' : '');
  const eta =
    pickField(data, demoGrid, [/^ETA/i], data.eta) || (!data.entityBound ? '07-FEB-19' : '');
  const carrier =
    pickField(data, demoGrid, [/^Carrier$/i], data.carrier) ||
    (!data.entityBound ? 'CMA CGM' : '');
  const vessel =
    pickField(data, demoGrid, [/Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'EVERGREEN MARINE / 9887' : '');
  const pol =
    pickField(data, demoGrid, [/Port of Loading|POL/i], data.pol || data.portOfLoading) ||
    (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : '');
  const pod =
    pickField(data, demoGrid, [/Port of Discharge|POD/i], data.pod || data.portOfDischarge) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');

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
        fitContinuationTitle(TITLE, bold, CONTENT_W * 0.52),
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

  // Badge
  {
    flow.ensure(14);
    const page = flow.page;
    const tw = measure(bold, BADGE, 7);
    page.drawRectangle({
      x: MARGIN,
      y: flow.y - 12,
      width: Math.min(CONTENT_W, tw + 14),
      height: 12,
      color: PANEL_BLUE,
      borderColor: RULE,
      borderWidth: 0.4,
    });
    page.drawText(BADGE, {
      x: MARGIN + 5,
      y: flow.y - 9,
      size: 7,
      font: bold,
      color: NAVY,
    });
    flow.consume(16);
  }

  drawTitleBand(flow, {
    x: MARGIN,
    width: CONTENT_W,
    text: TITLE,
    fill: CYAN,
    ink: INK,
    size: 12,
    bold,
    gapAfter: 3,
  });

  drawParagraph(flow, RELEASE, {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 10,
    color: INK,
    gap: 5,
  });

  // Parties: Client | Consignee | Shipper
  {
    const parties: Array<[string, string]> = [
      ['Client', client],
      ['Consignee', consignee],
      ['Shipper', shipper],
    ];
    const labelW =
      Math.max(...parties.map(([k]) => measure(bold, `${k} :`, META))) + 2;
    drawPartyRow(
      flow,
      {
        x: MARGIN,
        width: CONTENT_W,
        size: META,
        lineH: LINE_H,
        padY: 3,
        fill: PANEL_BLUE,
        labelW,
        parties,
      },
      fonts,
    );
  }

  // Meta — House B/L first
  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: LINE_H,
      padY: 2.2,
      fill: FILL_GREY,
      labelRight: false,
    },
    [
      ['House B/L No.', houseBl || hbl],
      ['Master B/L No.', masterBl || mbl],
      ['Job Ref.', jobRef],
      ['Shipment Ref.', shipmentRef],
      ['B/E NO.', beNo],
      ['HBL No.', hbl || houseBl],
      ['MBL No.', mbl || masterBl],
      ['ETD', etd],
      ['ETA', eta],
      ['Carrier', carrier],
      ['Vessel / Voyage', vessel],
      ['Port of Loading', pol],
      ['Port of Discharge', pod],
      ['Layout', 'House Format-16'],
    ],
    fonts,
  );
  flow.consume(4);

  // Cargo — growing wrap
  {
    const widths = CARGO_SHARES.map((s) => CONTENT_W * s);
    const rows = cargoRowsFromData(
      data,
      demo?.tableRows as string[][] | undefined,
      Boolean(data.entityBound),
    );
    const align: Align[] = ['l', 'l', 'r', 'r', 'r', 'r', 'l', 'l'];
    drawTable(
      flow,
      {
        x: MARGIN,
        widths,
        headerFill: NAVY,
        headerInk: WHITE,
        border: RULE,
        size: BODY - 0.5,
        hdrSize: HDR,
        lineH: LINE_H,
        hdrLineH: 7,
        padX: 1.5,
        padY: 2.2,
        align,
      },
      [...CARGO_HEADERS],
      rows,
      fonts,
    );
    flow.consume(4);
  }

  {
    const terms =
      (!data.entityBound &&
        demo?.termsLines?.map((l) => scrubFresa(l)).filter(Boolean).join(' ')) ||
      t(data.remarks) ||
      'House delivery order — release against house bill of lading. Collect all dues before delivery. Notify discrepancies before taking delivery.';
    drawParagraph(flow, terms, {
      font,
      size: META,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 9,
      color: MUTED,
      gap: 6,
    });
  }

  // Signature panels
  {
    flow.ensure(52);
    const page = flow.page;
    const top = flow.y;
    const half = CONTENT_W / 2;
    const boxH = 46;
    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: half,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
      color: FILL_GREY,
    });
    page.drawRectangle({
      x: MARGIN + half,
      y: top - boxH,
      width: half,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    page.drawText('Truck Details', {
      x: MARGIN + 4,
      y: top - LABEL - 2,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    page.drawText('Cargo Received By', {
      x: MARGIN + half + 4,
      y: top - LABEL - 2,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    page.drawText('Vehicle / Driver / Gate Pass', {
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
    flow.consume(boxH + 4);
  }

  for (const page of pdf.getPages()) {
    drawBarFooter(
      page,
      fonts,
      { x: MARGIN, width: CONTENT_W, y: FOOTER_Y, h: FOOTER_H },
      {
        left: printedBy ? `Printed By : ${printedBy}` : 'Printed By :',
        mid: printedDate,
        right: 'Powered by KingFisher Wings',
      },
    );
  }

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
