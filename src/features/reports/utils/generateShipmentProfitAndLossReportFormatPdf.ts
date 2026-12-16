import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  FILL_GREY,
  INK,
  PANEL_BLUE,
  PANEL_GREY,
  PdfFlow,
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
  parseNum,
  resolveOrgBlock,
  scrubFresa,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const SHIPMENT_PROFIT_AND_LOSS_REPORT_FORMAT_CODE =
  'SHIPMENT_PROFIT_AND_LOSS_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 18;
const INSET = 10;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 3;
const FOOTER_H = 14;
const FLOOR = FOOTER_Y + FOOTER_H + 6;
const META = 6.5;
const BODY = 6.2;
const HDR = 5;
const LINE_H = 8;

export function isShipmentProfitAndLossReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === SHIPMENT_PROFIT_AND_LOSS_REPORT_FORMAT_CODE;
}

function t(v: string | undefined): string {
  return safePdfText(v || '', '').trim();
}

function withDate(value: string, date: string): string {
  if (!value) return date || '';
  if (!date) return value;
  return `${value} / ${date}`;
}

function vesselLine(src: InvoiceFormatPdfData): string {
  const v = t(src.vesselFlight);
  const voy = t(src.voyageNo);
  return v && voy && !v.includes(voy) ? `${v} / ${voy}` : v || voy;
}

function money(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const field = (key: string) =>
    scrubFresa(demo.fieldGrid?.find((f) => f.k.toLowerCase() === key.toLowerCase())?.v || '');
  return {
    ...data,
    shipperLines: data.shipperLines?.length
      ? data.shipperLines
      : demoLines(demo.partyLeft?.lines).length
        ? demoLines(demo.partyLeft?.lines)
        : [
            'OECL SHIPPING AND LOGISTICS PVT LTD',
            '2, ANGAPPA NAICKEN ST, MANNADY, GEORGE TOWN CHENNAI',
            'PHONE: 044 4560 5500',
          ],
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines).length
        ? demoLines(demo.partyMid?.lines)
        : ['TITAN INTERNATIONAL SHIPPING LLC', 'DUBAI UNITED ARAB EMIRATES'],
    notifyLines: data.notifyLines?.length
      ? data.notifyLines
      : demoLines(demo.partyNotify?.lines).length
        ? demoLines(demo.partyNotify?.lines)
        : ['TITAN INTERNATIONAL SHIPPING LLC', 'DUBAI UNITED ARAB EMIRATES'],
    shipmentNumber: data.shipmentNumber || field('Job / Shipment') || 'BDXBSFI180130',
    jobNumber: data.jobNumber || 'CCDXBSFI18000032',
    mawbNo: data.mawbNo || field('MBL No.') || '930000121',
    hblNo: data.hblNo || data.hawbNo || field('HBL No.') || 'MAA/JEA/1800003A',
    placeOfReceipt: data.placeOfReceipt || 'CHENNAI',
    pol: data.pol || data.portOfLoading || field('Port of Loading') || 'CHENNAI (EX MADRAS), INDIA',
    pod: data.pod || data.portOfDischarge || field('Port of Discharge') || 'JEBEL ALI, UAE',
    placeOfDelivery: data.placeOfDelivery || 'DUBAI',
    etd: data.etd || field('ETD') || '01-FEB-19',
    eta: data.eta || field('ETA') || '08-FEB-19',
    carrier: data.carrier || 'CMA CGM & ANL LLC',
    vesselFlight: data.vesselFlight || field('Vessel / Voyage') || 'EMMA MAERSK / E850',
    loadType: data.loadType || 'FCL',
    freightTermsNote: data.freightTermsNote || 'PREPAID',
    containerNo: data.containerNo || 'MAEU9876543',
    containerType: data.containerType || "20' STANDARD",
    pieces: data.pieces || '97',
    grossWeight: data.grossWeight || '23,000.000',
    measurement: data.measurement || '24.800',
    netWeight: data.netWeight || '21,000.000',
    commodity: data.commodity || 'STC: CLOTHES HS CODE: 9678900',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '17-NOV-18',
    lines: data.lines?.length
      ? data.lines
      : [
          { description: 'DELIVERY ORDER CHARGES', amount: '74.25' },
          { description: 'BL EXCHANGE FEE', amount: '74.25' },
          { description: 'TERMINAL HANDLING CHARGES', amount: '148.50' },
        ],
    tableHeaders: data.tableRows?.length ? data.tableHeaders : demo.tableHeaders,
    tableRows: data.tableRows?.length ? data.tableRows : demo.tableRows,
  };
}

type PlRow = {
  charge: string;
  rev: string;
  exp: string;
  gp: string;
  locRev: string;
  locExp: string;
  locGp: string;
};

function buildPlRows(src: InvoiceFormatPdfData): PlRow[] {
  if (src.tableRows?.length && src.tableHeaders?.some((h) => /Charge|Revenue/i.test(String(h)))) {
    return src.tableRows.map((row) => {
      const cells = row.map((c) => t(c));
      return {
        charge: cells[0] || '',
        rev: cells[1] || '',
        exp: cells[2] || '',
        gp: cells[3] || '',
        locRev: cells[4] || '',
        locExp: cells[5] || '',
        locGp: cells[6] || '',
      };
    });
  }
  if (src.lines?.length) {
    return src.lines.map((line, i) => {
      const rev = parseNum(line.amount);
      // Prefer expense from a paired field when present; else pin-like browse demo.
      const expRaw = t(line.taxAmount);
      const exp =
        expRaw !== ''
          ? parseNum(expRaw)
          : src.entityBound
            ? 0
            : i === 1
              ? 0
              : rev;
      const gp = rev - exp;
      const scale = src.entityBound ? 1 : 370 / 100;
      const lr = rev * scale;
      const le = exp * scale;
      return {
        charge: t(line.description),
        rev: money(rev),
        exp: money(exp),
        gp: money(gp),
        locRev: money(lr),
        locExp: money(le),
        locGp: money(lr - le),
      };
    });
  }
  if (src.entityBound) return [];
  return [
    {
      charge: 'DELIVERY ORDER CHARGES',
      rev: '74.25',
      exp: '74.25',
      gp: '0.00',
      locRev: '275.00',
      locExp: '275.00',
      locGp: '0.00',
    },
    {
      charge: 'BL EXCHANGE FEE',
      rev: '74.25',
      exp: '0.00',
      gp: '74.25',
      locRev: '275.00',
      locExp: '0.00',
      locGp: '275.00',
    },
    {
      charge: 'TERMINAL HANDLING CHARGES',
      rev: '148.50',
      exp: '148.50',
      gp: '0.00',
      locRev: '550.00',
      locExp: '550.00',
      locGp: '0.00',
    },
  ];
}

/**
 * Shipment Profit And Loss (sea) — portrait A4: letterhead, blue title band,
 * Client|Shipper + Consignee|Notify, meta, container strip, growing P&L charge
 * table with Net/Tax/Gross totals, sale/cost org amounts, KingFisher footer.
 */
export async function generateShipmentProfitAndLossReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isShipmentProfitAndLossReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(SHIPMENT_PROFIT_AND_LOSS_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const shipmentNo = t(src.shipmentNumber || src.jobNumber);
  const title = shipmentNo
    ? `SHIPMENT PROFIT AND LOSS / SHIPMENT NO - ${shipmentNo}`
    : 'SHIPMENT PROFIT AND LOSS';
  const shipDate = t(src.invoiceDate);
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);
  const note = t(src.freightTermsNote);
  const ppcc = /prepaid/i.test(note) ? 'PREPAID' : /collect/i.test(note) ? 'COLLECT' : note;

  const client = cleanLines(src.consigneeLines).join('\n');
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = client;
  const notify = cleanLines(src.notifyLines).join('\n') || 'SAME AS CONSIGNEE';

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 38,
    allowProductFallback: true,
  });

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'Shipment Profit And Loss', {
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
      top: PAGE_H - INSET - 6,
      logoMaxW: 90,
      logoMaxH: 38,
    }),
  );

  drawTitleBand(flow, {
    x: MARGIN,
    width: CONTENT_W,
    text: title,
    fill: ACCENT_BLUE,
    ink: WHITE,
    size: 10,
    bold,
    gapAfter: 5,
  });

  const labelW = (labels: string[]) =>
    Math.max(...labels.map((l) => measure(bold, `${l} :`, META))) + 2;

  drawPartyRow(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      size: META,
      lineH: LINE_H,
      padY: 2.5,
      fill: PANEL_BLUE,
      labelW: labelW(['Client', 'Shipper']),
      parties: [
        ['Client', client],
        ['Shipper', shipper],
      ],
    },
    fonts,
  );
  drawPartyRow(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      size: META,
      lineH: LINE_H,
      padY: 2.5,
      fill: FILL_GREY,
      labelW: labelW(['Consignee', 'Notify1']),
      parties: [
        ['Consignee', consignee],
        ['Notify1', notify],
      ],
    },
    fonts,
  );

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: LINE_H,
      padY: 2,
      fill: FILL_GREY,
      labelRight: false,
    },
    [
      ['Shipment No', withDate(shipmentNo, shipDate)],
      ['Job No', withDate(t(src.jobNumber), shipDate)],
      ['MBL No', withDate(t(src.mawbNo), '')],
      ['HBL No', withDate(t(src.hblNo || src.hawbNo), '')],
      ['Place of Receipt', t(src.placeOfReceipt)],
      ['Port of Receipt', pol],
      ['Port of Loading', pol],
      ['Port of Discharge', pod],
      ['Port of Final Destination', pod || t(src.placeOfDelivery)],
      ['Place of Delivery', t(src.placeOfDelivery)],
      ['ETD', t(src.etd)],
      ['ETA', t(src.eta)],
      ['Carrier', t(src.carrier)],
      ['Vessel / Voyage', vesselLine(src)],
      ['Service Type', t(src.loadType)],
      ['PP/CC', ppcc],
    ],
    fonts,
  );
  flow.consume(4);

  const ctrHeaders = [
    'Container',
    'Type',
    'Description',
    'No of Pcs',
    'Gross Weight',
    'Volume',
    'Volume Weight',
    'Net Weight',
  ];
  const ctrShares = [0.12, 0.1, 0.28, 0.08, 0.12, 0.1, 0.1, 0.1];
  drawTable(
    flow,
    {
      x: MARGIN,
      widths: ctrShares.map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: ACCENT_BLUE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 6.5,
      padX: 2,
      padY: 2,
      align: ['l', 'l', 'l', 'r', 'r', 'r', 'r', 'r'] as Align[],
    },
    ctrHeaders,
    [
      {
        cells: [
          t(src.containerNo),
          t(src.containerType),
          t(src.commodity),
          t(src.pieces),
          t(src.grossWeight),
          t(src.measurement),
          '',
          t(src.netWeight),
        ],
      },
    ],
    fonts,
  );
  flow.consume(4);

  const plRows = buildPlRows(src);
  const sum = (key: keyof PlRow) =>
    money(plRows.reduce((n, r) => n + parseNum(r[key]), 0));
  const plHeaders = [
    'Charge',
    'Revenue(USD)',
    'Expense(USD)',
    'GP(USD)',
    'Local P.Revenue',
    'Local P.Expense',
    'Local P.GP',
  ];
  const plShares = [0.28, 0.12, 0.12, 0.1, 0.13, 0.13, 0.12];
  const plTableRows: TableRow[] = plRows.map((r) => ({
    cells: [r.charge, r.rev, r.exp, r.gp, r.locRev, r.locExp, r.locGp],
  }));
  const netRev = sum('rev');
  const netExp = sum('exp');
  const netGp = sum('gp');
  const netLocRev = sum('locRev');
  const netLocExp = sum('locExp');
  const netLocGp = sum('locGp');
  const taxFactor = 0.05;
  plTableRows.push(
    {
      bold: true,
      cells: [
        'Net Profit :',
        netRev,
        netExp,
        netGp,
        netLocRev,
        netLocExp,
        netLocGp,
      ],
    },
    {
      cells: [
        'Tax :',
        money(parseNum(netRev) * taxFactor),
        money(parseNum(netExp) * taxFactor),
        money(parseNum(netGp) * taxFactor),
        money(parseNum(netLocRev) * taxFactor),
        money(parseNum(netLocExp) * taxFactor),
        money(parseNum(netLocGp) * taxFactor),
      ],
    },
    {
      bold: true,
      cells: [
        'Gross Profit :',
        money(parseNum(netRev) * (1 + taxFactor)),
        money(parseNum(netExp) * (1 + taxFactor)),
        money(parseNum(netGp) * (1 + taxFactor)),
        money(parseNum(netLocRev) * (1 + taxFactor)),
        money(parseNum(netLocExp) * (1 + taxFactor)),
        money(parseNum(netLocGp) * (1 + taxFactor)),
      ],
    },
  );

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: plShares.map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: ACCENT_BLUE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 6.2,
      padX: 1.5,
      padY: 1.8,
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'] as Align[],
    },
    plHeaders,
    plTableRows,
    fonts,
  );
  flow.consume(6);

  const saleOrg = cleanLines(src.consigneeLines)[0] || '';
  const costOrg = t(src.carrier);
  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: LINE_H,
      padY: 2,
      fill: PANEL_BLUE,
      labelRight: false,
    },
    [
      ['Sale Organization', saleOrg],
      ['Amount', netLocRev],
      ['Cost Organization', costOrg],
      ['Amount', netLocExp],
    ],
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
        mid: printedDate,
        right: `Powered by KingFisher Wings   Page ${i + 1} of ${total}`,
      },
    );
  });

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
