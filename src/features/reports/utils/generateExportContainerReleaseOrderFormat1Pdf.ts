import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getArrivalNoticeFormatUiLayout } from '../data/arrivalNoticeFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

/** Catalogue / measured pin — content is Export Container Release Order. */
export const FG_CARGO_ARRIVAL_NOTICE_FORMAT_1_CODE = 'FG_CARGO_ARRIVAL_NOTICE_FORMAT_1';
export const FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553_CODE =
  'FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN_X = 36;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.28, 0.28, 0.28);
const RULE = rgb(0.15, 0.15, 0.15);
const ELLIPSIS = '...';
const BODY = 8;
const META = 8;
const LINE_H = 10;
const MAX_LINES = 14;
const LOGO_MAX_H = 48;
const LOGO_MAX_W = 110;
const TITLE_SIZE = 13;
const PAGE_BOTTOM = 36;
const FOOTER_H = 18;

export function isExportContainerReleaseOrderFormat1Code(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === FG_CARGO_ARRIVAL_NOTICE_FORMAT_1_CODE) return true;
  if (needle === FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553_CODE) return true;
  if (needle === 'FG_CARGO_ARRIVAL_NOTICE_FORMAT1') return true;
  // Do not steal SEA / Report Format-1 / Jasper arrival faces.
  if (needle.includes('SEA')) return false;
  if (needle.includes('REPORT_FORMAT')) return false;
  if (needle.includes('JASPER')) return false;
  if (needle.includes('WITHOUT')) return false;
  return needle.startsWith('FG_CARGO_ARRIVAL_NOTICE_FORMAT') && needle.includes('553');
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

type PageCtx = {
  pdf: PDFDocument;
  font: PDFFont;
  bold: PDFFont;
  page: PDFPage;
  pageIndex: number;
  y: number;
  contentW: number;
  printedBy: string;
  printedDate: string;
  totalPagesHint: number;
};

function drawFooter(ctx: PageCtx) {
  const { page, font, contentW, printedBy, printedDate, pageIndex, totalPagesHint } = ctx;
  const footerY = 16;
  const left = `Printed By : ${printedBy || '—'}`;
  const mid = `Printed Date : ${printedDate}`;
  const right = `Powered by KingFisher Wings   Page ${pageIndex} of ${totalPagesHint}`;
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
  const rightText = truncateToWidth(font, right, 7, contentW * 0.34);
  page.drawText(rightText, {
    x: PAGE_W - MARGIN_X - measure(font, rightText, 7),
    y: footerY,
    size: 7,
    font,
    color: INK,
  });
}

function ensureSpace(ctx: PageCtx, need: number): void {
  if (ctx.y - need >= PAGE_BOTTOM + FOOTER_H) return;
  // Footer stamped once at the end for every page (accurate page count).
  ctx.page = ctx.pdf.addPage([PAGE_W, PAGE_H]);
  ctx.pageIndex += 1;
  ctx.y = PAGE_H - 28;
  const title = 'EXPORT CONTAINER RELEASE ORDER';
  ctx.page.drawText(title, {
    x: MARGIN_X + (ctx.contentW - measure(ctx.bold, title, TITLE_SIZE)) / 2,
    y: ctx.y - TITLE_SIZE,
    size: TITLE_SIZE,
    font: ctx.bold,
    color: INK,
  });
  ctx.y -= TITLE_SIZE + 10;
}

function drawLabelValue(
  ctx: PageCtx,
  label: string,
  value: string,
  labelW = 120,
  size = META,
): void {
  const valueW = ctx.contentW - labelW - 8;
  const lines = wrapText(ctx.font, value, size, valueW, 6);
  const rowH = Math.max(LINE_H, lines.length * LINE_H);
  ensureSpace(ctx, rowH + 2);
  ctx.page.drawText(label, {
    x: MARGIN_X,
    y: ctx.y - size,
    size,
    font: ctx.bold,
    color: INK,
  });
  lines.forEach((line, i) => {
    ctx.page.drawText(line, {
      x: MARGIN_X + labelW,
      y: ctx.y - size - i * LINE_H,
      size,
      font: ctx.font,
      color: INK,
    });
  });
  ctx.y -= rowH + 2;
}

function drawTwoColRow(
  ctx: PageCtx,
  leftLabel: string,
  leftValue: string,
  rightLabel: string,
  rightValue: string,
): void {
  const colW = ctx.contentW / 2;
  const labelW = 105;
  const valueW = colW - labelW - 6;
  const leftLines = wrapText(ctx.font, leftValue, BODY, valueW, 3);
  const rightLines = wrapText(ctx.font, rightValue, BODY, valueW, 3);
  const rowH = Math.max(1, leftLines.length, rightLines.length) * LINE_H;
  ensureSpace(ctx, rowH + 2);
  ctx.page.drawText(leftLabel, {
    x: MARGIN_X,
    y: ctx.y - BODY,
    size: BODY,
    font: ctx.bold,
    color: INK,
  });
  leftLines.forEach((line, i) => {
    ctx.page.drawText(line, {
      x: MARGIN_X + labelW,
      y: ctx.y - BODY - i * LINE_H,
      size: BODY,
      font: ctx.font,
      color: INK,
    });
  });
  const rx = MARGIN_X + colW;
  ctx.page.drawText(rightLabel, {
    x: rx,
    y: ctx.y - BODY,
    size: BODY,
    font: ctx.bold,
    color: INK,
  });
  rightLines.forEach((line, i) => {
    ctx.page.drawText(line, {
      x: rx + labelW,
      y: ctx.y - BODY - i * LINE_H,
      size: BODY,
      font: ctx.font,
      color: INK,
    });
  });
  ctx.y -= rowH + 3;
}

/**
 * Export Container Release Order (FG Format-1 / rpm_ref_553) — org letterhead,
 * CRO body with growing wrap cells, Printed By/Date + KingFisher footer.
 */
export async function generateExportContainerReleaseOrderFormat1Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isExportContainerReleaseOrderFormat1Code(code)) return null;

  const layout =
    getArrivalNoticeFormatUiLayout(FG_CARGO_ARRIVAL_NOTICE_FORMAT_1_CODE) ||
    getArrivalNoticeFormatUiLayout(code);
  const demo = layout?.demo;
  const demoGrid = demo?.fieldGrid as Array<{ k: string; v: string }> | undefined;

  let companyName = safePdfText(data.companyName || '', '');
  let companyAddress = safePdfText(data.companyAddress || '', '');
  let companyPhone = safePdfText(data.companyPhone || '', '');
  let companyEmail = safePdfText(data.companyEmail || '', '');
  let companyWeb = safePdfText(data.companyWeb || '', '');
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

  const croNo =
    pickField(
      data,
      demoGrid,
      [/REF\s*\/\s*CRO|CRO NO|Shipment/i],
      (data as { shipmentNo?: string }).shipmentNo || data.shipmentNumber || data.invoiceNo,
    ) || (!data.entityBound ? 'B/EXP/19/0254' : '');
  const croDate =
    pickField(data, demoGrid, [/^Date$/i], data.invoiceDate) ||
    (!data.entityBound ? '23-JAN-19' : '');

  const shipper = partyBlock(
    data.shipperLines,
    [
      '4G LOGISTICS INDIA PVT LTD',
      '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM',
      'CHENNAI TAMILNADU 600084 INDIA',
    ].join('\n'),
    data.entityBound,
  );
  const bookingParty = partyBlock(
    data.consigneeLines || data.notifyLines,
    'AL NASER TRADING COMPANY LLC',
    data.entityBound,
  );
  const commodity =
    pickField(data, demoGrid, [/Commodity/i], data.commodity) ||
    (!data.entityBound
      ? 'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID'
      : '');
  const weight =
    pickField(data, demoGrid, [/Weight/i], data.grossWeight) ||
    (!data.entityBound ? '18000 KGS' : '');
  const weightText = weight && !/kgs/i.test(weight) ? `${weight} KGS` : weight;

  const pol =
    pickField(data, demoGrid, [/Port of Loading|POL/i], data.pol || data.portOfLoading) ||
    (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : '');
  const pod =
    pickField(data, demoGrid, [/Port of Discharge|POD/i], data.pod || data.portOfDischarge) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const finalDest =
    pickField(data, demoGrid, [/Final Destination/i], data.pod) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const vessel =
    pickField(data, demoGrid, [/Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'EVERGREEN MARINE' : '');
  const vesselOnly = vessel.split('/')[0]?.trim() || vessel;
  const voyage =
    pickField(data, demoGrid, [/Voy/i], '') ||
    (vessel.includes('/') ? vessel.split('/')[1]?.trim() || '' : '') ||
    (!data.entityBound ? '9887' : '');
  const eta =
    pickField(data, demoGrid, [/^ETA$/i], data.eta) || (!data.entityBound ? '07-FEB-19' : '');
  const etd =
    pickField(data, demoGrid, [/^ETD$/i], data.etd) || (!data.entityBound ? '29-JAN-19' : '');

  const containerNo = safePdfText(data.containerNo || '', data.entityBound ? '' : 'ABCU9877666');
  const containerType = safePdfText(data.containerType || '', data.entityBound ? '' : "20' DC");
  const sealNo = safePdfText(data.sealNo || '', data.entityBound ? '' : 'SL345566');
  const containerLine = [containerNo, containerType ? `(${containerType})` : '', sealNo ? `/ ${sealNo}` : '']
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  const demoTerms = !data.entityBound
    ? ((demo?.termsLines as string[] | undefined) || [])
    : [];
  const termsPage1: string[] = [
    '1) Please allot clean good container only.',
    '2) Ensure that empty containers received from our Yard are clean and sound in condition. Costs for any subsequent rejection will be to your account.',
    '3) Any Loss and/or damage to the container while in custody of Shipper, Transporter, Forwarder/CHA shall be fully indemnified from repair/replacement /reimbursement as notified by the owner/hirer.',
    '4) Vessel ETA/ ETD time subject to change without any prior notice. We request you to kindly realize with us for latest updates of vessel ETA/ ETD time.',
    '5) Please note in case of any errors/discrepancy arising due to incorrect information supplied on the FORM 13 all penalties will be borne by the Shipper for F/s containers.',
    '6) Please handover the shipping bill copies ASAP before PORT/DOC Cut Off.',
    '7) All original shipping documents need to be submitted to our surveyor.',
    '8) for DG cargo any damage/Leakage at Port /intranist, the Shipper/Consignee will be responsible for consequences and liable for any additional charges there up on due to same.',
  ];
  const termsPage2: string[] = [
    '9) For the containers Discharged at POD, If Consignee not cleared and/or claimed the cargo, Detention/Port Charges/Levy/penalty/other charges if any at POD will be liable by Shipper.',
    '10) Booking is valid for 3 Days only form date of issue. Kindly declare correct booking no while handling over documents to operation team.',
    '11) Please submit your SI within 48 hrs of vessel sailing to avoid incurring late fees as per tariff.',
    '12) Please Note without Shipper/Cnee/Notify Party full style address and Tel/Fax No.. B/L will not be updated. Hence please ensure to forward the SI these mandatory details for smoothly the Bill Of Valid for only,',
    '13) No free time at destination request will be entertained after booking issuance',
    '14) The carrier reserves the right to substitute the named and or performing vessel (s) with another vessel or vessels at any time"',
    '15) Arrival, Berthing, departure and transit times are estimated and given without guarantee and subject to change without prior notice.',
    '16) It is the merchant\'s responsibility to ensure that the gross cargo weight loaded into the container does not exceed the maximum payload as specified by container manufacture and classification societies and clearly indicated on every container. Any cost/consequence due to deviation from the set standards will be on shipper\'s account.',
  ];
  const terms = data.entityBound
    ? demoTerms.length
      ? demoTerms
      : []
    : demoTerms.length
      ? demoTerms
      : [...termsPage1, ...termsPage2];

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
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  const ctx: PageCtx = {
    pdf,
    font,
    bold,
    page,
    pageIndex: 1,
    y: PAGE_H - 24,
    contentW,
    printedBy,
    printedDate,
    totalPagesHint: 2,
  };

  // —— Org header (logo left, company right) ——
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
    ctx.page.drawImage(logo.image, {
      x: MARGIN_X,
      y: ctx.y - logoDrawH,
      width: logoDrawW,
      height: logoDrawH,
    });
  }
  const companyMaxW = Math.min(280, contentW * 0.55);
  const rightEdge = PAGE_W - MARGIN_X;
  let ry = ctx.y - 2;
  if (companyName) {
    const nameLines = wrapText(bold, companyName.toUpperCase(), 12, companyMaxW, 2);
    nameLines.forEach((line, i) => {
      ctx.page.drawText(line, {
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
    companyWeb ? `WEB : ${companyWeb}` : '',
    companyPhone ? `PHONE: ${companyPhone}` : '',
    companyEmail ? `EMAIL: ${companyEmail}` : '',
  ].filter(Boolean)) {
    for (const line of wrapText(font, raw, 7.5, companyMaxW, 4)) {
      ctx.page.drawText(line, {
        x: rightEdge - measure(font, line, 7.5),
        y: ry - 7.5,
        size: 7.5,
        font,
        color: MUTED,
      });
      ry -= 9.5;
    }
  }
  ctx.y = Math.min(ctx.y - (logo.image ? logoDrawH : 28), ry) - 10;

  // Title
  const title = 'EXPORT CONTAINER RELEASE ORDER';
  ctx.page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: ctx.y - TITLE_SIZE,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  ctx.y -= TITLE_SIZE + 4;
  ctx.page.drawLine({
    start: { x: MARGIN_X + contentW * 0.18, y: ctx.y },
    end: { x: MARGIN_X + contentW * 0.82, y: ctx.y },
    thickness: 0.8,
    color: RULE,
  });
  ctx.y -= 14;

  // REF / Date
  const refLabel = 'REF / CRO NO.';
  const refValue = croNo ? `: ${croNo}` : ':';
  ctx.page.drawText(refLabel, {
    x: MARGIN_X,
    y: ctx.y,
    size: META,
    font: bold,
    color: INK,
  });
  ctx.page.drawText(refValue, {
    x: MARGIN_X + 95,
    y: ctx.y,
    size: META,
    font,
    color: INK,
  });
  const dateLabel = 'Date';
  const dateValue = croDate ? `: ${croDate}` : ':';
  const dateBlock = `${dateLabel}           ${dateValue}`;
  ctx.page.drawText(dateBlock, {
    x: PAGE_W - MARGIN_X - measure(font, dateBlock, META),
    y: ctx.y,
    size: META,
    font,
    color: INK,
  });
  // Bold just the Date label separately for clarity
  ctx.page.drawText(dateLabel, {
    x: PAGE_W - MARGIN_X - measure(font, dateBlock, META),
    y: ctx.y,
    size: META,
    font: bold,
    color: INK,
  });
  ctx.y -= 18;

  // TO box
  ctx.page.drawText('TO', {
    x: MARGIN_X,
    y: ctx.y,
    size: META,
    font: bold,
    color: INK,
  });
  ctx.y -= 8;
  const toH = 36;
  ctx.page.drawRectangle({
    x: MARGIN_X,
    y: ctx.y - toH,
    width: contentW * 0.42,
    height: toH,
    borderColor: RULE,
    borderWidth: 0.6,
  });
  ctx.y -= toH + 14;

  ctx.page.drawText('Dear Sir,', {
    x: MARGIN_X,
    y: ctx.y,
    size: META,
    font,
    color: INK,
  });
  ctx.y -= 14;
  ctx.page.drawText('SUB: CONTAINER RELEASE ORDER', {
    x: MARGIN_X + 12,
    y: ctx.y,
    size: META,
    font: bold,
    color: INK,
  });
  ctx.y -= 16;

  drawLabelValue(ctx, 'SHIPPER', shipper, 120);
  drawLabelValue(ctx, 'BOOKING PARTY', bookingParty, 120);
  drawLabelValue(ctx, 'COMMODITY', commodity, 120);
  drawLabelValue(ctx, 'WEIGHT', weightText, 120);
  drawLabelValue(ctx, 'GEN/DG/OOG', '', 120);
  ctx.y -= 4;

  drawTwoColRow(ctx, 'PLACE OF RECEIPT', '', 'PORT OF LOADING', pol);
  drawTwoColRow(ctx, 'PORT OF DISCHARGE', pod, 'FINAL DESTINATION', finalDest);
  drawTwoColRow(ctx, 'VESSEL', vesselOnly, 'VOY', voyage);
  drawTwoColRow(ctx, 'ETA', eta, 'ETD', etd);
  drawTwoColRow(ctx, 'INLAND CUT OFF', '', 'LIST CUT', '');
  drawTwoColRow(ctx, 'SI CUT OFF', '', 'DOCUMENTS CUT', '');
  ctx.y -= 4;

  ensureSpace(ctx, 24);
  ctx.page.drawText('Our Surveyor Details:', {
    x: MARGIN_X,
    y: ctx.y,
    size: META,
    font: bold,
    color: INK,
  });
  ctx.y -= 12;
  drawLabelValue(ctx, 'CONTAINER NO.:', containerLine || '', 110);

  // T&C
  ensureSpace(ctx, 20);
  ctx.page.drawText('T&C', {
    x: MARGIN_X,
    y: ctx.y,
    size: META,
    font: bold,
    color: INK,
  });
  ctx.y -= 12;

  const tcIntro1 =
    'Loaded containers must be returned in safe and sound condition at our nominated site within stipulated free time ( 7 days ) , failing which detention / advancement fee will be levied as under.';
  for (const line of wrapText(font, tcIntro1, BODY, contentW, 4)) {
    ensureSpace(ctx, LINE_H);
    ctx.page.drawText(line, {
      x: MARGIN_X,
      y: ctx.y - BODY,
      size: BODY,
      font,
      color: INK,
    });
    ctx.y -= LINE_H;
  }
  ctx.y -= 2;
  for (const row of [
    "Size                    20' GP              40'HC",
    '1 - 7 Days              $0.00               $0.00',
    '8 - 14 Days             $10.00              $20.00',
    '15 - 21 Days            $20.00              $40.00',
    '22 - 28 Days            $40.00              $80.00',
    '29 Days and above       $80.00              $160.00',
  ]) {
    ensureSpace(ctx, LINE_H);
    ctx.page.drawText(row, {
      x: MARGIN_X,
      y: ctx.y - BODY,
      size: BODY,
      font: row.startsWith('Size') ? bold : font,
      color: INK,
    });
    ctx.y -= LINE_H;
  }
  ensureSpace(ctx, 8);
  ctx.page.drawLine({
    start: { x: MARGIN_X, y: ctx.y },
    end: { x: MARGIN_X + contentW, y: ctx.y },
    thickness: 0.5,
    color: RULE,
  });
  ctx.y -= 10;

  const tcIntro2 =
    'Loaded containers must be returned in safe and sound condition at our nominated site within stipulated free time ( 5 days ) , failing which detention / advancement fee will be levied as under.';
  for (const line of wrapText(font, tcIntro2, BODY, contentW, 4)) {
    ensureSpace(ctx, LINE_H);
    ctx.page.drawText(line, {
      x: MARGIN_X,
      y: ctx.y - BODY,
      size: BODY,
      font,
      color: INK,
    });
    ctx.y -= LINE_H;
  }
  ctx.y -= 2;
  for (const row of [
    'Size                    40RF                40FR',
    '1 - 5 Days              $0.00               $0.00',
    '6 - 14 Days             $40.00              $40.00',
    '15 - 21 Days            $60.00              $60.00',
    '22 - 28 Days            $80.00              $80.00',
    '29 Days and above       $100.00             $100.00',
  ]) {
    ensureSpace(ctx, LINE_H);
    ctx.page.drawText(row, {
      x: MARGIN_X,
      y: ctx.y - BODY,
      size: BODY,
      font: row.startsWith('Size') ? bold : font,
      color: INK,
    });
    ctx.y -= LINE_H;
  }
  ensureSpace(ctx, 8);
  ctx.page.drawLine({
    start: { x: MARGIN_X, y: ctx.y },
    end: { x: MARGIN_X + contentW, y: ctx.y },
    thickness: 0.5,
    color: RULE,
  });
  ctx.y -= 12;

  for (const term of terms) {
    const lines = wrapText(font, term, BODY, contentW, 6);
    ensureSpace(ctx, lines.length * LINE_H + 4);
    for (const line of lines) {
      ensureSpace(ctx, LINE_H);
      ctx.page.drawText(line, {
        x: MARGIN_X,
        y: ctx.y - BODY,
        size: BODY,
        font,
        color: INK,
      });
      ctx.y -= LINE_H;
    }
    ctx.y -= 3;
  }

  ensureSpace(ctx, 28);
  const disclaimer = 'THIS IS A SYSTEM GENERATED DOCUMENT AND DOES NOT REQUIRE ANY SIGNATURE.';
  ctx.page.drawText(disclaimer, {
    x: MARGIN_X + (contentW - measure(bold, disclaimer, BODY)) / 2,
    y: ctx.y - BODY,
    size: BODY,
    font: bold,
    color: INK,
  });
  ctx.y -= 20;

  // Stamp footers on all pages with accurate page count
  const totalPages = ctx.pageIndex;
  const pages = pdf.getPages();
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i]!;
    const footerCtx: PageCtx = {
      ...ctx,
      page: p,
      pageIndex: i + 1,
      totalPagesHint: totalPages,
    };
    drawFooter(footerCtx);
  }

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
