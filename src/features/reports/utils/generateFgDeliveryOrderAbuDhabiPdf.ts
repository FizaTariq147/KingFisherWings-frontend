import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_DELIVERY_ORDER_ABU_DHABI_CODE = 'FG_DELIVERY_ORDER_ABU_DHABI';
export const FG_DELIVERY_ORDER_ABUDHABI_RPM_REF_808_CODE =
  'FG_DELIVERY_ORDER_ABUDHABI_RPM_REF_808';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN_X = 28;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const PANEL = rgb(235 / 255, 240 / 255, 244 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.28, 0.28, 0.28);
const RULE = rgb(0.15, 0.15, 0.15);
const ELLIPSIS = '...';
const BODY = 7;
const META = 7.5;
const HDR = 5.5;
const LINE_H = 9;
const PAD_X = 2;
const PAD_Y = 3;
const MAX_LINES = 14;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;
const TITLE_SIZE = 14;
const LABEL_W = 98;
const COL_GAP = 8;

const CARGO_HEADERS = [
  'Container',
  'Size',
  'No of Pkgs',
  'Description of Goods',
  'Volume',
  'Net Weight',
  'G.Weight',
  'V.Weight',
] as const;
const CARGO_SHARES = [0.14, 0.08, 0.1, 0.3, 0.09, 0.11, 0.1, 0.08] as const;

const TERMS = [
  'Kindly Collect all Dues before giving delivery of the Cargo/Container.',
  'Discrepancy/ Damages if any should be notified before taking delivery of Cargo/Container.',
  'Delivery Order is Valid as per Master Carriers Delivery Order Validity.',
] as const;

const DEAR_SIR = [
  'With reference to the above shipment, we request you to Deliver the cargo to against collection of your necessary charges.',
  'The Original Master B/L is already surrendered at the Port of Loading. Enclosed please find the copy of HBL duly endorsed by us for your reference.',
] as const;

export function isFgDeliveryOrderAbuDhabiCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === FG_DELIVERY_ORDER_ABU_DHABI_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_ABUDHABI_RPM_REF_808_CODE) return true;
  if (needle.includes('DELIVERY_ORDER') && needle.includes('ABU') && needle.includes('DHABI')) {
    return true;
  }
  return needle.includes('DELIVERY_ORDER') && needle.includes('808');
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
      if (v && v !== '—') return v;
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
 * FG Delivery Order Abu Dhabi (rpm_ref_808) — org letterhead, DELIVERY ORDER,
 * To/Consignee + D/O meta grid, 8-col cargo with Seal + Marks, Dear Sir letter,
 * terms, authorised signatory, Printed By footer. Growing wrap cells.
 */
export async function generateFgDeliveryOrderAbuDhabiPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgDeliveryOrderAbuDhabiCode(code)) return null;

  const layout =
    getDeliveryOrderFormatUiLayout(FG_DELIVERY_ORDER_ABU_DHABI_CODE) ||
    getDeliveryOrderFormatUiLayout(code);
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

  const consignee = partyBlock(
    data.consigneeLines?.length
      ? data.consigneeLines
      : data.billToName
        ? [data.billToName, data.billToAddress || ''].filter(Boolean)
        : undefined,
    'AL NASER TRADING COMPANY LLC',
    data.entityBound,
  );

  const doNo =
    pickField(data, demoGrid, [/D\/O No|DO No|Delivery Order No/i], data.invoiceNo) ||
    (!data.entityBound ? '/' : '');
  const freightAmount =
    pickField(
      data,
      demoGrid,
      [/Freight Amount/i],
      (data as { freightAmount?: string; grandTotal?: string; totalAmount?: string })
        .freightAmount ||
        (data as { grandTotal?: string }).grandTotal ||
        (data as { totalAmount?: string }).totalAmount,
    ) || (!data.entityBound ? '8,784.00' : '');
  const cha = pickField(data, demoGrid, [/^CHA$/i], '') || '';
  const jobNo =
    pickField(data, demoGrid, [/Job No|Job Ref/i], data.shipmentNumber || data.invoiceNo) ||
    (!data.entityBound ? 'CEXP190150 / 29-JAN-19' : '');
  const hbl =
    pickField(data, demoGrid, [/HBL/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? 'PLMAAJEA00081 / 28-JAN-19' : '');
  const mbl =
    pickField(data, demoGrid, [/MBL/i], data.mawbNo) ||
    (!data.entityBound ? 'MBLCOPY87667888 / 28-JAN-19' : '');
  const placeOfReceipt =
    pickField(data, demoGrid, [/Place of Receipt/i], data.placeOfReceipt) || '';
  const por =
    pickField(data, demoGrid, [/^POR$/i], data.placeOfReceipt || data.pol || data.portOfLoading) ||
    (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : '');
  const pol =
    pickField(data, demoGrid, [/^POL$|Port of Loading/i], data.pol || data.portOfLoading) ||
    (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : '');
  const pod =
    pickField(data, demoGrid, [/^POD$|Port of Discharge/i], data.pod || data.portOfDischarge) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const pof =
    pickField(data, demoGrid, [/^POF$|Final Destination/i], data.pod) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const placeOfDelivery =
    pickField(data, demoGrid, [/Place of Delivery/i], data.placeOfDelivery) ||
    (!data.entityBound ? 'ABU DHABI, UAE' : '');
  const etd =
    pickField(data, demoGrid, [/^ETD/i], data.etd) || (!data.entityBound ? '29-JAN-19' : '');
  const eta =
    pickField(data, demoGrid, [/^ETA/i], data.eta) || (!data.entityBound ? '07-FEB-19' : '');
  const vessel =
    pickField(data, demoGrid, [/Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'EVERGREEN MARINE / 9887' : '');
  const ppCc =
    pickField(
      data,
      demoGrid,
      [/PP\/CC|Freight Terms|Prepaid/i],
      (data as { freightTerms?: string }).freightTerms,
    ) || (!data.entityBound ? 'PREPAID' : '');
  const igmNo = pickField(data, demoGrid, [/IGM/i], data.igmNo) || '';
  const lineSubline =
    pickField(data, demoGrid, [/Line\s*\/?\s*Subline|Subline/i], '') ||
    (!data.entityBound ? '/' : '');
  const stuffingDate = pickField(data, demoGrid, [/Stuffing/i], '') || '';
  const destuffingDate = pickField(data, demoGrid, [/Destuffing/i], '') || '';
  const remarksField =
    pickField(data, demoGrid, [/^Remarks$/i], data.remarks) ||
    (!data.entityBound ? '' : safePdfText(data.remarks || '', ''));
  const serviceType =
    pickField(
      data,
      demoGrid,
      [/Service Type/i],
      (data as { serviceType?: string }).serviceType,
    ) || (!data.entityBound ? 'FCL' : '');

  const metaLeft: Array<[string, string]> = [
    ['Consignee', consignee],
    ['Freight Amount', freightAmount],
    ['CHA', cha],
    ['HBL No', hbl],
    ['Place of Receipt', placeOfReceipt],
    ['POL', pol],
    ['POF', pof],
    ['ETD', etd],
    ['Vessel / Voyage', vessel],
    ['IGM No', igmNo],
    ['Stuffing Date', stuffingDate],
    ['Remarks', remarksField],
  ];
  const metaRight: Array<[string, string]> = [
    ['D/O No', doNo],
    ['', ''],
    ['Job No', jobNo],
    ['MBL No', mbl],
    ['POR', por],
    ['POD', pod],
    ['Place of Delivery', placeOfDelivery],
    ['ETA', eta],
    ['PP/CC', ppCc],
    ['Line / Subline No', lineSubline],
    ['Destuffing Date', destuffingDate],
    ['Service Type', serviceType],
  ];

  type CargoRow = {
    container: string;
    size: string;
    pkgs: string;
    description: string;
    volume: string;
    net: string;
    gross: string;
    vWeight: string;
    sealNo: string;
  };

  const fromTable = (data.tableRows || [])
    .map((row) => {
      const cells = row.map((c) => safePdfText(c || '', '').trim());
      if (!cells.some(Boolean)) return null;
      return {
        container: cells[0] || '',
        size: cells[1] || '',
        pkgs: cells[2] || '',
        description: cells[3] || cells[6] || '',
        volume: cells[4] || cells[3] || '',
        net: cells[5] || cells[4] || '',
        gross: cells[6] || cells[5] || '',
        vWeight: cells[7] || '',
        sealNo: '',
      } satisfies CargoRow;
    })
    .filter((r): r is CargoRow => Boolean(r));

  const commodity = safePdfText(
    data.commodity || '',
    data.entityBound
      ? ''
      : "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  );
  const sealNo = safePdfText(data.sealNo || '', data.entityBound ? '' : 'SL345566');
  const marks = safePdfText(data.marks || '', data.entityBound ? '' : 'NIL MARKS');

  const cargoRows: CargoRow[] = fromTable.length
    ? fromTable.map((r, i) => (i === 0 && !r.sealNo ? { ...r, sealNo } : r))
    : data.entityBound && !data.containerNo && !commodity
      ? []
      : [
          {
            container: safePdfText(data.containerNo || '', data.entityBound ? '' : 'ABCU9877666'),
            size: safePdfText(data.containerType || '', data.entityBound ? '' : "20' DC"),
            pkgs: safePdfText(
              data.pieces || '',
              data.entityBound ? '' : '125 PACKAGES',
            ),
            description: commodity,
            volume: safePdfText(data.measurement || '', data.entityBound ? '' : '24.000'),
            net: safePdfText(
              (data as { netWeight?: string }).netWeight || '',
              data.entityBound ? '' : '17,000.000',
            ),
            gross: safePdfText(data.grossWeight || '', data.entityBound ? '' : '18,000.000'),
            vWeight: '',
            sealNo,
          },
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
  const halfW = (contentW - COL_GAP) / 2;
  const valueW = halfW - LABEL_W - 4;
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
    const nameLines = wrapText(bold, companyName.toUpperCase(), 11, companyMaxW, 2);
    nameLines.forEach((line, i) => {
      page.drawText(line, {
        x: rightEdge - measure(bold, line, 11),
        y: ry - 11 - i * 12,
        size: 11,
        font: bold,
        color: NAVY,
      });
    });
    ry -= nameLines.length * 12 + 2;
  }
  for (const raw of [companyAddress, companyPhone, companyEmail, companyWeb].filter(Boolean)) {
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
  y = Math.min(y - (logo.image ? logoDrawH : 24), ry) - 10;

  // Title
  const title = 'DELIVERY ORDER';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - TITLE_SIZE,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  y -= TITLE_SIZE + 10;

  page.drawText('To', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  y -= 12;

  // Meta grid — growing wrap (Consignee can span multiple lines)
  const rowCount = Math.max(metaLeft.length, metaRight.length);
  for (let i = 0; i < rowCount; i++) {
    const left = metaLeft[i] || (['', ''] as [string, string]);
    const right = metaRight[i] || (['', ''] as [string, string]);
    const leftLines = left[0]
      ? wrapText(font, left[1], BODY, valueW, left[0] === 'Consignee' ? 4 : 2)
      : [];
    const rightLines = right[0] ? wrapText(font, right[1], BODY, valueW, 2) : [];
    const rowH = Math.max(1, leftLines.length, rightLines.length) * LINE_H;

    if (left[0]) {
      page.drawText(`${left[0]} :`, {
        x: MARGIN_X,
        y,
        size: BODY,
        font: bold,
        color: INK,
      });
      leftLines.forEach((line, li) => {
        page.drawText(line, {
          x: MARGIN_X + LABEL_W,
          y: y - li * LINE_H,
          size: BODY,
          font,
          color: INK,
        });
      });
    }
    if (right[0]) {
      const rx = MARGIN_X + halfW + COL_GAP;
      page.drawText(`${right[0]} :`, {
        x: rx,
        y,
        size: BODY,
        font: bold,
        color: INK,
      });
      rightLines.forEach((line, li) => {
        page.drawText(line, {
          x: rx + LABEL_W,
          y: y - li * LINE_H,
          size: BODY,
          font,
          color: INK,
        });
      });
    }
    y -= rowH + (i === 0 ? 2 : 1);
  }
  y -= 6;

  // Cargo table
  const headerH = 18;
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
      wrapText(bold, label, HDR, w - PAD_X * 2, 2).forEach((line, li) => {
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
        r.size,
        r.pkgs,
        r.description,
        r.volume,
        r.net,
        r.gross,
        r.vWeight,
      ])
    : [['', '', '', '', '', '', '', '']];
  const heights: number[] = [headerH];
  const sealExtras: string[] = cargoRows.map((r) =>
    r.sealNo ? `Seal No. : ${r.sealNo}` : '',
  );
  for (let ri = 0; ri < cellsList.length; ri++) {
    const cells = cellsList[ri]!;
    const wrapped = cells.map((cell, i) =>
      wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 8),
    );
    const descLines = Math.max(1, ...wrapped.map((l) => l.length || 1));
    const sealExtra = sealExtras[ri] ? LINE_H + 2 : 0;
    heights.push(PAD_Y * 2 + descLines * (BODY + 1.2) + sealExtra);
  }
  {
    let cy = y - headerH;
    cellsList.forEach((cells, ri) => {
      const rh = heights[ri + 1]!;
      cells.forEach((cell, i) => {
        if (!cell) return;
        const lines = wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 8);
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
      if (sealExtras[ri]) {
        page.drawText(sealExtras[ri]!, {
          x: MARGIN_X + PAD_X,
          y: cy - rh + PAD_Y + 2,
          size: BODY,
          font,
          color: INK,
        });
      }
      cy -= rh;
    });
    drawTableGrid(page, MARGIN_X, y, contentW, heights, cargoW);
    y -= heights.reduce((a, b) => a + b, 0) + 8;
  }

  // Marks & Numbers
  page.drawText('Marks & Numbers :', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText(truncateToWidth(font, marks || '', BODY, contentW - 100), {
    x: MARGIN_X + 100,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 14;

  // Dear Sir letter
  page.drawText('Dear Sir,', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  y -= 11;
  for (const para of DEAR_SIR) {
    for (const line of wrapText(font, para, BODY, contentW, 4)) {
      page.drawText(line, {
        x: MARGIN_X,
        y,
        size: BODY,
        font,
        color: INK,
      });
      y -= LINE_H;
    }
    y -= 2;
  }
  y -= 4;

  // Terms
  page.drawText('Terms and Conditions', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  y -= 11;
  TERMS.forEach((term, i) => {
    for (const line of wrapText(font, `${i + 1}.${term}`, BODY, contentW, 2)) {
      page.drawText(line, {
        x: MARGIN_X,
        y,
        size: BODY,
        font,
        color: INK,
      });
      y -= LINE_H;
    }
  });
  y -= 14;

  // Company + Authorised Signatory
  const signName = companyName || (!data.entityBound ? 'KingFisher Logistic' : '');
  if (signName) {
    page.drawText(truncateToWidth(bold, signName.toUpperCase(), META, contentW * 0.5), {
      x: MARGIN_X,
      y,
      size: META,
      font: bold,
      color: INK,
    });
  }
  y -= 28;
  page.drawText('Authorised Signatory', {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 16;
  page.drawText('Kindly collect all your dues before giving delivery of the cargo.', {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: INK,
  });

  // Printed footer
  const footerY = 18;
  const left = `Printed By : ${printedBy || '—'}`;
  const mid = `Printed Date : ${printedDate}`;
  const powered = 'Powered by KingFisher Wings';
  page.drawText(truncateToWidth(font, left, 7, contentW * 0.34), {
    x: MARGIN_X,
    y: footerY,
    size: 7,
    font,
    color: MUTED,
  });
  page.drawText(truncateToWidth(font, mid, 7, contentW * 0.36), {
    x: MARGIN_X + contentW * 0.34,
    y: footerY,
    size: 7,
    font,
    color: MUTED,
  });
  page.drawText(truncateToWidth(font, powered, 7, contentW * 0.3), {
    x: PAGE_W - MARGIN_X - measure(font, powered, 7),
    y: footerY,
    size: 7,
    font,
    color: MUTED,
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
