import { PDFDocument, StandardFonts } from 'pdf-lib';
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
  resolveOrgBlock,
  scrubFresa,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const SHIPPING_INSTRUCTION_REPORT_FORMAT_CODE = 'SHIPPING_INSTRUCTION_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 22;
const INSET = 12;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 16;
const FLOOR = FOOTER_Y + FOOTER_H + 8;
const META = 7;
const BODY = 6.8;
const HDR = 5.2;
const LINE_H = 9;

const NOTE_BLOCKS = [
  'Note:',
  'FOR AIR FREIGHT SHIPMENTS:\nA COPY OF THE COMMERCIAL INVOICE & PACKING LIST MUST BE ATTACHED TO THE AIRWAY BILL THAT ACCOMPANIES THE SHIPMENT.',
  'FOR OCEAN FREIGHT SHIPMENTS:\nPLEASE UTILIZE AN EXPRESS BILL OF LADING WHENEVER POSSIBLE, IF NOT, AFTER SHIPMENT HAS BEEN DISPATCHED, PROMPTLY COURIER A COPY OF THE COMMERCIAL INVOICE AND 2/3 ORIGINAL BILL OF LADING TO NOTIFY PARTY.',
  'PREPARATION OF COMMERCIAL INVOICE:\n1. INVOICE TO CONSIGNEE (ATTENTION OF PERSON THAT INITIATED THE SAMPLE)\n2. INDICATE COUNTRY OF ORIGIN OF THE GOODS .\n3. INDICATE "GOODS ARE FOR TESTING PURPOSE ONLY-FREE OF CHARGE-NO COMMERCIAL VALUE".\n4. DECLARE A NOMINAL VALUE FOR U.S CUSTOMS PURPOSE ONLY.\n5. WHEN MORE THAN ONE TYPE OF MATERIAL, INDICATE A WEIGHT AND VALUE FOR EACH.',
];

export function isShippingInstructionReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === SHIPPING_INSTRUCTION_REPORT_FORMAT_CODE;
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
    shipperLines: data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyLeft?.lines),
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines),
    notifyLines: data.notifyLines?.length ? data.notifyLines : demoLines(demo.partyNotify?.lines),
    jobNumber: data.jobNumber || field('Job / Shipment') || 'CCDXBSI18000060',
    shipmentNumber: data.shipmentNumber || field('Job / Shipment') || 'CCDXBSI18000060',
    mawbNo: data.mawbNo || field('MBL No.') || '98000001',
    hblNo: data.hblNo || data.hawbNo || field('HBL No.') || '50013805264',
    vesselFlight: data.vesselFlight || field('Vessel / Voyage') || 'MAERSK CHARLIE / V033',
    carrier: data.carrier || 'CMA CGM & ANL LLC',
    placeOfReceipt: data.placeOfReceipt || '',
    pol: data.pol || data.portOfLoading || field('Port of Loading') || 'CHENNAI (EX MADRAS), INDIA',
    pod: data.pod || data.portOfDischarge || field('Port of Discharge') || 'JEBEL ALI, UAE',
    placeOfDelivery: data.placeOfDelivery || field('Port of Discharge') || 'JEBEL ALI, UAE',
    etd: data.etd || field('ETD') || '17-NOV-18',
    eta: data.eta || field('ETA') || '23-NOV-18',
    loadType: data.loadType || field('Service Type') || 'LCL',
    freightTermsNote: data.freightTermsNote || 'PREPAID',
    pieces: data.pieces || field('No. of Packages') || '95',
    grossWeight: data.grossWeight || field('Gross Weight') || '24,000.000',
    measurement: data.measurement || field('Measurement') || '25.100',
    netWeight: data.netWeight || '',
    containerNo: data.containerNo || 'MAEU9876543',
    containerType: data.containerType || "20' STANDARD",
    sealNo: data.sealNo || 'SL001234',
    commodity: data.commodity || 'CONSOLE CONTAINER',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '23-NOV-18',
    tableHeaders: data.tableRows?.length ? data.tableHeaders : demo.tableHeaders,
    tableRows: data.tableRows?.length ? data.tableRows : demo.tableRows,
  };
}

function t(v: string | undefined): string {
  return safePdfText(v || '', '').trim();
}

function vesselLine(src: InvoiceFormatPdfData): string {
  const v = t(src.vesselFlight);
  const voy = t(src.voyageNo);
  return v && voy && !v.includes(voy) ? `${v} / ${voy}` : v || voy;
}

function withDate(value: string, date: string): string {
  if (!value) return date || '';
  if (!date) return value;
  return `${value} / ${date}`;
}

function cargoRows(src: InvoiceFormatPdfData): { rows: TableRow[]; totals: TableRow } {
  const packType = 'BUNDLE';
  if (src.tableRows?.length && src.tableHeaders?.length) {
    const headers = src.tableHeaders.map((h) => String(h || ''));
    const idx = (re: RegExp) => headers.findIndex((h) => re.test(h));
    const iCtr = idx(/container/i);
    const iType = idx(/type|size/i);
    const iSeal = idx(/seal/i);
    const iDesc = idx(/desc|goods|commodity/i);
    const iPcs = idx(/pkg|pcs|pieces|qty/i);
    const iVol = idx(/volume|cbm|meas/i);
    const iWt = idx(/gross|weight/i);
    const iNet = idx(/net/i);
    const rows = src.tableRows.map((row) => ({
      cells: [
        t(iCtr >= 0 ? row[iCtr] : ''),
        t(iType >= 0 ? row[iType] : ''),
        t(iSeal >= 0 ? row[iSeal] : src.sealNo),
        t(iDesc >= 0 ? row[iDesc] : src.commodity),
        t(iPcs >= 0 ? row[iPcs] : src.pieces),
        packType,
        t(iVol >= 0 ? row[iVol] : src.measurement),
        t(iNet >= 0 ? row[iNet] : src.netWeight),
        t(iWt >= 0 ? row[iWt] : src.grossWeight),
        '',
      ],
    }));
    const sumPcs = rows.reduce((n, r) => n + (Number(String(r.cells[4]).replace(/,/g, '')) || 0), 0);
    return {
      rows,
      totals: {
        bold: true,
        cells: [
          '',
          '',
          '',
          'Total',
          sumPcs ? String(sumPcs) : t(src.pieces),
          '',
          t(src.measurement),
          t(src.netWeight),
          t(src.grossWeight),
          '',
        ],
      },
    };
  }
  const row: TableRow = {
    cells: [
      t(src.containerNo),
      t(src.containerType),
      t(src.sealNo),
      t(src.commodity),
      t(src.pieces),
      packType,
      t(src.measurement),
      t(src.netWeight),
      t(src.grossWeight),
      '',
    ],
  };
  return {
    rows: [row],
    totals: {
      bold: true,
      cells: [
        '',
        '',
        '',
        'Total',
        t(src.pieces),
        '',
        t(src.measurement),
        t(src.netWeight),
        t(src.grossWeight),
        '',
      ],
    },
  };
}

/**
 * Shipping Instruction — portrait A4 matching the Fresa pin: letterhead,
 * blue `SHIPPING INSTRUCTION / JOB NO - {job}` band, growing Shipper|Consignee
 * and Notify|Agent rows, 2-col shipment meta, 10-col container table with
 * Total, full Note paragraphs (never truncated), KingFisher footer.
 */
export async function generateShippingInstructionReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isShippingInstructionReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(SHIPPING_INSTRUCTION_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const jobNo = t(src.jobNumber || src.shipmentNumber);
  const title = jobNo
    ? `SHIPPING INSTRUCTION / JOB NO - ${jobNo}`
    : 'SHIPPING INSTRUCTION';
  const shipDate = t(src.invoiceDate);
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);
  const delivery = t(src.placeOfDelivery) || pod;
  const note = t(src.freightTermsNote);
  const ppcc = /prepaid/i.test(note) ? 'PREPAID' : /collect/i.test(note) ? 'COLLECT' : note;

  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notifyRaw = cleanLines(src.notifyLines).join('\n');
  const notify =
    notifyRaw &&
    consignee &&
    notifyRaw.replace(/\s+/g, ' ').toLowerCase() === consignee.replace(/\s+/g, ' ').toLowerCase()
      ? 'SAME AS CONSIGNEE'
      : notifyRaw || 'SAME AS CONSIGNEE';
  const agent = cleanLines([
    org.company,
    ...org.address.split(/\r?\n/).slice(0, 2),
    org.phone ? `PHONE: ${org.phone}` : '',
  ]).join('\n');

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
      drawContinuationHeader(page, org, fonts, 'Shipping Instruction', {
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
    text: title,
    fill: ACCENT_BLUE,
    ink: WHITE,
    size: 11,
    bold,
    gapAfter: 6,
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
      padY: 3,
      fill: PANEL_BLUE,
      labelW: labelW(['Shipper', 'Consignee']),
      parties: [
        ['Shipper', shipper],
        ['Consignee', consignee],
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
      padY: 3,
      fill: FILL_GREY,
      labelW: labelW(['Notify Party', 'Agent']),
      parties: [
        ['Notify Party', notify],
        ['Agent', agent],
      ],
    },
    fonts,
  );

  const metaPairs: Array<[string, string]> = [
    ['Job No', withDate(jobNo, shipDate)],
    ['MBL No', withDate(t(src.mawbNo), '')],
    ['HBL No', withDate(t(src.hblNo || src.hawbNo), '')],
    ['Place of Receipt', t(src.placeOfReceipt)],
    ['Port of Loading', pol],
    ['Port of Discharge', pod],
    ['Port of Final Destination', delivery],
    ['Place of Delivery', delivery],
    ['ETD', t(src.etd)],
    ['ETA', t(src.eta)],
    ['Carrier', t(src.carrier)],
    ['Vessel / Voyage', vesselLine(src)],
    ['Service Type', t(src.loadType)],
    ['PP/CC', ppcc],
  ];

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
    metaPairs,
    fonts,
  );
  flow.consume(6);

  const cargoHeaders = [
    'Container',
    'Type',
    'Actual Seal',
    'Description',
    'Pkgs',
    'Pack Type',
    'Volume',
    'Net Weight',
    'Gross Weight',
    'Volume Weight',
  ];
  const shares = [0.12, 0.1, 0.1, 0.18, 0.07, 0.08, 0.08, 0.09, 0.1, 0.08];
  const widths = shares.map((s) => CONTENT_W * s);
  const { rows, totals } = cargoRows(src);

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
      lineH: LINE_H - 0.5,
      hdrLineH: 6.5,
      padX: 2,
      padY: 2.2,
      align: ['l', 'l', 'l', 'l', 'r', 'l', 'r', 'r', 'r', 'r'] as Align[],
    },
    cargoHeaders,
    [...rows, totals],
    fonts,
  );
  flow.consume(8);

  for (const block of NOTE_BLOCKS) {
    const [head, ...rest] = block.split('\n');
    drawParagraph(flow, head!, {
      font: bold,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      color: head === 'Note:' ? INK : MUTED,
      gap: rest.length ? 2 : 6,
    });
    for (const line of rest) {
      drawParagraph(flow, line, {
        font,
        size: BODY,
        x: MARGIN,
        width: CONTENT_W,
        lineH: LINE_H,
        color: MUTED,
        gap: 2,
      });
    }
    if (rest.length) flow.consume(4);
  }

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
