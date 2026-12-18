import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  FILL_GREY,
  INK,
  NAVY,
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

export const PROOF_OF_DELIVERY_REPORT_FORMAT_CODE = 'PROOF_OF_DELIVERY_REPORT_FORMAT';
/** Catalogue: FG Proof Of Delivery / HBL PLMAAJEA00081 — same dynamic face. */
export const FG_PROOF_OF_DELIVERY_CODE = 'FG_PROOF_OF_DELIVERY';
/** Catalogue-hidden RPM pins that share this face. */
export const PROOF_OF_DELIVERY_RPM_REF_275_CODE = 'PROOF_OF_DELIVERY_RPM_REF_275';
export const PROOF_OF_DELIVERY_RPM_SAMPLE_CODE = 'PROOF_OF_DELIVERY_RPM_SAMPLE';
export const FG_PROOF_OF_DELIVERY_RPM_REF_847_CODE = 'FG_PROOF_OF_DELIVERY_RPM_REF_847';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 24;
const INSET = 12;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 16;
const FLOOR = FOOTER_Y + FOOTER_H + 8;
const META = 7;
const BODY = 7;
const HDR = 5.8;
const LINE_H = 9;
const LABEL = 6;

export function isProofOfDeliveryReportFormatCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  return (
    needle === PROOF_OF_DELIVERY_REPORT_FORMAT_CODE ||
    needle === FG_PROOF_OF_DELIVERY_CODE ||
    needle === PROOF_OF_DELIVERY_RPM_REF_275_CODE ||
    needle === PROOF_OF_DELIVERY_RPM_SAMPLE_CODE ||
    needle === FG_PROOF_OF_DELIVERY_RPM_REF_847_CODE
  );
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const client = data.consigneeLines?.length
    ? data.consigneeLines
    : demoLines(demo.partyLeft?.lines).length
      ? demoLines(demo.partyLeft?.lines)
      : [
          'BABU SECTOR PTLTD',
          '760/14 RS CENTER ADYAR, NEAR RIVER ROAD SIGNAL',
          'CHENNAI TAMILNADU INDIA',
        ];
  const shipper = data.shipperLines?.length
    ? data.shipperLines
    : demoLines(demo.partyMid?.lines).length
      ? demoLines(demo.partyMid?.lines)
      : ['AL JUNAID FISHES TOOLS', 'BLOCK 216 BUILDING 3015 SHOP NO 54', 'ROAD 1655 KUWAIT'];
  return {
    ...data,
    consigneeLines: client,
    shipperLines: shipper,
    notifyLines: data.notifyLines?.length ? data.notifyLines : client,
    jobNumber: data.jobNumber || 'CSI190007',
    mawbNo: data.mawbNo || 'MAEU9812678888',
    hblNo: data.hblNo || data.hawbNo || 'B/SI/19/0038',
    boeNo: data.boeNo || 'BOE987777',
    etd: data.etd || '01-FEB-19',
    eta: data.eta || '10-FEB-19',
    carrier: data.carrier || 'SAFMARINE',
    vesselFlight: data.vesselFlight || 'MSC MARINA',
    voyageNo: data.voyageNo || '982W',
    pol: data.pol || data.portOfLoading || 'JEBEL ALI, UNITED ARAB EMIRATES',
    pod: data.pod || data.portOfDischarge || 'CHENNAI (EX MADRAS), INDIA',
    placeOfDelivery: data.placeOfDelivery || 'CHENNAI',
    containerNo: data.containerNo || 'TTNU1982735',
    containerType: data.containerType || "20' DC",
    pieces: data.pieces || '28.00',
    measurement: data.measurement || '9.23',
    netWeight: data.netWeight || '8,502.00',
    grossWeight: data.grossWeight || '8,790.00',
    commodity:
      data.commodity ||
      "STC: FISHING NET PARTS WITH PROPELLER\nFREIGHT PREPAID\nALL CHARGES ARE CONSIGNEE'S ACCOUNT",
    remarks: data.remarks || 'BOXES WITH BROWN SHADE',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '10-FEB-19',
  };
}

/**
 * Proof Of Delivery — portrait A4 matching pin: org letterhead, blue
 * `PROOF OF DELIVERY / HBL NO - {hbl}` band, Client|Notify, Consignee|Shipper,
 * Deliver To, 2-col meta, growing container/description table, Remarks +
 * Delivered By | Received By, KingFisher footer. Nothing truncates or overlaps.
 */
export async function generateProofOfDeliveryReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isProofOfDeliveryReportFormatCode(code)) return null;

  const layout = getDeliveryOrderFormatUiLayout(PROOF_OF_DELIVERY_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const hbl = t(src.hblNo || src.hawbNo);
  const title = hbl ? `PROOF OF DELIVERY / HBL NO - ${hbl}` : 'PROOF OF DELIVERY';
  const vessel = (() => {
    const v = t(src.vesselFlight);
    const voy = t(src.voyageNo);
    return v && voy && !v.includes(voy) ? `${v} / ${voy}` : v || voy;
  })();
  const client = cleanLines(src.consigneeLines).join('\n');
  const shipper = cleanLines(src.shipperLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n') || client;
  const deliverTo = client;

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
      drawContinuationHeader(page, org, fonts, 'Proof of Delivery', {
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
    gapAfter: 4,
  });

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

  partyRow([
    ['Client', client],
    ['Notify', notify],
  ]);
  partyRow([
    ['Consignee', client],
    ['Shipper', shipper],
  ]);
  partyRow([['Deliver To', deliverTo]]);

  const jobDate = t(src.invoiceDate);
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
      ['Job Ref.', `${t(src.jobNumber)}${jobDate ? ` / ${jobDate}` : ''}`],
      ['B/E NO.', t(src.boeNo)],
      ['MBL No.', t(src.mawbNo)],
      ['HBL No.', hbl],
      ['ETD', t(src.etd)],
      ['ETA', t(src.eta)],
      ['Carrier', t(src.carrier)],
      ['Vessel / Voyage', vessel],
      ['Port of Loading', t(src.pol || src.portOfLoading)],
      ['Port of Discharge', t(src.pod || src.portOfDischarge)],
      ['Port of Final Destination', t(src.pod || src.portOfDischarge)],
      ['Place of Delivery', t(src.placeOfDelivery)],
    ],
    fonts,
  );
  flow.consume(4);

  const headers = [
    'Container',
    'Type',
    'Pkgs',
    'Volume',
    'Net Weight',
    'Gross Weight',
    'Description',
    'Remarks',
  ];
  const shares = [0.12, 0.08, 0.08, 0.08, 0.1, 0.1, 0.3, 0.14];
  const widths = shares.map((s) => CONTENT_W * s);
  // One table row per container identity (deduped) — never repeat the same number.
  const containerIds = [
    ...new Set(
      t(src.containerNo)
        .replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '')
        .split(/[,;/|]+/)
        .map((p) => t(p))
        .filter(Boolean),
    ),
  ];
  const cargoRows: TableRow[] = (containerIds.length ? containerIds : ['']).map(
    (containerId, i) => ({
      cells: [
        containerId,
        i === 0 ? t(src.containerType) : '',
        i === 0 ? t(src.pieces) : '',
        i === 0 ? t(src.measurement) : '',
        i === 0 ? t(src.netWeight) : '',
        i === 0 ? t(src.grossWeight) : '',
        i === 0 ? t(src.commodity) : '',
        i === 0 ? 'NIL' : '',
      ],
    }),
  );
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
      align: ['l', 'l', 'c', 'r', 'r', 'r', 'l', 'l'] as Align[],
    },
    headers,
    cargoRows,
    fonts,
  );
  flow.consume(6);

  // Remarks | Received
  flow.ensure(110);
  {
    const page = flow.page;
    const top = flow.y;
    const leftW = CONTENT_W * 0.52;
    const rightW = CONTENT_W - leftW;
    const boxH = 100;

    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: leftW,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.6,
    });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - boxH,
      width: rightW,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.6,
    });

    page.drawText('Remarks', {
      x: MARGIN + 3,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    wrapLines(font, t(src.remarks), BODY, leftW - 8).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + 3,
        y: top - LABEL - 6 - BODY - i * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });

    const delivered = [
      'Delivered By                        :',
      'Truck No                            :',
      'Driver name                         :',
      'Truck Out Date                      :',
      'Delivery Date                       :',
    ];
    delivered.forEach((lab, i) => {
      page.drawText(lab, {
        x: MARGIN + 3,
        y: top - 48 - i * 10,
        size: BODY - 0.5,
        font,
        color: INK,
      });
    });

    page.drawText('Received the above goods in good condition', {
      x: MARGIN + leftW + 3,
      y: top - LABEL - 1,
      size: LABEL - 0.3,
      font: bold,
      color: NAVY,
    });
    const recv = [
      'Received By                  :',
      'Name                         :',
      'Sign & Seal                  :',
      'Mobile No                    :',
      'Date                         :',
    ];
    recv.forEach((lab, i) => {
      page.drawText(lab, {
        x: MARGIN + leftW + 3,
        y: top - 28 - i * 12,
        size: BODY,
        font,
        color: INK,
      });
    });

    flow.consume(boxH + 2);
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
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
