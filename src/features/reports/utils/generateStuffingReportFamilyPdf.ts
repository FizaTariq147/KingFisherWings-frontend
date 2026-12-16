import { PDFDocument, StandardFonts, rgb, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  FILL_GREY,
  INK,
  MUTED,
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
  type OrgBlock,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import type { EmbeddedPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';

export const STUFFING_REPORT_FORMAT_CODE = 'STUFFING_REPORT_FORMAT';
export const STUFFING_REPORT_JASPER_REPORT_FORMAT_CODE =
  'STUFFING_REPORT_JASPER_REPORT_FORMAT';

export type StuffingReportVariant = 'base' | 'jasper';

const NOTE =
  'Kindly send us your BL Draft immediately, to avoid penalty. Thanks for your Valuable booking, Assuring you the best of service at all times';

export function resolveStuffingReportVariant(code: string): StuffingReportVariant | null {
  const needle = code.trim().toUpperCase();
  if (!needle) return null;
  if (needle === STUFFING_REPORT_JASPER_REPORT_FORMAT_CODE) return 'jasper';
  if (needle === STUFFING_REPORT_FORMAT_CODE) return 'base';
  return null;
}

export function isStuffingReportFamilyCode(code: string): boolean {
  return resolveStuffingReportVariant(code) !== null;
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

function doNo(src: InvoiceFormatPdfData): string {
  return t((src as { doNumber?: string }).doNumber || src.referenceNo);
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
  variant: StuffingReportVariant,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const field = (key: string) =>
    scrubFresa(demo.fieldGrid?.find((f) => f.k.toLowerCase() === key.toLowerCase())?.v || '');
  return {
    ...data,
    shipperLines: data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyLeft?.lines),
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines),
    notifyLines: data.notifyLines?.length ? data.notifyLines : demoLines(demo.partyNotify?.lines),
    jobNumber: data.jobNumber || field('Job / Shipment') || 'CCDXBSI18000060',
    shipmentNumber: data.shipmentNumber || field('Job / Shipment') || 'CCDXBSI18000060',
    mawbNo: data.mawbNo || field('MBL No.') || '98000001',
    hblNo: data.hblNo || data.hawbNo || field('HBL No.') || '50013805264',
    referenceNo: data.referenceNo || (variant === 'base' ? '9878906' : data.referenceNo),
    vesselFlight: data.vesselFlight || field('Vessel / Voyage') || 'MAERSK CHARLIE / V033',
    carrier: data.carrier || 'CMA CGM & ANL LLC',
    placeOfReceipt: data.placeOfReceipt || 'CHENNAI',
    pol: data.pol || data.portOfLoading || field('Port of Loading') || 'CHENNAI (EX MADRAS), INDIA',
    pod: data.pod || data.portOfDischarge || field('Port of Discharge') || 'JEBEL ALI, UAE',
    placeOfDelivery: data.placeOfDelivery || 'JEBEL ALI, UAE',
    etd: data.etd || field('ETD') || '17-NOV-18',
    eta: data.eta || field('ETA') || '23-NOV-18',
    loadType: data.loadType || field('Service Type') || 'LCL',
    freightTermsNote: data.freightTermsNote || 'PREPAID',
    pieces: data.pieces || field('No. of Packages') || '95',
    grossWeight: data.grossWeight || field('Gross Weight') || '24,000.000',
    measurement: data.measurement || field('Measurement') || '25.100',
    containerNo: data.containerNo || 'MAEU9876543',
    containerType: data.containerType || "20' STANDARD",
    sealNo: data.sealNo || 'SL001234',
    commodity: data.commodity || 'STC: GENERAL CARGO FREIGHT PREPAID',
    marks: data.marks || 'NO MARKS',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '23-NOV-18',
    tableHeaders: data.tableRows?.length ? data.tableHeaders : demo.tableHeaders,
    tableRows: data.tableRows?.length ? data.tableRows : demo.tableRows,
  };
}

type StuffingLine = {
  containerNo: string;
  blNo: string;
  origin: string;
  dest: string;
  shipperConsigneeNotify: string;
  shipper: string;
  consignee: string;
  commodity: string;
  marks: string;
  pcs: string;
  volume: string;
  weight: string;
  remarks: string;
};

function partyBlock(prefix: string, lines: string[]): string {
  const body = lines.filter(Boolean).join('\n');
  if (!body) return '';
  return `(${prefix}) ${body}`;
}

function buildLines(src: InvoiceFormatPdfData): StuffingLine[] {
  if (src.tableRows?.length && src.tableHeaders?.length) {
    const headers = src.tableHeaders.map((h) => String(h || ''));
    const idx = (re: RegExp) => headers.findIndex((h) => re.test(h));
    const iCtr = idx(/container/i);
    const iBl = idx(/\bbl\b|hbl|hawb/i);
    const iOrigin = idx(/origin|pol/i);
    const iDest = idx(/dest|pod|delivery/i);
    const iParty = idx(/shipper|consignee|notify/i);
    const iDesc = idx(/desc|goods|commodity/i);
    const iMarks = idx(/marks/i);
    const iPcs = idx(/pkg|pcs|pieces|qty/i);
    const iVol = idx(/volume|cbm|meas/i);
    const iWt = idx(/weight|gross/i);
    const iRem = idx(/remark/i);
    return src.tableRows.map((row) => {
      const ctr = t(iCtr >= 0 ? row[iCtr] : src.containerNo);
      return {
        containerNo: ctr,
        blNo: t(iBl >= 0 ? row[iBl] : src.hblNo || src.hawbNo),
        origin: t(iOrigin >= 0 ? row[iOrigin] : src.pol || src.portOfLoading),
        dest: t(iDest >= 0 ? row[iDest] : src.pod || src.portOfDischarge),
        shipperConsigneeNotify:
          t(iParty >= 0 ? row[iParty] : '') ||
          [
            partyBlock('CO', cleanLines(src.consigneeLines)),
            partyBlock('SH', cleanLines(src.shipperLines)),
            partyBlock(
              'NT',
              cleanLines(src.notifyLines).length
                ? cleanLines(src.notifyLines)
                : ['SAME AS CONSIGNEE'],
            ),
          ]
            .filter(Boolean)
            .join('\n'),
        shipper:
          partyBlock('SH', cleanLines(src.shipperLines)) || cleanLines(src.shipperLines).join('\n'),
        consignee:
          partyBlock('CO', cleanLines(src.consigneeLines)) ||
          cleanLines(src.consigneeLines).join('\n'),
        commodity: t(iDesc >= 0 ? row[iDesc] : src.commodity),
        marks: t(iMarks >= 0 ? row[iMarks] : src.marks),
        pcs: t(iPcs >= 0 ? row[iPcs] : src.pieces),
        volume: t(iVol >= 0 ? row[iVol] : src.measurement),
        weight: t(iWt >= 0 ? row[iWt] : src.grossWeight),
        remarks: t(iRem >= 0 ? row[iRem] : ''),
      };
    });
  }

  if (!src.entityBound) {
    const ctr = t(src.containerNo) || 'MAEU9876543';
    const demoHouses: StuffingLine[] = [
      {
        containerNo: ctr,
        blNo: 'MAA/JEA/1800006',
        origin: 'INMAA',
        dest: 'AEJEA',
        commodity: 'STC: DUST TEA BAGS WITH COMFORT PACKING\nEXPRESS RELEASE\nFREIGHT PREPAID',
        marks: 'NO MARKS',
        pcs: '17',
        volume: '4.6',
        weight: '4500',
        remarks: '',
        shipper: '(SH) SHANSON LOGISTICS PVT LTD\nCHENNAI TAMIL NADU INDIA',
        consignee:
          '(CO) MOONSTAR LOGISTICS DUBAI LLC\nDUB UNITED ARAB EMIRATES\nMOBILE:971 50 3190752',
        shipperConsigneeNotify:
          '(CO) MOONSTAR LOGISTICS DUBAI LLC\nDUB UNITED ARAB EMIRATES\nMOBILE:971 50 3190752 EMAIL: user@moonstarshipping.com',
      },
      {
        containerNo: ctr,
        blNo: 'MAA/JEA/1800007',
        origin: 'INMAA',
        dest: 'BHBAH',
        commodity: 'STC: HEADPHONE FOR MOBILE WITH COVER AND SEAL\nFREIGHT PREPAID',
        marks: 'N/M',
        pcs: '12',
        volume: '2.9',
        weight: '2800',
        remarks: 'TRANSSHIPMENT DO',
        shipper: '(SH) KERRY INDEV LOGISTICS PVT LTD\nCHENNAI TAMILNADU INDIA',
        consignee: '(CO) TITAN INTERNATIONAL SHIPPING LLC\nDUBAI UNITED ARAB EMIRATES',
        shipperConsigneeNotify:
          '(CO) TITAN INTERNATIONAL SHIPPING LLC\nDUBAI UNITED ARAB EMIRATES\nEMAIL: titanuser@titanshipping.net',
      },
      {
        containerNo: ctr,
        blNo: 'MAA/JEA/1800008',
        origin: 'INMAA',
        dest: 'OMSOH',
        commodity: 'STC: NOTE BOOKS AND BROWN STATIONERY BAGS\nFREIGHT PREPAID',
        marks: 'BROWN BAGS CONTAINS 11-23',
        pcs: '15',
        volume: '3.3',
        weight: '3200',
        remarks: 'TRANSSHIPMENT DO',
        shipper: '(SH) CLARION SHIPPING SERVICES LLC\nDUBAI UNITED ARAB EMIRATES',
        consignee: '(CO) CLARION SHIPPING SERVICES LLC\nDUBAI UNITED ARAB EMIRATES',
        shipperConsigneeNotify:
          '(CO) CLARION SHIPPING SERVICES LLC\nPALCE TOWER 1, OFFICE 1802 AND 1803 DUBAI',
      },
    ];
    return demoHouses;
  }

  const shipper = cleanLines(src.shipperLines);
  const consignee = cleanLines(src.consigneeLines);
  const notify = cleanLines(src.notifyLines);
  return [
    {
      containerNo: t(src.containerNo),
      blNo: t(src.hblNo || src.hawbNo),
      origin: t(src.pol || src.portOfLoading),
      dest: t(src.pod || src.portOfDischarge),
      shipperConsigneeNotify: [
        partyBlock('SH', shipper),
        partyBlock('CO', consignee),
        partyBlock('NT', notify.length ? notify : ['SAME AS CONSIGNEE']),
      ]
        .filter(Boolean)
        .join('\n'),
      shipper: partyBlock('SH', shipper) || shipper.join('\n'),
      consignee: partyBlock('CO', consignee) || consignee.join('\n'),
      commodity: t(src.commodity),
      marks: t(src.marks) || 'N/M',
      pcs: t(src.pieces),
      volume: t(src.measurement),
      weight: t(src.grossWeight),
      remarks: t(src.remarks),
    },
  ];
}

function sumField(lines: StuffingLine[], key: 'pcs' | 'volume' | 'weight'): string {
  const n = lines.reduce((acc, row) => acc + parseNum(row[key]), 0);
  if (!n) return '';
  if (key === 'pcs') return String(Math.round(n));
  return n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 3 });
}

async function drawBasePortrait(
  pdf: PDFDocument,
  fonts: Fonts,
  logo: EmbeddedPdfLogo,
  src: InvoiceFormatPdfData,
  org: OrgBlock,
  printedBy: string,
  printedDate: string,
): Promise<Blob> {
  const PAGE_W = 595;
  const PAGE_H = 842;
  const MARGIN = 16;
  const INSET = 10;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const FOOTER_Y = INSET + 3;
  const FOOTER_H = 14;
  const FLOOR = FOOTER_Y + FOOTER_H + 6;
  const META = 6.5;
  const BODY = 6.2;
  const HDR = 5;
  const LINE_H = 8;

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'Stuffing Report', {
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
      logoMaxH: 36,
    }),
  );

  const jobNo = t(src.jobNumber || src.shipmentNumber);
  const title = jobNo ? `STUFFING REPORT / JOB NO - ${jobNo}` : 'STUFFING REPORT';
  drawTitleBand(flow, {
    x: MARGIN,
    width: CONTENT_W,
    text: title,
    fill: ACCENT_BLUE,
    ink: WHITE,
    size: 10,
    bold: fonts.bold,
    gapAfter: 5,
  });

  const client =
    cleanLines(src.consigneeLines).join('\n') || cleanLines(src.shipperLines).join('\n');
  const agent = cleanLines([
    org.company,
    ...org.address.split(/\r?\n/).slice(0, 2),
    org.phone ? `PHONE: ${org.phone}` : '',
  ]).join('\n');
  const labelW = (labels: string[]) =>
    Math.max(...labels.map((l) => measure(fonts.bold, `${l} :`, META))) + 2;

  drawPartyRow(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      size: META,
      lineH: LINE_H,
      padY: 2.5,
      fill: PANEL_BLUE,
      labelW: labelW(['Client', 'Agent']),
      parties: [
        ['Client', client],
        ['Agent', agent],
      ],
    },
    fonts,
  );

  const shipDate = t(src.invoiceDate);
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);
  const frNote = t(src.freightTermsNote);
  const ppcc = /prepaid/i.test(frNote) ? 'PREPAID' : /collect/i.test(frNote) ? 'COLLECT' : frNote;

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
      ['HBL No', withDate(t(src.hblNo || src.hawbNo), '')],
      ['D/O No', withDate(doNo(src), '')],
      ['Place of Receipt', t(src.placeOfReceipt)],
      ['Port of Loading', pol],
      ['Port of Discharge', pod],
      ['Port of Final Destination', t(src.placeOfDelivery) || pod],
      ['Place of Delivery', t(src.placeOfDelivery) || pod],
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

  const lines = buildLines(src);
  const headers = [
    'Container No',
    'BL No',
    'Origin',
    'Destination',
    'Shipper / Consignee / Notify',
    'Commodity Description',
    'Marks No',
    'No of Pcs',
    'Volume (CBM)',
    'Weight',
    'Remarks',
  ];
  const shares = [0.1, 0.1, 0.07, 0.08, 0.2, 0.16, 0.07, 0.05, 0.06, 0.06, 0.05];
  const widths = shares.map((s) => CONTENT_W * s);
  const rows: TableRow[] = lines.map((row) => ({
    cells: [
      row.containerNo,
      row.blNo,
      row.origin,
      row.dest,
      row.shipperConsigneeNotify,
      row.commodity,
      row.marks,
      row.pcs,
      row.volume,
      row.weight,
      row.remarks,
    ],
  }));
  rows.push({
    bold: true,
    cells: [
      '',
      '',
      '',
      '',
      '',
      '',
      'Total',
      sumField(lines, 'pcs') || t(src.pieces),
      sumField(lines, 'volume') || t(src.measurement),
      sumField(lines, 'weight') || t(src.grossWeight),
      '',
    ],
  });

  drawTable(
    flow,
    {
      x: MARGIN,
      widths,
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: ACCENT_BLUE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 6.2,
      padX: 1.5,
      padY: 2,
      align: ['l', 'l', 'l', 'l', 'l', 'l', 'l', 'r', 'r', 'r', 'l'] as Align[],
    },
    headers,
    rows,
    fonts,
  );
  flow.consume(6);

  drawParagraph(flow, `Remarks : ${t(src.remarks)}`, {
    font: fonts.font,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 8,
  });

  drawParagraph(flow, 'NOTE :', {
    font: fonts.bold,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });
  drawParagraph(flow, NOTE, {
    font: fonts.font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    color: MUTED,
    gap: 2,
  });

  const total = flow.pages.length;
  flow.pages.forEach((page: PDFPage, i) => {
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

async function drawJasperLandscape(
  pdf: PDFDocument,
  fonts: Fonts,
  logo: EmbeddedPdfLogo,
  src: InvoiceFormatPdfData,
  org: OrgBlock,
  printedBy: string,
  printedDate: string,
): Promise<Blob> {
  const PAGE_W = 842;
  const PAGE_H = 595;
  const MARGIN = 18;
  const INSET = 10;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const FOOTER_Y = INSET + 3;
  const FOOTER_H = 14;
  const FLOOR = FOOTER_Y + FOOTER_H + 6;
  const META = 6.5;
  const BODY = 6;
  const HDR = 5;
  const LINE_H = 7.8;

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'STUFFING REPORT', {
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
      logoMaxW: 95,
      logoMaxH: 34,
      companyMaxW: 320,
    }),
  );

  {
    const title = 'STUFFING REPORT';
    const size = 12;
    const h = size + 10;
    flow.ensure(h);
    const page = flow.page;
    const top = flow.y;
    page.drawRectangle({
      x: MARGIN,
      y: top - h,
      width: CONTENT_W,
      height: h,
      color: FILL_GREY,
    });
    page.drawText(title, {
      x: (PAGE_W - measure(fonts.bold, title, size)) / 2,
      y: top - 5 - size,
      size,
      font: fonts.bold,
      color: INK,
    });
    flow.consume(h + 4);
  }

  const jobNo = t(src.jobNumber || src.shipmentNumber);
  const shipDate = t(src.invoiceDate);
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);
  const frNote = t(src.freightTermsNote);
  const ppcc = /prepaid/i.test(frNote) ? 'PREPAID' : /collect/i.test(frNote) ? 'COLLECT' : frNote;
  const por = t(src.placeOfReceipt) || pol;
  const pof = t(src.placeOfDelivery) || pod;

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 3,
      size: META,
      lineH: LINE_H,
      padY: 2,
      fill: PANEL_BLUE,
      labelRight: false,
      labelW: 78,
    },
    [
      ['MBL No.', withDate(t(src.mawbNo), '')],
      ['Job No.', jobNo],
      ['POR', por],
      ['Vessel / Voyage', vesselLine(src)],
      ['Job Date', shipDate],
      ['POL', pol],
      ['Carrier', t(src.carrier)],
      ['ETD', t(src.etd)],
      ['POD', pod],
      ['PP/CC', ppcc],
      ['ETA', t(src.eta)],
      ['POF', pof],
    ],
    fonts,
  );
  flow.consume(4);

  {
    const ctr = t(src.containerNo);
    const type = t(src.containerType);
    const seal = t(src.sealNo);
    const left = ctr ? `Container No. : ${type ? `${ctr} / ${type}` : ctr}` : 'Container No. :';
    const right = seal ? `Seal No. : ${seal}` : 'Seal No. :';
    const h = META + 10;
    flow.ensure(h);
    const page = flow.page;
    const top = flow.y;
    page.drawRectangle({
      x: MARGIN,
      y: top - h,
      width: CONTENT_W,
      height: h,
      color: FILL_GREY,
      borderColor: rgb(0.7, 0.7, 0.7),
      borderWidth: 0.5,
    });
    page.drawText(left, {
      x: MARGIN + 6,
      y: top - META - 4,
      size: META,
      font: fonts.bold,
      color: INK,
    });
    const rw = measure(fonts.bold, right, META);
    page.drawText(right, {
      x: MARGIN + CONTENT_W - rw - 6,
      y: top - META - 4,
      size: META,
      font: fonts.bold,
      color: INK,
    });
    flow.consume(h + 4);
  }

  const lines = buildLines(src);
  const headers = [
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
  ];
  const shares = [0.09, 0.06, 0.06, 0.16, 0.16, 0.14, 0.08, 0.06, 0.07, 0.06, 0.06];
  const widths = shares.map((s) => CONTENT_W * s);
  const rows: TableRow[] = lines.map((row) => ({
    cells: [
      row.blNo,
      row.origin,
      row.dest,
      row.shipper || row.shipperConsigneeNotify,
      row.consignee,
      row.commodity,
      row.marks,
      row.pcs,
      row.weight,
      row.volume,
      row.remarks,
    ],
  }));
  rows.push({
    bold: true,
    cells: [
      '',
      '',
      '',
      '',
      '',
      '',
      'Total :',
      sumField(lines, 'pcs') || t(src.pieces),
      sumField(lines, 'weight') || t(src.grossWeight),
      sumField(lines, 'volume') || t(src.measurement),
      '',
    ],
  });

  drawTable(
    flow,
    {
      x: MARGIN,
      widths,
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: ACCENT_BLUE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 6,
      padX: 1.5,
      padY: 1.8,
      align: ['l', 'l', 'l', 'l', 'l', 'l', 'l', 'r', 'r', 'r', 'l'] as Align[],
    },
    headers,
    rows,
    fonts,
  );

  const total = flow.pages.length;
  flow.pages.forEach((page: PDFPage, i) => {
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

/**
 * Stuffing Report family:
 * - `STUFFING_REPORT_FORMAT` — portrait A4: Client|Agent, meta, growing
 *   Container/BL/parties/commodity table, NOTE, KingFisher footer.
 * - `STUFFING_REPORT_JASPER_REPORT_FORMAT` — landscape A4: 3-col meta,
 *   container/seal strip, Shipper|Consignee|commodity growing table.
 * Cells wrap and grow; nothing truncates or overlaps.
 */
export async function generateStuffingReportFamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveStuffingReportVariant(code);
  if (!variant) return null;

  const layoutCode =
    variant === 'jasper' ? STUFFING_REPORT_JASPER_REPORT_FORMAT_CODE : STUFFING_REPORT_FORMAT_CODE;
  const layout = getOtherReportsFormatUiLayout(layoutCode);
  const src = withDemo(data, layout?.demo, variant);
  const org = await resolveOrgBlock(data, options);
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: variant === 'jasper' ? 34 : 36,
    allowProductFallback: true,
  });

  if (variant === 'jasper') {
    return drawJasperLandscape(pdf, fonts, logo, src, org, printedBy, printedDate);
  }
  return drawBasePortrait(pdf, fonts, logo, src, org, printedBy, printedDate);
}
