import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getSeaDocsExtraFormatUiLayout } from '../data/seaDocsExtraFormatUiLayouts';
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

export const JOB_HOUSES_RECORD_LIST_REPORT_FORMAT = 'JOB_HOUSES_RECORD_LIST_REPORT_FORMAT';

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

export function isJobHousesRecordListCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === JOB_HOUSES_RECORD_LIST_REPORT_FORMAT) return true;
  if (needle === 'JOB_HOUSE_RECORD_LIST_REPORT_FORMAT') return true;
  // Hidden catalogue dupe — still Generate via the dedicated list face.
  if (needle === 'JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1') return true;
  return false;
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

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const field = (key: string) =>
    scrubFresa(demo.fieldGrid?.find((f) => f.k.toLowerCase() === key.toLowerCase())?.v || '');
  const hasHouses = Boolean(data.tableRows?.length);
  return {
    ...data,
    shipperLines: data.shipperLines?.length
      ? data.shipperLines
      : demoLines(demo.partyLeft?.lines).length
        ? demoLines(demo.partyLeft?.lines)
        : ['ORIGIN SHIPPER LLC', 'DUBAI UNITED ARAB EMIRATES'],
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines).length
        ? demoLines(demo.partyMid?.lines)
        : ['TEAM SHIPPING CO LLC', 'DUBAI'],
    notifyLines: data.notifyLines?.length ? data.notifyLines : ['SAME AS CONSIGNEE'],
    jobNumber: data.jobNumber || field('Job / Shipment') || 'CCDXBSI18000060',
    mawbNo: data.mawbNo || field('MBL No.') || '98000001',
    hblNo: data.hblNo || data.hawbNo || 'PLMAAJEA00080',
    pol: data.pol || data.portOfLoading || field('Port of Loading') || 'CHENNAI (EX MADRAS), INDIA',
    pod: data.pod || data.portOfDischarge || field('Port of Discharge') || 'JEBEL ALI, UAE',
    etd: data.etd || field('ETD') || '17-NOV-18',
    eta: data.eta || field('ETA') || '23-NOV-18',
    carrier: data.carrier || 'CMA CGM & ANL LLC',
    vesselFlight: data.vesselFlight || field('Vessel / Voyage') || 'MAERSK CHARLIE / V033',
    containerNo: data.containerNo || 'MAEU9876543',
    containerType: data.containerType || "20' STANDARD",
    freightTermsNote: data.freightTermsNote || 'PREPAID',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '23-NOV-18',
    tableHeaders: hasHouses
      ? data.tableHeaders
      : demo.tableHeaders || [
          'House B/L',
          'PP/CC',
          'POF',
          'Forwarder / Shipper',
          'Notify / Consignee',
          'No of Pcs',
          'G.Weight',
          'Volume',
          'Chargeable Unit',
        ],
    tableRows: hasHouses
      ? data.tableRows
      : demo.tableRows?.length
        ? demo.tableRows
        : [
            [
              'PLMAAJEA00080',
              'PREPAID',
              'AEJEA',
              'SHANSON LOGISTICS PVT LTD',
              'SAME AS CONSIGNEE',
              '17',
              '4,500.000',
              '4.600',
              '4.600',
            ],
            [
              'MAA/JEA/1800007',
              'PREPAID',
              'BHBAH',
              'KERRY INDEV LOGISTICS PVT LTD',
              'SAME AS CONSIGNEE',
              '12',
              '2,800.000',
              '2.900',
              '2.900',
            ],
          ],
  };
}

function houseRows(src: InvoiceFormatPdfData): { rows: TableRow[]; totals: string[] } {
  const headers = (src.tableHeaders || []).map((h) => String(h || ''));
  const idx = (re: RegExp) => headers.findIndex((h) => re.test(h));
  const iHbl = idx(/house|hbl|b\/?l/i);
  const iPp = idx(/pp|cc|freight/i);
  const iPof = idx(/pof|dest/i);
  const iFwd = idx(/forwarder|shipper/i);
  const iNotify = idx(/notify|consignee/i);
  const iPcs = idx(/pkg|pcs|pieces|qty/i);
  const iWt = idx(/weight|gross/i);
  const iVol = idx(/volume|cbm|meas/i);
  const iChg = idx(/chargeable/i);

  const rows: TableRow[] = (src.tableRows || []).map((row) => {
    const cell = (i: number, fallback = '') => t(i >= 0 ? row[i] : fallback);
    return {
      cells: [
        cell(iHbl, t(src.hblNo)),
        cell(iPp, t(src.freightTermsNote) || 'PREPAID'),
        cell(iPof),
        cell(iFwd, cleanLines(src.shipperLines)[0] || ''),
        cell(iNotify, 'SAME AS CONSIGNEE'),
        cell(iPcs, t(src.pieces)),
        cell(iWt, t(src.grossWeight)),
        cell(iVol, t(src.measurement)),
        cell(iChg, cell(iVol, t(src.measurement))),
      ],
    };
  });

  if (!rows.length && src.entityBound) {
    rows.push({
      cells: [
        t(src.hblNo || src.hawbNo),
        t(src.freightTermsNote) || 'PREPAID',
        '',
        cleanLines(src.shipperLines)[0] || '',
        cleanLines(src.consigneeLines)[0] || 'SAME AS CONSIGNEE',
        t(src.pieces),
        t(src.grossWeight),
        t(src.measurement),
        t(src.measurement),
      ],
    });
  }

  const sumAt = (col: number) => {
    const n = rows.reduce((acc, r) => acc + parseNum(r.cells[col]), 0);
    if (!n) return '';
    return col === 5
      ? String(Math.round(n))
      : n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  };

  return {
    rows,
    totals: ['', '', '', '', '', sumAt(5), sumAt(6), sumAt(7), sumAt(8)],
  };
}

/**
 * Job Houses / Record List — portrait A4 on catalogDynamicFaceKit: letterhead,
 * blue JOB HOUSES / RECORD LIST / JOB NO band, Shipper|Consignee + Origin
 * Agent|Notify, meta + container strip, growing house table (no truncate),
 * totals, KingFisher footer.
 */
export async function generateJobHousesRecordListPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isJobHousesRecordListCode(code)) return null;

  const layout =
    getSeaDocsExtraFormatUiLayout(code) ||
    getSeaDocsExtraFormatUiLayout(JOB_HOUSES_RECORD_LIST_REPORT_FORMAT) ||
    getOtherReportsFormatUiLayout(JOB_HOUSES_RECORD_LIST_REPORT_FORMAT);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const jobNo = t(src.jobNumber || src.shipmentNumber);
  const title = jobNo
    ? `JOB HOUSES / RECORD LIST / JOB NO - ${jobNo}`
    : 'JOB HOUSES / RECORD LIST';
  const shipDate = t(src.invoiceDate);
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);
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
      drawContinuationHeader(page, org, fonts, 'Job Houses / Record List', {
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
      labelW: labelW(['Shipper', 'Consignee']),
      parties: [
        ['Shipper', cleanLines(src.shipperLines).join('\n')],
        ['Consignee', cleanLines(src.consigneeLines).join('\n')],
      ],
    },
    fonts,
  );

  const originAgent = cleanLines([
    org.company,
    ...org.address.split(/\r?\n/).slice(0, 2),
    org.phone ? `PHONE: ${org.phone}` : '',
  ]).join('\n');
  const notify =
    cleanLines(src.notifyLines).join('\n') ||
    (cleanLines(src.consigneeLines).length ? 'SAME AS CONSIGNEE' : '');

  drawPartyRow(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      size: META,
      lineH: LINE_H,
      padY: 2.5,
      fill: FILL_GREY,
      labelW: labelW(['Origin Agent', 'Notify1']),
      parties: [
        ['Origin Agent', originAgent],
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
      ['Job No', withDate(jobNo, shipDate)],
      ['MBL No', withDate(t(src.mawbNo), '')],
      ['Departure Date', t(src.etd)],
      ['Arrival Date', t(src.eta)],
      ['Carrier', t(src.carrier)],
      ['Vessel / Voyage', vesselLine(src)],
      ['Agent Name', org.company],
      ['Port of Loading', pol],
      ['Carrier Agent', ''],
      ['Port of Discharge', pod],
    ],
    fonts,
  );
  flow.consume(3);

  const ctr = t(src.containerNo);
  const type = t(src.containerType);
  if (ctr || type) {
    drawParagraph(flow, `Container ${ctr}${type ? ` ${type}` : ''}`.trim(), {
      font: bold,
      size: META,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      gap: 3,
    });
  }

  const { rows, totals } = houseRows(src);
  const headers = [
    'House B/L',
    'PP/CC',
    'POF',
    'Forwarder / Shipper',
    'Notify / Consignee',
    'No of Pcs',
    'G.Weight',
    'Volume',
    'Chargeable Unit',
  ];
  const shares = [0.12, 0.08, 0.07, 0.18, 0.16, 0.08, 0.11, 0.1, 0.1];
  const tableRows: TableRow[] = [
    ...rows,
    {
      bold: true,
      cells: ['', '', '', '', 'Total:', totals[5] || '', totals[6] || '', totals[7] || '', totals[8] || ''],
    },
  ];

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: shares.map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: ACCENT_BLUE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 6.2,
      padX: 1.5,
      padY: 1.8,
      align: ['l', 'l', 'l', 'l', 'l', 'r', 'r', 'r', 'r'] as Align[],
    },
    headers,
    tableRows,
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
