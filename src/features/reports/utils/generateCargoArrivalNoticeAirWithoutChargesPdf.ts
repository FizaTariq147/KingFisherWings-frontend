import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getArrivalNoticeFormatUiLayout } from '../data/arrivalNoticeFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const CARGO_ARRIVAL_NOTICE_AIR_WITHOUT_CHARGES_CODE =
  'CARGO_ARRIVAL_NOTICE_AIR_WITHOUT_CHARGES_REPORT_FORMAT';

/** Portrait A4 — Fresa cargo-arrival-notice-air-without-charges UI/colors. */
const PAGE_W = 594;
const PAGE_H = 841.9;
const BORDER_INSET = 14;
const MARGIN_X = 22;
/** Measured title + goods header fill RGB(154,215,255). */
const CYAN = rgb(154 / 255, 215 / 255, 255 / 255);
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const ORANGE = rgb(247 / 255, 162 / 255, 28 / 255);
const RED = rgb(222 / 255, 31 / 255, 38 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.12, 0.12, 0.12);
const WHITE = rgb(1, 1, 1);
const FOOTER_H = 18;
const ELLIPSIS = '...';
const BODY = 7;
const META = 7.5;
const HDR = 6.5;
const LINE_H = 8.5;
const PAD_X = 2;
const PAD_Y = 3;
const MAX_LINES = 10;
const LOGO_MAX_H = 40;
const LOGO_MAX_W = 95;
const LABEL_W = 92;
const TITLE_SIZE = 10;

const GOODS_HEADERS = [
  'Goods Description',
  'No. of Pkgs',
  'Volume',
  'Net Weight',
  'Gross Weight',
  'Volume Weight',
] as const;
const GOODS_SHARES = [0.28, 0.12, 0.1, 0.14, 0.16, 0.2] as const;

export function isCargoArrivalNoticeAirWithoutChargesCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === CARGO_ARRIVAL_NOTICE_AIR_WITHOUT_CHARGES_CODE) return true;
  if (needle === 'CARGO_ARRIVAL_NOTICE_AIR_WITHOUT_CHARGES_RPM_REF_363') return true;
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty && `${twenty[1]}_FORMAT` === CARGO_ARRIVAL_NOTICE_AIR_WITHOUT_CHARGES_CODE) {
    return true;
  }
  return (
    needle.replace(/_20FORMAT$/, '_FORMAT') === CARGO_ARRIVAL_NOTICE_AIR_WITHOUT_CHARGES_CODE
  );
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
          const piece = truncateToWidth(font, rest.slice(0, take), size, maxWidth);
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

function partyLines(lines: string[] | undefined): string {
  return (lines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean).join('\n');
}

function withDate(value: string, date: string): string {
  const v = value.trim();
  const d = date.trim();
  if (v && d) return `${v} / ${d}`;
  return v || d;
}

function buildCommodity(data: InvoiceFormatPdfData): string {
  const raw = safePdfText(data.commodity || '', '').trim();
  if (!raw) return data.entityBound ? '' : 'STC: VALVE MATERIALS';
  return /^STC:/i.test(raw) ? raw : `STC: ${raw}`;
}

/**
 * Dynamic Cargo Arrival Notice Air Without Charges — same UI/colors as Fresa
 * sample with growing cells (no measured-pin truncation). No charges table.
 */
export async function generateCargoArrivalNoticeAirWithoutChargesPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isCargoArrivalNoticeAirWithoutChargesCode(code)) return null;

  const layout = getArrivalNoticeFormatUiLayout(code);
  const demo = layout?.demo;
  const demoGrid = demo?.fieldGrid;

  let orgChrome: Awaited<ReturnType<typeof resolveReportOrgChrome>> | null = null;
  try {
    orgChrome = await resolveReportOrgChrome();
  } catch {
    orgChrome = null;
  }

  const companyName = safePdfText(
    data.companyName?.trim() || orgChrome?.company?.trim() || '',
    '',
  );
  const companyAddress = safePdfText(
    data.companyAddress?.trim() || orgChrome?.address?.trim() || '',
    '',
  );
  const companyPhone = safePdfText(
    data.companyPhone?.trim() || orgChrome?.phone?.trim() || '',
    '',
  );
  const companyEmail = safePdfText(
    data.companyEmail?.trim() || orgChrome?.email?.trim() || '',
    '',
  );
  const companyWeb = safePdfText(
    data.companyWeb?.trim() || orgChrome?.web?.trim() || '',
    '',
  );
  const logoUrl =
    options.logoUrl?.trim() ||
    data.logoUrl?.trim() ||
    orgChrome?.logoUrl?.trim() ||
    resolveCommercialPdfLogoUrl() ||
    undefined;

  const jobDate = safePdfText(data.invoiceDate || data.etd || '', '');
  const hawb = pickField(
    data,
    demoGrid,
    [/HAWB|HBL|AWB/i],
    data.hawbNo || data.hblNo,
  );

  const client =
    [
      safePdfText(data.billToName || '', '').trim(),
      safePdfText(data.billToAddress || '', '').trim(),
    ]
      .filter(Boolean)
      .join('\n') || (data.entityBound ? '' : 'BABU SECTOR PTLTD');

  const shipper =
    partyLines(data.shipperLines) ||
    (data.entityBound
      ? ''
      : 'AL NASER TRADING COMPANY LLC\n30 AL MAKTHOOM BUILDING\nNEAR MUBARAK CENTRE ROUND ABOUT\nAL NABHA SHARJAH\nUNITED ARAB EMIRATES');
  const consignee =
    partyLines(data.consigneeLines) ||
    (data.entityBound
      ? ''
      : 'BABU SECTOR PTLTD\n144/8 NALLATHAMBI STREET, NEELANKARAI\nCHENNAI TAMIL NADU INDIA');
  const notify =
    partyLines(data.notifyLines) || (data.entityBound ? '' : consignee);

  const pairedRows: Array<[[string, string], [string, string]]> = [
    [
      ['Client', client],
      ['Shipper', shipper],
    ],
    [
      ['Consignee', consignee],
      ['Notify1', notify],
    ],
    [
      [
        'Job No.',
        withDate(
          pickField(data, demoGrid, [/Job/i], data.jobNumber),
          jobDate || (!data.entityBound ? '19-FEB-19' : ''),
        ),
      ],
      [
        'MAWB No.',
        withDate(
          pickField(data, demoGrid, [/MAWB|MBL/i], data.mawbNo),
          jobDate || (!data.entityBound ? '18-FEB-19' : ''),
        ),
      ],
    ],
    [
      [
        'HAWB No.',
        withDate(hawb, jobDate || (!data.entityBound ? '18-FEB-19' : '')),
      ],
      [
        'Place of Receipt',
        pickField(data, demoGrid, [/Place of Receipt/i], data.placeOfReceipt) ||
          (!data.entityBound ? 'DUBAI' : ''),
      ],
    ],
    [
      [
        'Port of Loading',
        pickField(
          data,
          demoGrid,
          [/Port of Loading|POL/i],
          data.pol || data.portOfLoading,
        ) ||
          (!data.entityBound
            ? 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES'
            : ''),
      ],
      [
        'Port of Discharge',
        pickField(
          data,
          demoGrid,
          [/Port of Discharge|POD/i],
          data.pod || data.portOfDischarge,
        ) || (!data.entityBound ? 'CHENNAI, INDIA' : ''),
      ],
    ],
    [
      [
        'Port of Final Destination',
        pickField(data, demoGrid, [/Final Destination/i], data.pod) ||
          (!data.entityBound ? 'CHENNAI, INDIA' : ''),
      ],
      [
        'Place of Delivery',
        pickField(data, demoGrid, [/Place of Delivery/i], data.placeOfDelivery) ||
          (!data.entityBound ? 'CHENNAI AIRPORT' : ''),
      ],
    ],
    [
      [
        'ETD',
        pickField(data, demoGrid, [/^ETD$/i], data.etd) ||
          (!data.entityBound ? '18-FEB-19' : ''),
      ],
      [
        'ETA',
        pickField(data, demoGrid, [/^ETA$/i], data.eta) ||
          (!data.entityBound ? '19-FEB-19' : ''),
      ],
    ],
    [
      [
        'Airline',
        pickField(data, demoGrid, [/Airline|Carrier/i], data.carrier) ||
          (!data.entityBound ? 'EMIRATES' : ''),
      ],
      [
        'Flight Name / No.',
        pickField(data, demoGrid, [/Flight|Vessel/i], data.vesselFlight) ||
          (!data.entityBound ? 'EK / 176' : ''),
      ],
    ],
    [
      [
        'Freight',
        pickField(
          data,
          demoGrid,
          [/Freight|PP\/CC|Prepaid/i],
          data.freightTermsNote || data.incoterm,
        ) || (!data.entityBound ? 'PREPAID' : ''),
      ],
      [
        'IGM No.',
        withDate(
          pickField(data, demoGrid, [/IGM/i], data.igmNo),
          jobDate || (!data.entityBound ? '19-FEB-19' : ''),
        ) || (!data.entityBound ? '9876777 / 19-FEB-19' : ''),
      ],
    ],
    [
      [
        'Line / Subline No.',
        pickField(data, demoGrid, [/Line|Subline/i], data.voyageNo) ||
          (!data.entityBound ? '1289 / 127' : ''),
      ],
      ['', ''],
    ],
  ];

  const goodsDesc = buildCommodity(data);
  const pcs = safePdfText(data.pieces || '', data.entityBound ? '' : '5');
  // Sample uses Volume (CBM) separately from Volume Weight (kg).
  const volume = safePdfText(
    data.measurement || '',
    data.entityBound ? '' : '3.70',
  );
  const nWeight = safePdfText(data.netWeight || '', data.entityBound ? '' : '360.00');
  const gWeight = safePdfText(data.grossWeight || '', data.entityBound ? '' : '375.00');
  const vWeight = safePdfText(data.grossWeight || '', data.entityBound ? '' : '375.00');

  const remarks =
    safePdfText(data.remarks || '', '').trim() || (!data.entityBound ? 'VALVES' : '');

  const chequeName = companyName || 'the Company';
  const terms = [
    '1. Kindly contact our Imports Department/Customer Service for Actual Arrival.',
    '2. D.O Counter Timings – 10.00am to 01.00pm & 02.00pm to 4.30pm.',
    `3. Cheque in favor of “${chequeName}”.`,
    '4. Partial Payments are not acceptable.',
    '5. Free Days FCL– 5 Days (NON-DG), 3 Days (DG or IMCO)/ LCL – 5 Days Free Days',
    '6. After Free days storage charges applicable',
  ];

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
  const colW = contentW / 2;
  const goodsW = GOODS_SHARES.map((s) => contentW * s);
  const valueW = colW - LABEL_W - 10;

  const page = pdf.addPage([PAGE_W, PAGE_H]);
  page.drawRectangle({
    x: BORDER_INSET,
    y: BORDER_INSET,
    width: PAGE_W - BORDER_INSET * 2,
    height: PAGE_H - BORDER_INSET * 2,
    borderColor: RULE,
    borderWidth: 1.1,
  });

  let y = PAGE_H - BORDER_INSET - 8;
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
  const companyMaxW = Math.min(260, contentW * 0.45);
  const right = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (companyName) {
    const name = truncateToWidth(bold, companyName.toUpperCase(), 12, companyMaxW);
    page.drawText(name, {
      x: right - measure(bold, name, 12),
      y: ry - 12,
      size: 12,
      font: bold,
      color: NAVY,
    });
    ry -= 14;
  }
  for (const line of wrapText(
    font,
    [companyAddress, companyWeb ? `WEB : ${companyWeb}` : ''].filter(Boolean).join('\n'),
    7,
    companyMaxW,
    3,
  )) {
    page.drawText(line, {
      x: right - measure(font, line, 7),
      y: ry - 7,
      size: 7,
      font,
      color: MUTED,
    });
    ry -= 9;
  }
  for (const raw of [
    companyPhone ? `PHONE: ${companyPhone}` : '',
    companyEmail ? `EMAIL: ${companyEmail}` : '',
  ].filter(Boolean)) {
    const line = truncateToWidth(font, raw, 7, companyMaxW);
    page.drawText(line, {
      x: right - measure(font, line, 7),
      y: ry - 7,
      size: 7,
      font,
      color: MUTED,
    });
    ry -= 9;
  }
  y = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 6;

  const titleH = 20;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    color: CYAN,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    borderColor: RULE,
    borderWidth: 0.65,
  });
  const title = hawb
    ? `CARGO ARRIVAL NOTICE / HAWB - ${hawb}`
    : 'CARGO ARRIVAL NOTICE / HAWB';
  const titleLines = wrapText(bold, title, TITLE_SIZE, contentW - 12, 2);
  const titleBlockH = titleLines.length * (TITLE_SIZE + 1);
  const titleBase = y - (titleH + titleBlockH) / 2;
  titleLines.forEach((line, i) => {
    const tw = measure(bold, line, TITLE_SIZE);
    page.drawText(line, {
      x: MARGIN_X + (contentW - tw) / 2,
      y: titleBase - i * (TITLE_SIZE + 1),
      size: TITLE_SIZE,
      font: bold,
      color: INK,
    });
  });
  y -= titleH + 4;

  const rowHeights = pairedRows.map(([left, rightField]) => {
    const leftN = Math.max(1, wrapText(font, left[1], META, valueW, 6).length);
    const rightN = Math.max(
      rightField[0] ? 1 : 0,
      wrapText(font, rightField[1], META, valueW, 6).length,
    );
    return META + 1 + Math.max(leftN, rightN || 1) * (META + 1.2) + 2;
  });
  const metaH = rowHeights.reduce((a, b) => a + b, 0) + 6;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - metaH,
    width: contentW,
    height: metaH,
    borderColor: RULE,
    borderWidth: 0.65,
  });

  const paintField = (field: [string, string], x: number, top: number) => {
    const [label, value] = field;
    if (!label && !value) return;
    if (label) {
      const labelText = `${label} :`;
      const labelTw = measure(bold, labelText, META);
      page.drawText(labelText, {
        x: x + LABEL_W - labelTw,
        y: top,
        size: META,
        font: bold,
        color: INK,
      });
    }
    wrapText(font, value, META, valueW, 6).forEach((line, i) => {
      page.drawText(line, {
        x: x + LABEL_W + 3,
        y: top - i * (META + 1.2),
        size: META,
        font,
        color: INK,
      });
    });
  };

  let cy = y - 8;
  pairedRows.forEach((pair, idx) => {
    paintField(pair[0], MARGIN_X, cy);
    paintField(pair[1], MARGIN_X + colW, cy);
    cy -= rowHeights[idx]!;
  });
  y -= metaH + 6;

  const headerH = 14;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentW,
    height: headerH,
    color: CYAN,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentW,
    height: headerH,
    borderColor: RULE,
    borderWidth: 0.55,
  });
  let hx = MARGIN_X;
  GOODS_HEADERS.forEach((label, i) => {
    const w = goodsW[i]!;
    if (i > 0) {
      page.drawLine({
        start: { x: hx, y: y - headerH },
        end: { x: hx, y },
        thickness: 0.35,
        color: RULE,
      });
    }
    const lines = wrapText(bold, label, HDR, w - PAD_X * 2, 2);
    lines.forEach((line, li) => {
      page.drawText(line, {
        x: hx + PAD_X,
        y: y - 7 - li * 7,
        size: HDR,
        font: bold,
        color: INK,
      });
    });
    hx += w;
  });
  y -= headerH;

  const cells = [goodsDesc, pcs, volume, nWeight, gWeight, vWeight];
  const cellLines = cells.map((cell, i) =>
    wrapText(font, cell, BODY, goodsW[i]! - PAD_X * 2, MAX_LINES),
  );
  const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
  const rowH = Math.max(PAD_Y * 2 + lineCount * LINE_H, 16);
  const bottom = y - rowH;
  page.drawRectangle({
    x: MARGIN_X,
    y: bottom,
    width: contentW,
    height: rowH,
    borderColor: RULE,
    borderWidth: 0.5,
  });
  let dx = MARGIN_X;
  cellLines.forEach((lines, i) => {
    const w = goodsW[i]!;
    if (i > 0) {
      page.drawLine({
        start: { x: dx, y: bottom },
        end: { x: dx, y },
        thickness: 0.35,
        color: RULE,
      });
    }
    lines.forEach((line, li) => {
      const tw = measure(font, line, BODY);
      const tx = i >= 1 ? dx + Math.max(PAD_X, w - PAD_X - tw) : dx + PAD_X;
      page.drawText(line, {
        x: tx,
        y: y - PAD_Y - BODY - li * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    dx += w;
  });
  y = bottom - 8;

  if (remarks) {
    page.drawText('Remarks :', {
      x: MARGIN_X,
      y,
      size: META,
      font: bold,
      color: INK,
    });
    const remLines = wrapText(font, remarks, META, contentW - 70, 3);
    remLines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN_X + 58,
        y: y - i * (META + 1.5),
        size: META,
        font,
        color: INK,
      });
    });
    y -= Math.max(1, remLines.length) * (META + 1.5) + 8;
  }

  page.drawText('Terms & Conditions', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: NAVY,
  });
  y -= 11;
  for (const term of terms) {
    for (const line of wrapText(font, term, 7, contentW, 2)) {
      page.drawText(line, {
        x: MARGIN_X,
        y,
        size: 7,
        font,
        color: MUTED,
      });
      y -= 9;
    }
  }

  const footerY = BORDER_INSET + 6;
  const navyW = contentW * 0.4;
  const orangeW = contentW * 0.3;
  const redW = contentW - navyW - orangeW;
  const textY = footerY + 5.5;
  const size = 7;
  page.drawRectangle({
    x: MARGIN_X,
    y: footerY,
    width: navyW,
    height: FOOTER_H,
    color: NAVY,
  });
  page.drawRectangle({
    x: MARGIN_X + navyW,
    y: footerY,
    width: orangeW,
    height: FOOTER_H,
    color: ORANGE,
  });
  page.drawRectangle({
    x: MARGIN_X + navyW + orangeW,
    y: footerY,
    width: redW,
    height: FOOTER_H,
    color: RED,
  });
  const left = `User : ${printedBy || '—'}`;
  const mid = printedDate;
  const powered = 'Powered By : KingFisher Wings';
  const pageLabel = 'Page 1 of 1';
  page.drawText(truncateToWidth(font, left, size, navyW - 10), {
    x: MARGIN_X + 5,
    y: textY,
    size,
    font,
    color: WHITE,
  });
  const midText = truncateToWidth(font, mid, size, orangeW - 10);
  page.drawText(midText, {
    x: MARGIN_X + navyW + (orangeW - measure(font, midText, size)) / 2,
    y: textY,
    size,
    font,
    color: WHITE,
  });
  page.drawText(
    truncateToWidth(font, powered, size, redW - measure(bold, pageLabel, size) - 16),
    {
      x: MARGIN_X + navyW + orangeW + 5,
      y: textY,
      size,
      font,
      color: WHITE,
    },
  );
  page.drawText(pageLabel, {
    x: MARGIN_X + contentW - measure(bold, pageLabel, size) - 6,
    y: textY,
    size,
    font: bold,
    color: WHITE,
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
