/**
 * Delivery Order Report Format-3 / 8 (FG SEA) / 9 / 10 / 13 / 14.
 * Dedicated PdfFlow faces — unique title/badge/band/party order per code;
 * growing wrap cells (no truncate / overlap / collapse).
 */
import { PDFDocument, StandardFonts, type RGB } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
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
const BODY = 8;
const HDR = 6.5;
const LINE_H = 10;
const LABEL = 8;

export const DO_SEA_BATCH_CODES = [
  'DELIVERY_ORDER_REPORT_FORMAT_3',
  'DELIVERY_ORDER_REPORT_FORMAT_8',
  'DELIVERY_ORDER_REPORT_FORMAT_9',
  'DELIVERY_ORDER_REPORT_FORMAT_10',
  'DELIVERY_ORDER_REPORT_FORMAT_13',
  'DELIVERY_ORDER_REPORT_FORMAT_14',
] as const;

export type DoSeaBatchCode = (typeof DO_SEA_BATCH_CODES)[number];

type DoSeaFaceProfile = {
  code: DoSeaBatchCode;
  formatNo: number;
  title: string;
  badge: string;
  titleFill: RGB;
  headerFill: RGB;
  releaseIntro: string;
  partyMode: 'triple' | 'client_consignee' | 'consignee_shipper' | 'client_deliver';
  metaCols: 2 | 3;
  showTruckPanels: boolean;
  layoutTag: string;
};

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

const PROFILES: Record<DoSeaBatchCode, DoSeaFaceProfile> = {
  DELIVERY_ORDER_REPORT_FORMAT_3: {
    code: 'DELIVERY_ORDER_REPORT_FORMAT_3',
    formatNo: 3,
    title: 'DELIVERY ORDER — FORMAT 3',
    badge: 'SEA DO · FORMAT 3',
    titleFill: NAVY,
    headerFill: NAVY,
    releaseIntro:
      'Please release the under-mentioned cargo / containers to the consignee or their authorised agent against collection of all dues.',
    partyMode: 'triple',
    metaCols: 2,
    showTruckPanels: true,
    layoutTag: 'Format No. 3',
  },
  DELIVERY_ORDER_REPORT_FORMAT_8: {
    code: 'DELIVERY_ORDER_REPORT_FORMAT_8',
    formatNo: 8,
    title: 'DELIVERY ORDER — SEA FORMAT 8',
    badge: 'SEA DO · FG SEA Format-8',
    titleFill: CYAN,
    headerFill: ACCENT_BLUE,
    releaseIntro:
      'FG SEA Delivery Order — deliver cargo to the named consignee subject to carrier terms and collection of destination charges.',
    partyMode: 'client_consignee',
    metaCols: 2,
    showTruckPanels: true,
    layoutTag: 'FG SEA Format-8',
  },
  DELIVERY_ORDER_REPORT_FORMAT_9: {
    code: 'DELIVERY_ORDER_REPORT_FORMAT_9',
    formatNo: 9,
    title: 'DELIVERY ORDER — FORMAT 9',
    badge: 'SEA DO · FORMAT 9',
    titleFill: ACCENT_BLUE,
    headerFill: NAVY,
    releaseIntro:
      'Kindly arrange delivery of the cargo listed below to the consignee against presentation of this delivery order.',
    partyMode: 'consignee_shipper',
    metaCols: 3,
    showTruckPanels: false,
    layoutTag: 'Format No. 9',
  },
  DELIVERY_ORDER_REPORT_FORMAT_10: {
    code: 'DELIVERY_ORDER_REPORT_FORMAT_10',
    formatNo: 10,
    title: 'DELIVERY ORDER — FORMAT 10',
    badge: 'SEA DO · FORMAT 10',
    titleFill: ORANGE,
    headerFill: PANEL_GREY,
    releaseIntro:
      'This delivery order authorises release of cargo at the place of delivery upon collection of applicable charges.',
    partyMode: 'client_deliver',
    metaCols: 2,
    showTruckPanels: true,
    layoutTag: 'Format No. 10',
  },
  DELIVERY_ORDER_REPORT_FORMAT_13: {
    code: 'DELIVERY_ORDER_REPORT_FORMAT_13',
    formatNo: 13,
    title: 'DELIVERY ORDER — FORMAT 13',
    badge: 'SEA DO · FORMAT 13',
    titleFill: NAVY,
    headerFill: CYAN,
    releaseIntro:
      'Release cargo / containers as per the particulars below. Notify discrepancies before taking delivery.',
    partyMode: 'triple',
    metaCols: 2,
    showTruckPanels: true,
    layoutTag: 'Format No. 13',
  },
  DELIVERY_ORDER_REPORT_FORMAT_14: {
    code: 'DELIVERY_ORDER_REPORT_FORMAT_14',
    formatNo: 14,
    title: 'DELIVERY ORDER — FORMAT 14',
    badge: 'SEA DO · FORMAT 14',
    titleFill: PANEL_GREY,
    headerFill: ORANGE,
    releaseIntro:
      'Delivery Order Format-14 — cargo is to be delivered only against this document and settlement of dues.',
    partyMode: 'client_consignee',
    metaCols: 3,
    showTruckPanels: true,
    layoutTag: 'Format No. 14',
  },
};

export function resolveDoSeaBatchCode(code: string): DoSeaBatchCode | null {
  const key = code.trim().toUpperCase();
  if ((DO_SEA_BATCH_CODES as readonly string[]).includes(key)) {
    return key as DoSeaBatchCode;
  }
  return null;
}

export function isDeliveryOrderReportFormatSeaBatchCode(code: string): boolean {
  return resolveDoSeaBatchCode(code) != null;
}

export function resolveDoSeaBatchProfile(code: string): DoSeaFaceProfile | null {
  const key = resolveDoSeaBatchCode(code);
  return key ? PROFILES[key] : null;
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
  if (entityBound) {
    return [{ cells: CARGO_HEADERS.map(() => '') }];
  }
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
        "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
        '',
      ],
    },
  ];
}

/**
 * Portrait A4 dedicated faces for DO Report Format 3 / 8 / 9 / 10 / 13 / 14.
 */
export async function generateDeliveryOrderReportFormatSeaBatchPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const profile = resolveDoSeaBatchProfile(code);
  if (!profile) return null;

  const layout = getDeliveryOrderFormatUiLayout(profile.code) || getDeliveryOrderFormatUiLayout(code);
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
  const deliverTo = partyText(data.notifyLines, consignee, data.entityBound);

  const jobRef =
    pickField(data, demoGrid, [/Job Ref/i], data.invoiceNo || data.jobNumber || data.shipmentNumber) ||
    (!data.entityBound ? 'CEXP190150 / 29-JAN-19' : '');
  const shipmentRef =
    pickField(data, demoGrid, [/Shipment Ref/i], data.shipmentNumber) ||
    (!data.entityBound ? 'B/EXP/19/0254 / 23-JAN-19' : '');
  const hbl =
    pickField(data, demoGrid, [/HBL/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? 'PLMAAJEA00081 / 28-JAN-19' : '');
  const mbl =
    pickField(data, demoGrid, [/MBL/i], data.mawbNo) ||
    (!data.entityBound ? 'MBLCOPY87667888 / 28-JAN-19' : '');
  const beNo = pickField(data, demoGrid, [/B\/E|BOE/i], data.boeNo);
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
  const placeOfDelivery = pickField(
    data,
    demoGrid,
    [/Place of Delivery/i],
    data.placeOfDelivery,
  );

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

  // Badge
  {
    flow.ensure(14);
    const page = flow.page;
    const tw = measure(bold, profile.badge, 7);
    page.drawRectangle({
      x: MARGIN,
      y: flow.y - 12,
      width: Math.min(CONTENT_W, tw + 14),
      height: 12,
      color: PANEL_BLUE,
      borderColor: RULE,
      borderWidth: 0.4,
    });
    page.drawText(profile.badge, {
      x: MARGIN + 5,
      y: flow.y - 9,
      size: 7,
      font: bold,
      color: NAVY,
    });
    flow.consume(16);
  }

  // Title band
  {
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
      fill: profile.titleFill,
      ink,
      size: 12,
      bold,
      gapAfter: 3,
    });
  }

  // Release intro
  drawParagraph(flow, profile.releaseIntro, {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 10,
    color: INK,
    gap: 5,
  });

  // Parties
  {
    const labelW = (labels: string[]) =>
      Math.max(...labels.map((l) => measure(bold, `${l} :`, META))) + 2;
    const parties: Array<[string, string]> =
      profile.partyMode === 'triple'
        ? [
            ['Client', client],
            ['Consignee', consignee],
            ['Shipper', shipper],
          ]
        : profile.partyMode === 'client_consignee'
          ? [
              ['Client', client],
              ['Consignee', consignee],
            ]
          : profile.partyMode === 'consignee_shipper'
            ? [
                ['Consignee', consignee],
                ['Shipper', shipper],
              ]
            : [
                ['Client', client],
                ['Deliver To', deliverTo || consignee],
              ];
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
  }

  // Meta grid
  {
    const pairs: Array<[string, string]> = [
      ['Job Ref.', jobRef],
      ['Shipment Ref.', shipmentRef],
      ['B/E NO.', beNo],
      ['MBL No.', mbl],
      ['HBL No.', hbl],
      ['ETD', etd],
      ['ETA', eta],
      ['Carrier', carrier],
      ['Vessel / Voyage', vessel],
      ['Port of Loading', pol],
      ['Port of Discharge', pod],
      ['Place of Delivery', placeOfDelivery],
      [profile.code === 'DELIVERY_ORDER_REPORT_FORMAT_8' ? 'Layout' : 'Format No.', profile.layoutTag],
    ];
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
  }

  // Cargo table — growing wrap
  {
    const widths = CARGO_SHARES.map((s) => CONTENT_W * s);
    const rows = cargoRowsFromData(
      data,
      demo?.tableRows as string[][] | undefined,
      Boolean(data.entityBound),
    );
    const headerInk =
      profile.headerFill === CYAN ||
      profile.headerFill === PANEL_GREY ||
      profile.headerFill === FILL_GREY ||
      profile.headerFill === ORANGE
        ? INK
        : WHITE;
    const align: Align[] = ['l', 'l', 'r', 'r', 'r', 'r', 'l', 'l'];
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
        align,
      },
      [...CARGO_HEADERS],
      rows,
      fonts,
    );
    flow.consume(4);
  }

  // Terms
  {
    const terms =
      (!data.entityBound &&
        demo?.termsLines?.map((l) => scrubFresa(l)).filter(Boolean).join(' ')) ||
      'Kindly collect all dues before giving delivery. Discrepancy or damage must be notified before taking delivery. This delivery order is valid as per the master carrier delivery order validity.';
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

  // Truck / receive panels (variant)
  if (profile.showTruckPanels) {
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
  } else {
    flow.ensure(48);
    const page = flow.page;
    const top = flow.y;
    const boxH = 42;
    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: CONTENT_W,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    page.drawText('Authorised Signatory', {
      x: MARGIN + 4,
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
