import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const DELIVERY_ORDER_FORMAT_1_CODE = 'DELIVERY_ORDER_REPORT_FORMAT_1';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN_X = 28;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const PANEL = rgb(235 / 255, 240 / 255, 244 / 255);
const CYAN_BORDER = rgb(34 / 255, 134 / 255, 200 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.28, 0.28, 0.28);
const RULE = rgb(0.15, 0.15, 0.15);
const WHITE = rgb(1, 1, 1);
const ELLIPSIS = '...';
const BODY = 7;
const META = 7.5;
const HDR = 6;
const LINE_H = 9;
const PAD_X = 2;
const PAD_Y = 3;
const MAX_LINES = 12;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;
const TITLE_SIZE = 13;
const PAGE_BOTTOM = 36;

const CARGO_HEADERS = [
  'CONTAINER',
  'TYPE',
  'PKGS',
  'VOLUME',
  'NET WEIGHT',
  'GROSS WEIGHT',
  'DESCRIPTION',
  'REMARKS',
] as const;
const CARGO_SHARES = [0.12, 0.08, 0.07, 0.09, 0.12, 0.12, 0.26, 0.14] as const;

export function isDeliveryOrderFormat1Code(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === DELIVERY_ORDER_FORMAT_1_CODE) return true;
  // Do not steal Format-10+, SEA Format-1, Air, etc.
  if (needle.includes('FORMAT_1') && needle !== DELIVERY_ORDER_FORMAT_1_CODE) {
    if (/FORMAT_1\d|FORMAT_1[1-9]|SEA_FORMAT_1|AIR_FORMAT_1|NOTE_FORMAT_1/i.test(needle)) {
      return false;
    }
  }
  if (/^DELIVERY_ORDER_REPORT_FORMAT_\d+$/.test(needle) && needle !== DELIVERY_ORDER_FORMAT_1_CODE) {
    return false;
  }
  return false;
}

function measure(font: PDFFont, text: string, size: number): number {
  if (!text) return 0;
  return font.widthOfTextAtSize(text, size);
}

function truncateToWidth(font: PDFFont, text: string, size: number, maxWidth: number): string {
  if (!text || maxWidth <= 0) return '';
  if (measure(font, text, size) <= maxWidth) return text;
  let out = text;
  while (out.length > 0 && measure(font, `${out}${ELLIPSIS}`, size) > maxWidth) {
    out = out.slice(0, -1);
  }
  return out ? `${out}${ELLIPSIS}` : '';
}

function wrapText(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
  maxLines = MAX_LINES,
): string[] {
  const raw = safePdfText(text, '').replace(/\r\n/g, '\n').trim();
  if (!raw || maxWidth <= 0 || maxLines <= 0) return [];
  const lines: string[] = [];
  const pushWrapped = (cleaned: string) => {
    if (!cleaned) return;
    if (measure(font, cleaned, size) <= maxWidth) {
      if (lines.length < maxLines) lines.push(cleaned);
      return;
    }
    const words = cleaned.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (lines.length >= maxLines) break;
      const next = current ? `${current} ${word}` : word;
      if (measure(font, next, size) <= maxWidth) {
        current = next;
        continue;
      }
      if (current) {
        lines.push(current);
        current = '';
        if (lines.length >= maxLines) break;
      }
      if (measure(font, word, size) <= maxWidth) {
        current = word;
      } else {
        let rest = word;
        while (rest && lines.length < maxLines) {
          let take = rest.length;
          while (take > 1 && measure(font, rest.slice(0, take), size) > maxWidth) take -= 1;
          const piece = rest.slice(0, take);
          if (!piece) break;
          lines.push(piece);
          rest = rest.slice(take);
        }
        current = '';
      }
    }
    if (current && lines.length < maxLines) lines.push(current);
  };
  for (const para of raw.split('\n')) {
    if (lines.length >= maxLines) break;
    pushWrapped(para.replace(/\s+/g, ' ').trim());
  }
  return lines;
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
      const v = safePdfText(row.v || '', '').trim();
      if (v) return v;
    }
  }
  return '';
}

function partyBlock(
  lines: string[] | undefined,
  fallback: string,
  entityBound: boolean | undefined,
): string {
  const joined = (lines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean).join('\n');
  if (joined) return joined;
  return entityBound ? '' : fallback;
}

function drawTableGrid(
  page: PDFPage,
  x: number,
  top: number,
  width: number,
  heights: number[],
  colWidths: number[],
) {
  const totalH = heights.reduce((a, b) => a + b, 0);
  const bottom = top - totalH;
  page.drawRectangle({
    x,
    y: bottom,
    width,
    height: totalH,
    borderColor: RULE,
    borderWidth: 0.7,
  });
  let cy = top;
  for (let r = 0; r < heights.length - 1; r++) {
    cy -= heights[r]!;
    page.drawLine({
      start: { x, y: cy },
      end: { x: x + width, y: cy },
      thickness: 0.45,
      color: RULE,
    });
  }
  let cx = x;
  for (let c = 0; c < colWidths.length - 1; c++) {
    cx += colWidths[c]!;
    page.drawLine({
      start: { x: cx, y: top },
      end: { x: cx, y: bottom },
      thickness: 0.45,
      color: RULE,
    });
  }
}

/**
 * Delivery Order Report Format-1 — org letterhead, navy title, release box,
 * Client|Consignee|Shipper, meta grid, 8-col cargo table, terms/bank, signatures.
 * Growing wrap cells (skips html2canvas fixed-slot truncate).
 */
export async function generateDeliveryOrderFormat1Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isDeliveryOrderFormat1Code(code)) return null;

  const layout = getDeliveryOrderFormatUiLayout(DELIVERY_ORDER_FORMAT_1_CODE);
  const demo = layout?.demo;
  const demoGrid = demo?.fieldGrid as Array<{ k: string; v: string }> | undefined;

  let companyName = safePdfText(data.companyName || '', '');
  let companyAddress = safePdfText(data.companyAddress || '', '');
  let companyPhone = safePdfText(data.companyPhone || '', '');
  let companyEmail = safePdfText(data.companyEmail || '', '');
  let companyWeb = safePdfText(data.companyWeb || '', '');
  let companyVat = safePdfText(
    (data as { companyVat?: string; vatNumber?: string }).companyVat ||
      (data as { vatNumber?: string }).vatNumber ||
      '',
    '',
  );
  let logoUrl = options.logoUrl || data.logoUrl || '';

  try {
    const org = await resolveReportOrgChrome();
    if (!companyName) companyName = safePdfText(org.company || '', '');
    if (!companyAddress) companyAddress = safePdfText(org.address || '', '');
    if (!companyPhone) companyPhone = safePdfText(org.phone || '', '');
    if (!companyEmail) companyEmail = safePdfText(org.email || '', '');
    if (!companyWeb) companyWeb = safePdfText(org.web || '', '');
    if (!logoUrl) logoUrl = org.logoUrl || '';
  } catch {
    /* catalog preview */
  }
  if (!logoUrl) logoUrl = resolveCommercialPdfLogoUrl() || '';

  const client = partyBlock(
    data.billToName || data.billToAddress
      ? [data.billToName || '', data.billToAddress || ''].filter(Boolean)
      : data.consigneeLines,
    [
      '4G LOGISTICS INDIA PVT LTD',
      '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
      'NUNGAMBAKKAM CHENNAI TAMIL NADU 600084',
    ].join('\n'),
    data.entityBound,
  );
  const consignee = partyBlock(
    data.consigneeLines,
    [
      'AL NASER TRADING COMPANY LLC',
      '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE',
      'AL NABHA SHARJAH UAE',
    ].join('\n'),
    data.entityBound,
  );
  const shipper = partyBlock(
    data.shipperLines,
    [
      '4G LOGISTICS INDIA PVT LTD',
      '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
      'NUNGAMBAKKAM CHENNAI TAMIL NADU 600084 INDIA',
    ].join('\n'),
    data.entityBound,
  );

  const releaseTo = consignee || client;
  const jobRef =
    pickField(
      data,
      demoGrid,
      [/Job Ref/i],
      data.invoiceNo || data.shipmentNumber,
    ) || (!data.entityBound ? 'CEXP190150 / 29-JAN-19' : '');
  const shipmentRef =
    pickField(
      data,
      demoGrid,
      [/Shipment Ref/i],
      (data as { shipmentNo?: string }).shipmentNo || data.shipmentNumber,
    ) || (!data.entityBound ? 'B/EXP/19/0254 / 23-JAN-19' : '');
  const beNo =
    pickField(data, demoGrid, [/B\/E NO/i], '') || (!data.entityBound ? '—' : '');
  const hbl =
    pickField(data, demoGrid, [/HBL/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? 'PLMAAJEA00081 / 28-JAN-19' : '');
  const mbl =
    pickField(data, demoGrid, [/MBL/i], data.mawbNo) ||
    (!data.entityBound ? 'MBLCOPY87667888 / 28-JAN-19' : '');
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
  const placeOfDelivery =
    pickField(data, demoGrid, [/Place of Delivery/i], data.pod) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const boeNo =
    pickField(data, demoGrid, [/BOE/i], '') ||
    (!data.entityBound ? 'SBILLNO767 / 27-JAN-19' : '');
  const declarationNo =
    pickField(data, demoGrid, [/Declaration/i], '') ||
    (!data.entityBound ? 'DECNO9812345 / 26-JAN-19' : '');

  const metaLeft: Array<[string, string]> = [
    ['Job Ref.', jobRef],
    ['B/E NO.', beNo],
    ['HBL No.', hbl],
    ['ETA', eta],
    ['Vessel / Voyage', vessel],
    ['Port of Discharge', pod],
    ['BOE No', boeNo],
  ];
  const metaRight: Array<[string, string]> = [
    ['Shipment Ref.', shipmentRef],
    ['MBL No.', mbl],
    ['ETD', etd],
    ['Carrier', carrier],
    ['Port of Loading', pol],
    ['Place of Delivery', placeOfDelivery],
    ['Declaration No.', declarationNo],
  ];

  type CargoRow = {
    container: string;
    type: string;
    pkgs: string;
    volume: string;
    net: string;
    gross: string;
    description: string;
    remarks: string;
  };

  const fromTable = (data.tableRows || [])
    .map((row) => {
      const cells = row.map((c) => safePdfText(c || '', '').trim());
      if (!cells.some(Boolean)) return null;
      return {
        container: cells[0] || '',
        type: cells[1] || '',
        pkgs: cells[2] || '',
        volume: cells[3] || '',
        net: cells[4] || '',
        gross: cells[5] || '',
        description: cells[6] || '',
        remarks: cells[7] || '',
      } satisfies CargoRow;
    })
    .filter((r): r is CargoRow => Boolean(r));

  const cargoRows: CargoRow[] = fromTable.length
    ? fromTable
    : data.entityBound && !data.containerNo && !data.commodity
      ? []
      : [
          {
            container: safePdfText(data.containerNo || '', data.entityBound ? '' : 'ABCU9877666'),
            type: safePdfText(data.containerType || '', data.entityBound ? '' : "20' DC"),
            pkgs: safePdfText(data.pieces || '', data.entityBound ? '' : '125'),
            volume: safePdfText(data.measurement || '', data.entityBound ? '' : '24.000'),
            net: safePdfText(
              (data as { netWeight?: string }).netWeight || '',
              data.entityBound ? '' : '17,000.000',
            ),
            gross: safePdfText(data.grossWeight || '', data.entityBound ? '' : '18,000.000'),
            description: safePdfText(
              data.commodity || '',
              data.entityBound ? '' : 'STC: VALVE MATERIALS FOR MACHINERY PARTS',
            ),
            remarks: safePdfText(
              data.remarks || data.freightTermsNote || '',
              data.entityBound ? '' : 'FREIGHT PREPAID',
            ),
          },
        ];

  const termsNote = data.entityBound
    ? safePdfText(data.remarks || '', '').trim()
    : safePdfText(
        demo?.remarks || '',
        'Job default Delivery Order Report Format-1 — release cargo to consignee.',
      );
  const bankLines = data.entityBound
    ? []
    : [
        companyName || 'Company',
        companyAddress || '',
        companyPhone ? `Tel: ${companyPhone}` : '',
        companyEmail ? `Email: ${companyEmail}` : '',
      ].filter(Boolean);

  const printedBy = safePdfText(data.printedBy || '', '');
  const printedDate = safePdfText(
    data.printedDate ||
      new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZoneName: 'short',
      }),
    '',
  );

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const contentW = PAGE_W - MARGIN_X * 2;
  const cargoW = CARGO_SHARES.map((s) => contentW * s);
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - 22;

  // Letterhead
  let logoDrawW = logo.width;
  let logoDrawH = logo.height;
  if (logo.image) {
    if (logoDrawW > LOGO_MAX_W) {
      const s = LOGO_MAX_W / logoDrawW;
      logoDrawW *= s;
      logoDrawH *= s;
    }
    if (logoDrawH > LOGO_MAX_H) {
      const s = LOGO_MAX_H / logoDrawH;
      logoDrawW *= s;
      logoDrawH *= s;
    }
    page.drawImage(logo.image, {
      x: MARGIN_X,
      y: y - logoDrawH,
      width: logoDrawW,
      height: logoDrawH,
    });
  }
  const companyMaxW = Math.min(270, contentW * 0.52);
  const rightEdge = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (companyName) {
    const nameLines = wrapText(bold, companyName.toUpperCase(), 12, companyMaxW, 2);
    nameLines.forEach((line, i) => {
      page.drawText(line, {
        x: rightEdge - measure(bold, line, 12),
        y: ry - 12 - i * 13,
        size: 12,
        font: bold,
        color: NAVY,
      });
    });
    ry -= nameLines.length * 13 + 2;
  }
  for (const raw of [
    companyAddress,
    companyPhone ? `PHONE: ${companyPhone}` : '',
    companyEmail ? `EMAIL: ${companyEmail}` : '',
    companyVat ? `VAT: ${companyVat}` : '',
    companyWeb ? `WEB: ${companyWeb}` : '',
  ].filter(Boolean)) {
    for (const line of wrapText(font, raw, 7, companyMaxW, 3)) {
      page.drawText(line, {
        x: rightEdge - measure(font, line, 7),
        y: ry - 7,
        size: 7,
        font,
        color: MUTED,
      });
      ry -= 9;
    }
  }
  y = Math.min(y - (logo.image ? logoDrawH : 24), ry) - 8;

  // Navy title band
  const titleH = 20;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    color: NAVY,
  });
  const title = 'DELIVERY ORDER';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - titleH + (titleH - TITLE_SIZE) / 2 + 1,
    size: TITLE_SIZE,
    font: bold,
    color: WHITE,
  });
  y -= titleH + 8;

  // Release box
  const releaseLines = wrapText(font, releaseTo, META, contentW - 16, 4);
  const releaseH = 14 + releaseLines.length * LINE_H + 28;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - releaseH,
    width: contentW,
    height: releaseH,
    borderColor: CYAN_BORDER,
    borderWidth: 1.2,
  });
  let bx = y - 10;
  page.drawText('DELIVERY ORDER — PLEASE RELEASE CARGO TO', {
    x: MARGIN_X + 8,
    y: bx,
    size: META,
    font: bold,
    color: NAVY,
  });
  bx -= 12;
  releaseLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + 8,
      y: bx - i * LINE_H,
      size: META,
      font,
      color: INK,
    });
  });
  bx -= releaseLines.length * LINE_H + 6;
  const refBits = [
    `Job Ref: ${jobRef || '—'}`,
    `Shipment Ref: ${shipmentRef || '—'}`,
    `B/E NO.: ${beNo || '—'}`,
  ].join('    ');
  page.drawText(truncateToWidth(font, refBits, BODY, contentW - 16), {
    x: MARGIN_X + 8,
    y: bx,
    size: BODY,
    font,
    color: MUTED,
  });
  bx -= 10;
  if (termsNote) {
    page.drawText(truncateToWidth(font, termsNote, BODY, contentW - 16), {
      x: MARGIN_X + 8,
      y: bx,
      size: BODY,
      font,
      color: MUTED,
    });
  }
  y -= releaseH + 8;

  // Client | Consignee | Shipper
  const partyColW = contentW / 3;
  const parties: Array<[string, string]> = [
    ['CLIENT', client],
    ['CONSIGNEE', consignee],
    ['SHIPPER', shipper],
  ];
  const partyHeights = parties.map(([, body]) => {
    const lines = Math.max(1, wrapText(font, body, META, partyColW - 8, 5).length);
    return 12 + lines * (META + 1.2) + 4;
  });
  const partyH = Math.max(...partyHeights);
  parties.forEach(([label, body], i) => {
    const x = MARGIN_X + i * partyColW;
    page.drawText(label, {
      x,
      y,
      size: META,
      font: bold,
      color: INK,
    });
    wrapText(font, body, META, partyColW - 8, 5).forEach((line, li) => {
      page.drawText(line, {
        x,
        y: y - 11 - li * (META + 1.2),
        size: META,
        font,
        color: INK,
      });
    });
  });
  y -= partyH + 6;

  // Meta grid (panel fill)
  const metaLabelW = 88;
  const metaColW = contentW / 2;
  const metaValueW = metaColW - metaLabelW - 8;
  const leftHeights = metaLeft.map(([, v]) =>
    Math.max(1, wrapText(font, v, BODY, metaValueW, 2).length) * LINE_H,
  );
  const rightHeights = metaRight.map(([, v]) =>
    Math.max(1, wrapText(font, v, BODY, metaValueW, 2).length) * LINE_H,
  );
  const metaH =
    Math.max(
      leftHeights.reduce((a, b) => a + b, 0),
      rightHeights.reduce((a, b) => a + b, 0),
    ) + 8;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - metaH,
    width: contentW,
    height: metaH,
    color: PANEL,
  });
  let ly = y - 6;
  metaLeft.forEach(([label, value], i) => {
    page.drawText(`${label} :`, {
      x: MARGIN_X + 4,
      y: ly,
      size: BODY,
      font: bold,
      color: INK,
    });
    wrapText(font, value, BODY, metaValueW, 2).forEach((line, li) => {
      page.drawText(line, {
        x: MARGIN_X + metaLabelW,
        y: ly - li * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    ly -= leftHeights[i]!;
  });
  let my = y - 6;
  metaRight.forEach(([label, value], i) => {
    const x = MARGIN_X + metaColW;
    page.drawText(`${label} :`, {
      x: x + 4,
      y: my,
      size: BODY,
      font: bold,
      color: INK,
    });
    wrapText(font, value, BODY, metaValueW, 2).forEach((line, li) => {
      page.drawText(line, {
        x: x + metaLabelW,
        y: my - li * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    my -= rightHeights[i]!;
  });
  y -= metaH + 8;

  // Cargo table
  const headerH = 16;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentW,
    height: headerH,
    color: PANEL,
  });
  {
    let x = MARGIN_X;
    CARGO_HEADERS.forEach((label, i) => {
      const w = cargoW[i]!;
      const lines = wrapText(bold, label, HDR, w - PAD_X * 2, 2);
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + PAD_X,
          y: y - 8 - li * 7,
          size: HDR,
          font: bold,
          color: INK,
        });
      });
      x += w;
    });
  }

  const cellsList = cargoRows.length
    ? cargoRows.map((r) => [
        r.container,
        r.type,
        r.pkgs,
        r.volume,
        r.net,
        r.gross,
        r.description,
        r.remarks,
      ])
    : [['', '', '', '', '', '', '', '']];
  const heights: number[] = [headerH];
  for (const cells of cellsList) {
    const wrapped = cells.map((cell, i) =>
      wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 5),
    );
    heights.push(
      PAD_Y * 2 + Math.max(1, ...wrapped.map((l) => l.length || 1)) * (BODY + 1.2),
    );
  }

  {
    let cy = y - headerH;
    cellsList.forEach((cells, ri) => {
      const rh = heights[ri + 1]!;
      cells.forEach((cell, i) => {
        if (!cell) return;
        const lines = wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 5);
        const colX = MARGIN_X + cargoW.slice(0, i).reduce((a, b) => a + b, 0);
        lines.forEach((line, li) => {
          page.drawText(line, {
            x: colX + PAD_X,
            y: cy - PAD_Y - BODY - li * (BODY + 1.2),
            size: BODY,
            font,
            color: INK,
          });
        });
      });
      cy -= rh;
    });
    drawTableGrid(page, MARGIN_X, y, contentW, heights, cargoW);
    y -= heights.reduce((a, b) => a + b, 0) + 10;
  }

  // Terms | Bank
  const boxW = (contentW - 8) / 2;
  const termsLines = wrapText(font, termsNote || '—', BODY, boxW - 12, 4);
  const bankWrapped = bankLines.flatMap((l) => wrapText(font, l, BODY, boxW - 12, 2));
  const boxH = Math.max(36, 16 + Math.max(termsLines.length, bankWrapped.length) * LINE_H);
  page.drawRectangle({
    x: MARGIN_X,
    y: y - boxH,
    width: boxW,
    height: boxH,
    borderColor: RULE,
    borderWidth: 0.6,
  });
  page.drawRectangle({
    x: MARGIN_X + boxW + 8,
    y: y - boxH,
    width: boxW,
    height: boxH,
    borderColor: RULE,
    borderWidth: 0.6,
  });
  page.drawText('Terms', {
    x: MARGIN_X + 6,
    y: y - 10,
    size: META,
    font: bold,
    color: INK,
  });
  page.drawText('Bank Details', {
    x: MARGIN_X + boxW + 14,
    y: y - 10,
    size: META,
    font: bold,
    color: INK,
  });
  termsLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + 6,
      y: y - 22 - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  bankWrapped.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + boxW + 14,
      y: y - 22 - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  y -= boxH + 16;

  // Signatures
  const sigs = [
    'REQUESTED BY',
    'CHECKED BY',
    'D/O ISSUED BY',
    'ACCOUNTANT',
    'APPROVED BY',
  ];
  const sigW = contentW / sigs.length;
  sigs.forEach((label, i) => {
    const x = MARGIN_X + i * sigW + 4;
    page.drawLine({
      start: { x, y: y - 18 },
      end: { x: x + sigW - 12, y: y - 18 },
      thickness: 0.6,
      color: RULE,
    });
    const tw = measure(font, label, 6);
    page.drawText(label, {
      x: x + Math.max(0, (sigW - 12 - tw) / 2),
      y: y - 28,
      size: 6,
      font,
      color: MUTED,
    });
  });

  // Footer
  const footerY = 14;
  const left = `Printed By : ${printedBy || '—'}`;
  const mid = `Printed Date : ${printedDate}`;
  const powered = 'Powered by KingFisher Wings';
  page.drawText(truncateToWidth(font, left, 7, contentW * 0.32), {
    x: MARGIN_X,
    y: footerY,
    size: 7,
    font,
    color: INK,
  });
  const midText = truncateToWidth(font, mid, 7, contentW * 0.34);
  page.drawText(midText, {
    x: MARGIN_X + (contentW - measure(font, midText, 7)) / 2,
    y: footerY,
    size: 7,
    font,
    color: INK,
  });
  page.drawText(truncateToWidth(font, powered, 7, contentW * 0.32), {
    x: PAGE_W - MARGIN_X - measure(font, powered, 7),
    y: footerY,
    size: 7,
    font,
    color: INK,
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
