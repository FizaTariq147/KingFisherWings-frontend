import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import type {
  PlacedText,
  ReferenceChromeLine,
  ReferenceChromeRect,
} from './drawReferenceForm';
import { stackLines } from './drawReferenceForm';

/** Air quotation. Reference: air-quotation-report-format.pdf, 594×842 pt, 1 page. */
export const AIR_QUOTATION_REFERENCE_CODE = 'AIR_QUOTATION_REPORT_FORMAT';
export const AIR_QUOTATION_REFERENCE_FILE = 'air-quotation-report-format.pdf';

/** Inner padding from the pin outer rule (~13.7) so content is not flush to the border. */
const PAD = 22;
const RIGHT = 572;
const FOOTER_TOP = 55;

/**
 * Pin texts are glyph-split (AIR/QUO/TA/TION, User/:, Powered/by/…). Face labels are
 * restamped as fields — do not redraw the soup.
 */
export function keepAirQuotationLabel(_text: string): boolean {
  return false;
}

export function skipAirQuotationFaceFill(_x: number, y: number, _w: number, h: number): boolean {
  // Title / footer chrome + pin charge grid (replaced by dynamic table).
  if (y >= 730 && y <= 780 && h < 45) return true;
  if (y < 55 && h < 25) return true;
  if (y >= 280 && y <= 470) return true;
  return false;
}

/** Pin outer frame is fragmented (side Vs miss the mid band) — we redraw a full box. */
const OUTER_LEFT = 13.1;
const OUTER_RIGHT = 572.9;
const OUTER_BOTTOM = 49.2;
const OUTER_TOP = 829.1;

export function skipAirQuotationFaceLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): boolean {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  const nearLeft = Math.abs(minX - OUTER_LEFT) < 2.5 && Math.abs(maxX - OUTER_LEFT) < 2.5;
  const nearRight = Math.abs(minX - OUTER_RIGHT) < 2.5 && Math.abs(maxX - OUTER_RIGHT) < 2.5;
  const nearTop = Math.abs(minY - OUTER_TOP) < 2.5 && Math.abs(maxY - OUTER_TOP) < 2.5;
  const nearBottom = Math.abs(minY - OUTER_BOTTOM) < 2.5 && Math.abs(maxY - OUTER_BOTTOM) < 2.5;
  if (nearLeft || nearRight || nearTop || nearBottom) return true;
  if (minY >= 730 && maxY <= 780) return true;
  // Pin charge / terms grid — rebuilt from live line count.
  if (minY >= 160 && maxY <= 470) return true;
  return false;
}

type ChargeLayout = {
  titleY: number;
  headerY: number;
  headerH: number;
  rowH: number;
  rowCount: number;
  firstRowY: number;
  tableBottom: number;
  totalY: number;
  termsTitleY: number;
};

function chargeLayout(lineCount: number): ChargeLayout {
  const titleY = 465;
  const headerH = 16;
  // Bottom edge of the cyan header fill (pdf y grows up).
  const headerY = titleY - 22;
  const termsBlock = 155;
  const avail = headerY - termsBlock - FOOTER_TOP;
  const rowCount = Math.max(lineCount, 0);
  const rowH =
    rowCount <= 0
      ? 14
      : Math.min(16, Math.max(10, Math.floor((avail - 24) / Math.max(rowCount, 1))));
  const bodyH = Math.max(rowCount, 1) * rowH;
  const firstRowY = headerY - rowH * 0.65;
  const tableBottom = headerY - bodyH;
  const totalY = tableBottom - 10;
  const termsTitleY = totalY - 24;
  return {
    titleY,
    headerY,
    headerH,
    rowH,
    rowCount,
    firstRowY,
    tableBottom,
    totalY,
    termsTitleY,
  };
}

/** Title band + footer + dynamic charges table chrome sized to live lines. */
export function airQuotationChrome(data: InvoiceFormatPdfData): {
  rects: ReferenceChromeRect[];
  lines: ReferenceChromeLine[];
} {
  const lines = data.lines || [];
  const layout = chargeLayout(lines.length);
  const tableLeft = PAD;
  const tableWidth = RIGHT - PAD;
  const tableTop = layout.headerY + layout.headerH;
  const tableHeight = tableTop - layout.tableBottom;

  const rects: ReferenceChromeRect[] = [
    // Complete page frame (pin outer Vs are gapped mid-page).
    {
      x: OUTER_LEFT,
      y: OUTER_BOTTOM,
      width: OUTER_RIGHT - OUTER_LEFT,
      height: OUTER_TOP - OUTER_BOTTOM,
      r: 101,
      g: 101,
      b: 101,
      stroke: true,
      strokeWidth: 1.2,
    },
    // Inset title band (padding inside outer border).
    { x: PAD - 6, y: 739.8, width: RIGHT - (PAD - 6), height: 38.5, r: 153, g: 214, b: 255 },
    // Colorful footer.
    { x: PAD - 6, y: 31.4, width: 197.9, height: 17.2, r: 14, g: 77, b: 149 },
    { x: 210.9, y: 31.4, width: 184.3, height: 17.2, r: 246, g: 162, b: 27 },
    { x: 395.2, y: 31.4, width: RIGHT - 395.2 + 6, height: 17.2, r: 222, g: 31, b: 37 },
    // Charges header fill (bottom at headerY).
    {
      x: tableLeft,
      y: layout.headerY,
      width: tableWidth,
      height: layout.headerH,
      r: 153,
      g: 214,
      b: 255,
    },
    // Charges outer box.
    {
      x: tableLeft,
      y: layout.tableBottom,
      width: tableWidth,
      height: tableHeight,
      r: 100,
      g: 100,
      b: 100,
      stroke: true,
      strokeWidth: 0.7,
    },
  ];

  const colXs = [tableLeft, 150, 200, 245, 300, 370, 450, RIGHT];
  const chromeLines: ReferenceChromeLine[] = [];
  // Header / body separator.
  chromeLines.push({
    x1: tableLeft,
    y1: layout.headerY,
    x2: RIGHT,
    y2: layout.headerY,
    width: 0.6,
  });
  // Row rules under the header.
  const rows = Math.max(layout.rowCount, 1);
  for (let i = 1; i <= rows; i += 1) {
    const y = layout.headerY - i * layout.rowH;
    chromeLines.push({ x1: tableLeft, y1: y, x2: RIGHT, y2: y, width: 0.4 });
  }
  // Column rules.
  for (const x of colXs.slice(1, -1)) {
    chromeLines.push({
      x1: x,
      y1: layout.tableBottom,
      x2: x,
      y2: tableTop,
      width: 0.5,
    });
  }

  return { rects, lines: chromeLines };
}

export function airQuotationFields(data: InvoiceFormatPdfData): PlacedText[] {
  const quoteNo = String(data.quotationNumber || data.invoiceNumber || '').trim();
  const title = quoteNo ? `AIR QUOTATION - ${quoteNo}` : 'AIR QUOTATION';
  const party = data.billToName
    ? [data.billToName, ...(data.consigneeLines || [])]
    : data.consigneeLines;
  const quoteMeta = [quoteNo, data.invoiceDate].filter(Boolean).join(' / ');
  const lines = data.lines || [];
  const layout = chargeLayout(lines.length);

  const chargeFields: PlacedText[] = [];
  const headers = [
    { text: 'Charge', x: PAD + 6 },
    { text: 'Unit', x: 155 },
    { text: 'Qty', x: 205 },
    { text: 'Curr', x: 250 },
    { text: 'Ex.Rate', x: 305 },
    { text: 'Amount/Unit', x: 375 },
    { text: 'Total Amount', x: 455 },
  ];
  for (const h of headers) {
    chargeFields.push({
      text: h.text,
      x: h.x,
      y: layout.headerY + 4,
      size: 7.5,
      bold: true,
    });
  }

  lines.forEach((line, index) => {
    const y = layout.firstRowY - index * layout.rowH;
    chargeFields.push(
      { text: line.description || '', x: PAD + 6, y, size: 7.5 },
      { text: line.qty || '', x: 205, y, size: 7.5 },
      { text: data.currencyCode || '', x: 250, y, size: 7.5 },
      { text: line.rate || '', x: 305, y, size: 7.5 },
      { text: line.amount || '', x: RIGHT - 8, y, size: 7.5, align: 'right' },
    );
  });

  const user =
    String(data.printedBy || data.companyEmail || '').trim() ||
    String(data.companyName || '').trim();
  const printed =
    String(data.printedDate || '').trim() ||
    new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  const footer: PlacedText[] = [
    {
      text: (user && !/fresa/i.test(user) ? `User : ${user}` : 'User :').slice(0, 48),
      x: PAD,
      y: 37.2,
      size: 6.5,
      color: 'white',
    },
  ];
  if (printed && !/fresa/i.test(printed)) {
    footer.push({ text: printed.slice(0, 40), x: 220, y: 37.2, size: 6.5, color: 'white' });
  }
  footer.push({
    text: 'Powered by KingFisher Wings',
    x: 410,
    y: 37.2,
    size: 6.5,
    color: 'white',
  });

  const terms = [
    '1. Rates Based On Prevailing Market Conditions. Any General Rate Increase Implemented By The Carriers At Time Of Shipment Will Be Applicable.',
    '2. Quote is Valid Only For Declared Dimensions And May Change If Actual Dimension Differ.',
    '3. Local Handling Charges Are Based On The Actual / Port / Government / Customs Tariff.',
    '4. Terms Are Applicable As Per Bill Of Lading / Air Way Bill.',
    '5. Exchange rate will be confirmed based on Airlines Invoice.',
  ];
  const termStep = Math.min(
    18,
    Math.max(12, Math.floor((layout.termsTitleY - 90) / (terms.length + 2))),
  );
  const termFields: PlacedText[] = terms.map((text, i) => ({
    text,
    x: PAD,
    y: layout.termsTitleY - 22 - i * termStep,
    size: 7.5,
  }));
  const thanksY = layout.termsTitleY - 22 - terms.length * termStep - 8;

  return [
    { text: title, x: 297, y: 755.3, size: 11.5, bold: true, align: 'center' },
    { text: 'To :', x: PAD, y: 727, size: 8 },
    ...stackLines(party, PAD, 718, 8, 9, 5),
    { text: 'Dear Sir,', x: PAD, y: 664.8, size: 8 },
    {
      text: 'While thanking you for giving us an opportunity to quote for you requirement. Please find',
      x: PAD,
      y: 647.1,
      size: 8,
    },
    {
      text: 'below our commercial proposal for your kind perusal.',
      x: PAD,
      y: 638,
      size: 8,
    },
    { text: 'Quotation No', x: PAD + 50, y: 624.7, size: 8 },
    { text: quoteMeta, x: PAD + 120, y: 624.7, size: 8 },
    { text: 'Quotation Validity', x: 336.2, y: 624.7, size: 8 },
    { text: data.validUntil || '', x: 430, y: 624.7, size: 8 },
    { text: 'Origin', x: PAD + 70, y: 614.5, size: 8 },
    { text: data.pol || '', x: PAD + 120, y: 614.5, size: 8 },
    { text: 'Final Destination', x: 340.2, y: 614.5, size: 8 },
    { text: data.pod || '', x: 430, y: 614.5, size: 8 },
    { text: 'Movement Type', x: PAD + 40, y: 604.4, size: 8 },
    { text: data.loadType || 'AIR', x: PAD + 120, y: 604.4, size: 8 },
    { text: 'PP/CC', x: 378.7, y: 604.4, size: 8 },
    { text: data.incoterm || '', x: 430, y: 604.4, size: 8 },
    { text: 'Transit Time', x: PAD + 50, y: 594.2, size: 8 },
    { text: 'Frequency', x: 363.6, y: 594.2, size: 8 },
    { text: 'Consignment Details', x: PAD, y: 571.5, size: 11.5, bold: true },
    { text: 'Description', x: PAD + 30, y: 548.2, size: 8 },
    { text: 'Pkgs', x: 200, y: 548.2, size: 8 },
    { text: 'Volume', x: 256.4, y: 548.2, size: 8 },
    { text: 'Net Weight', x: 315.6, y: 548.2, size: 8 },
    { text: 'Gross Weight', x: 401.5, y: 548.2, size: 8 },
    { text: 'Volume Weight', x: 498.8, y: 548.2, size: 8 },
    {
      text: data.commodity ? `STC: ${data.commodity}` : '',
      x: PAD,
      y: 537.2,
      size: 8,
    },
    { text: data.pieces || '', x: 190, y: 537.2, size: 8 },
    { text: data.measurement || '', x: 256, y: 537.2, size: 8 },
    { text: data.netWeight || '', x: 315, y: 537.2, size: 8 },
    { text: data.grossWeight || '', x: 401, y: 537.2, size: 8 },
    { text: 'Dimension Details', x: PAD, y: 512.2, size: 11.5, bold: true },
    { text: 'Charges', x: PAD, y: layout.titleY, size: 11.5, bold: true },
    ...chargeFields,
    { text: 'Total :', x: 400, y: layout.totalY, size: 8.5, bold: true },
    { text: data.total || '', x: RIGHT, y: layout.totalY, size: 8.5, align: 'right' },
    { text: 'Terms & Conditions', x: PAD, y: layout.termsTitleY, size: 11.5, bold: true },
    ...termFields,
    { text: 'Thanks & Regards', x: PAD, y: thanksY, size: 8 },
    { text: 'Sales Team', x: PAD, y: thanksY - 10, size: 8 },
    { text: '1/1', x: RIGHT, y: 17.2, size: 8, align: 'right' },
    ...footer,
  ];
}
