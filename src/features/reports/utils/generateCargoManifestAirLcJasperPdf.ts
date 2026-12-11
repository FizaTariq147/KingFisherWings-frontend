import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const CARGO_MANIFEST_AIR_LC_JASPER_CODE =
  'CARGO_MANIFEST_AIR_LC_JASPER_REPORT_FORMAT';

/** Portrait A4 matching Fresa cargo-manifest-air-lc-jasper sample UI. */
const PAGE_W = 595;
const PAGE_H = 842;
const BORDER_INSET = 14;
const MARGIN_X = 24;
const NAVY = rgb(0.055, 0.302, 0.584);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.12, 0.12, 0.12);
const ELLIPSIS = '...';
const BODY = 7.5;
const META = 8;
const HDR = 7;
const LINE_H = 10;
const PAD_X = 4;
const PAD_Y = 5;
const MAX_LINES = 18;
/** Letterhead logo — slightly larger so it reads inside the header box. */
const LOGO_MAX_H = 56;
const LOGO_MAX_W = 112;
const HEADER_PAD = 10;
const FOOTER_RESERVE = 34;
const REF_ROW_H = 22;

const COL_HEADERS = [
  'HAWB NO.',
  'NO OF PCS',
  'WT IN KGS',
  'SHIPPER NAME & ADDRESS',
  'NOTIFY PARTY NAME & ADDRESS',
  'NATURE OF GOODS / LIC NO.',
  'AGENT / DEST.',
] as const;

const COL_SHARES = [0.15, 0.07, 0.09, 0.21, 0.21, 0.15, 0.12] as const;

export function isCargoManifestAirLcJasperCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === CARGO_MANIFEST_AIR_LC_JASPER_CODE) return true;
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty && `${twenty[1]}_FORMAT` === CARGO_MANIFEST_AIR_LC_JASPER_CODE) return true;
  return needle.replace(/_20FORMAT$/, '_FORMAT') === CARGO_MANIFEST_AIR_LC_JASPER_CODE;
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

function parseNum(raw: string | undefined): number {
  if (!raw) return 0;
  const n = Number(String(raw).replace(/,/g, '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function formatWeight(n: number): string {
  if (!n) return '';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
}

function buildCommodity(data: InvoiceFormatPdfData): string {
  const raw = safePdfText(data.commodity || '', '').trim();
  if (!raw) return data.entityBound ? '' : 'STC: PAPER CUPS';
  return /^STC:/i.test(raw) ? raw : `STC: ${raw}`;
}

type CargoRow = {
  hawb: string;
  pcs: string;
  weight: string;
  shipper: string;
  notify: string;
  goods: string;
  agentDest: string;
};

function buildRows(data: InvoiceFormatPdfData, agentDest: string): CargoRow[] {
  const fromTable = (data.tableRows || [])
    .map((row) => {
      const cells = row.map((c) => safePdfText(c || '', '').trim());
      if (!cells.some(Boolean)) return null;
      return {
        hawb: cells[0] || '',
        pcs: cells[1] || '',
        weight: cells[2] || '',
        shipper: cells[3] || '',
        notify: cells[4] || '',
        goods: cells[5] || '',
        agentDest: cells[6] || agentDest,
      } satisfies CargoRow;
    })
    .filter((r): r is CargoRow => Boolean(r));

  if (fromTable.length) return fromTable;

  const shipper =
    partyLines(data.shipperLines) ||
    (data.entityBound
      ? ''
      : 'BABU SECTOR PTLTD\n14A/15B GKM TOWERS\nMUTHUSAMY STREET, NEAR A2B SIGNAL, NEELANKARAI\nCHENNAI TAMILNADU INDIA');
  const notify =
    partyLines(data.notifyLines) ||
    partyLines(data.consigneeLines) ||
    (data.entityBound
      ? ''
      : 'AL NASER TRADING COMPANY LLC\n30 AL MAKTHOOM BUILDING\nNEAR MUBARAK CENTRE ROUND ABOUT\nAL NABHA SHARJAH\nUNITED ARAB EMIRATES');

  return [
    {
      hawb: safePdfText(data.hawbNo || data.hblNo || '', data.entityBound ? '' : 'MAA/DXB/1900014'),
      pcs: safePdfText(data.pieces || '', data.entityBound ? '' : '100'),
      weight: safePdfText(data.grossWeight || '', data.entityBound ? '' : '1,250.000'),
      shipper,
      notify,
      goods: buildCommodity(data),
      agentDest,
    },
  ];
}

/**
 * Dynamic Cargo Manifest Air LC Jasper — same UI as the Fresa sample
 * (underlined title, DE-CONSOLIDATOR, notify column) with growing cells so
 * shipper/notify/consolidator text is not truncated or pressed into borders.
 */
export async function generateCargoManifestAirLcJasperPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isCargoManifestAirLcJasperCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(code);
  const demoGrid = layout?.demo?.fieldGrid;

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
  const owner =
    pickField(data, demoGrid, [/Owner|Airline|Carrier/i], data.carrier) ||
    (!data.entityBound ? 'EMIRATES' : '');
  const flight =
    pickField(data, demoGrid, [/Flight|Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'EK9876/EK9876' : '');
  const flightDate = withDate(
    flight,
    safePdfText(data.etd || '', '') || (!data.entityBound ? '20-FEB-19' : ''),
  );
  const pol =
    pickField(data, demoGrid, [/Port of Loading|POL/i], data.pol || data.portOfLoading) ||
    (!data.entityBound ? 'CHENNAI, INDIA' : '');
  const pou =
    pickField(
      data,
      demoGrid,
      [/Port of Unloading|Port of Discharge|Port of Arrival|POD/i],
      data.pod || data.portOfDischarge,
    ) || (!data.entityBound ? 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES' : '');

  const consolidator = [
    companyName,
    companyAddress,
    companyPhone ? `PHONE: ${companyPhone}` : '',
    companyEmail ? `EMAIL: ${companyEmail}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const deConsolidator = [
    companyName,
    companyAddress,
    companyPhone ? `PHONE: ${companyPhone}` : '',
    companyEmail ? `EMAIL: ${companyEmail}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const mawb = withDate(
    pickField(data, demoGrid, [/MAWB|MBL/i], data.mawbNo || data.bookingNo),
    jobDate || (!data.entityBound ? '18-FEB-19' : ''),
  );
  const job = withDate(
    pickField(data, demoGrid, [/Job/i], data.jobNumber),
    safePdfText(data.etd || '', '') || (!data.entityBound ? '20-FEB-19' : ''),
  );

  const destShort =
    safePdfText(data.placeOfDelivery || '', '').trim() ||
    (!data.entityBound ? 'DXB' : '');
  const agentDest = [companyName, destShort].filter(Boolean).join('\n');

  const rows = buildRows(data, agentDest);
  const totalPcs = rows.reduce((sum, r) => sum + parseNum(r.pcs), 0);
  const totalWt = rows.reduce((sum, r) => sum + parseNum(r.weight), 0);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const contentW = PAGE_W - MARGIN_X * 2;
  const colW = contentW / 2;
  const tableCols = COL_SHARES.map((s) => contentW * s);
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

  const labelW = 92;
  const valueW = colW - labelW - 10;

  const leftMeta: Array<[string, string]> = [
    ['OWNER OPERATOR', owner],
    ['PORT OF LOADING', pol],
    ['CONSOLIDATOR', consolidator],
  ];
  const rightMeta: Array<[string, string]> = [
    ['FLIGHT NO. / DATE', flightDate],
    ['PORT OF UNLOADING', pou],
    ['DE-CONSOLIDATOR', deConsolidator],
  ];

  const measureMeta = (fields: Array<[string, string]>) => {
    let h = 0;
    for (const [, value] of fields) {
      const n = Math.max(1, wrapText(font, value, META, valueW, 10).length);
      h += META + 2 + n * (META + 1.5) + 4;
    }
    return h + 8;
  };

  type PreparedRow = { cells: string[][]; height: number };
  const prepared: PreparedRow[] = rows.map((row) => {
    const values = [
      row.hawb,
      row.pcs,
      row.weight,
      row.shipper,
      row.notify,
      row.goods,
      row.agentDest,
    ];
    const cells = values.map((v, i) =>
      wrapText(font, v, BODY, tableCols[i]! - PAD_X * 2, MAX_LINES),
    );
    const lineCount = Math.max(1, ...cells.map((c) => c.length || 1));
    return { cells, height: Math.max(PAD_Y * 2 + lineCount * LINE_H, 28) };
  });

  const headerH = 30;
  const totalsH = 22;
  const pages: PreparedRow[][] = [];
  let bucket: PreparedRow[] = [];
  let used = 0;

  const letterheadEstimate = LOGO_MAX_H + HEADER_PAD * 2 + 44; // padded logo/company + title
  const metaH = Math.max(measureMeta(leftMeta), measureMeta(rightMeta));
  const firstBodyTop =
    PAGE_H - BORDER_INSET - letterheadEstimate - metaH - REF_ROW_H - 10 - headerH;
  const contBodyTop = PAGE_H - BORDER_INSET - 48 - headerH;
  const bodyFloor = BORDER_INSET + FOOTER_RESERVE + totalsH + 8;

  let available = firstBodyTop - bodyFloor;
  for (const row of prepared) {
    if (bucket.length && used + row.height > available) {
      pages.push(bucket);
      bucket = [];
      used = 0;
      available = contBodyTop - bodyFloor;
    }
    bucket.push(row);
    used += row.height;
  }
  if (bucket.length) pages.push(bucket);
  if (!pages.length) pages.push([]);

  const paintPageBorder = (page: PDFPage) => {
    page.drawRectangle({
      x: BORDER_INSET,
      y: BORDER_INSET,
      width: PAGE_W - BORDER_INSET * 2,
      height: PAGE_H - BORDER_INSET * 2,
      borderColor: RULE,
      borderWidth: 1.15,
    });
  };

  const paintFooter = (page: PDFPage, pageIndex: number, pageCount: number) => {
    const y = BORDER_INSET + 8;
    const size = 7;
    const left = `Printed By : ${printedBy || '—'}`;
    const mid = `Printed Date : ${printedDate}`;
    const powered = 'Powered By : KingFisher Wings';
    const pageLabel = `Page ${pageIndex + 1} of ${pageCount}`;
    page.drawText(truncateToWidth(font, left, size, contentW * 0.28), {
      x: MARGIN_X,
      y,
      size,
      font,
      color: MUTED,
    });
    const midText = truncateToWidth(font, mid, size, contentW * 0.28);
    page.drawText(midText, {
      x: MARGIN_X + contentW * 0.3,
      y,
      size,
      font,
      color: MUTED,
    });
    page.drawText(truncateToWidth(font, powered, size, contentW * 0.28), {
      x: MARGIN_X + contentW * 0.58,
      y,
      size,
      font,
      color: MUTED,
    });
    page.drawText(pageLabel, {
      x: MARGIN_X + contentW - measure(bold, pageLabel, size),
      y,
      size,
      font: bold,
      color: MUTED,
    });
  };

  const paintLetterhead = (page: PDFPage): number => {
    const headerTop = PAGE_H - BORDER_INSET - 4;
    const innerLeft = MARGIN_X + HEADER_PAD;
    const innerRight = PAGE_W - MARGIN_X - HEADER_PAD;
    const innerW = innerRight - innerLeft;
    let y = headerTop - HEADER_PAD;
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
        x: innerLeft,
        y: y - logoDrawH,
        width: logoDrawW,
        height: logoDrawH,
      });
    }
    const companyMaxW = Math.min(280, innerW * 0.48);
    let ry = y - 2;
    if (companyName) {
      const name = truncateToWidth(bold, companyName.toUpperCase(), 12, companyMaxW);
      page.drawText(name, {
        x: innerRight - measure(bold, name, 12),
        y: ry - 12,
        size: 12,
        font: bold,
        color: NAVY,
      });
      ry -= 15;
    }
    for (const line of wrapText(
      font,
      [companyAddress, companyWeb ? `WEB : ${companyWeb}` : ''].filter(Boolean).join('\n'),
      7,
      companyMaxW,
      4,
    )) {
      page.drawText(line, {
        x: innerRight - measure(font, line, 7),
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
        x: innerRight - measure(font, line, 7),
        y: ry - 7,
        size: 7,
        font,
        color: MUTED,
      });
      ry -= 9;
    }
    const contentBottom = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 8;

    // Title inside the same header box
    const title = 'AIR CARGO MANIFEST';
    const tw = measure(bold, title, 12);
    const titleY = contentBottom - 6;
    page.drawText(title, {
      x: MARGIN_X + (contentW - tw) / 2,
      y: titleY - 12,
      size: 12,
      font: bold,
      color: INK,
    });
    const underlineY = titleY - 16;
    page.drawLine({
      start: { x: MARGIN_X + (contentW - tw) / 2 - 4, y: underlineY },
      end: { x: MARGIN_X + (contentW + tw) / 2 + 4, y: underlineY },
      thickness: 0.8,
      color: RULE,
    });
    const headerBottom = underlineY - HEADER_PAD;

    // Border box around letterhead + title
    page.drawRectangle({
      x: MARGIN_X,
      y: headerBottom,
      width: contentW,
      height: headerTop - headerBottom,
      borderColor: RULE,
      borderWidth: 0.9,
    });

    return headerBottom - 4;
  };

  const paintMeta = (page: PDFPage, y: number, height: number) => {
    // One outer box with a clear vertical divider between left/right job details.
    page.drawRectangle({
      x: MARGIN_X,
      y: y - height,
      width: contentW,
      height,
      borderColor: RULE,
      borderWidth: 0.85,
    });
    page.drawLine({
      start: { x: MARGIN_X + colW, y: y - height },
      end: { x: MARGIN_X + colW, y },
      thickness: 0.85,
      color: RULE,
    });

    const paintBlock = (fields: Array<[string, string]>, x: number) => {
      let cy = y - 9;
      for (const [label, value] of fields) {
        page.drawText(`${label} :`, {
          x: x + PAD_X,
          y: cy,
          size: META,
          font: bold,
          color: INK,
        });
        const lines = wrapText(font, value, META, valueW, 10);
        lines.forEach((line, i) => {
          page.drawText(line, {
            x: x + PAD_X + labelW,
            y: cy - i * (META + 1.5),
            size: META,
            font,
            color: INK,
          });
        });
        cy -= META + 2 + Math.max(1, lines.length) * (META + 1.5) + 4;
      }
    };
    paintBlock(leftMeta, MARGIN_X);
    paintBlock(rightMeta, MARGIN_X + colW);
    return y - height;
  };

  const paintRefRow = (page: PDFPage, y: number): number => {
    const bottom = y - REF_ROW_H;
    // Two adjacent cells so the MAWB | JOB vertical divider always paints.
    page.drawRectangle({
      x: MARGIN_X,
      y: bottom,
      width: colW,
      height: REF_ROW_H,
      borderColor: RULE,
      borderWidth: 0.85,
    });
    page.drawRectangle({
      x: MARGIN_X + colW,
      y: bottom,
      width: colW,
      height: REF_ROW_H,
      borderColor: RULE,
      borderWidth: 0.85,
    });
    const leftLabel = 'MAWB NO. :';
    const rightLabel = 'JOB NO. :';
    page.drawText(leftLabel, {
      x: MARGIN_X + PAD_X,
      y: bottom + 7,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText(truncateToWidth(font, mawb, META, colW - labelW - 12), {
      x: MARGIN_X + PAD_X + labelW,
      y: bottom + 7,
      size: META,
      font,
      color: INK,
    });
    page.drawText(rightLabel, {
      x: MARGIN_X + colW + PAD_X,
      y: bottom + 7,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText(truncateToWidth(font, job, META, colW - labelW - 12), {
      x: MARGIN_X + colW + PAD_X + labelW,
      y: bottom + 7,
      size: META,
      font,
      color: INK,
    });
    return bottom;
  };

  const paintTableHeader = (page: PDFPage, y: number): number => {
    page.drawRectangle({
      x: MARGIN_X,
      y: y - headerH,
      width: contentW,
      height: headerH,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    let x = MARGIN_X;
    COL_HEADERS.forEach((label, i) => {
      const w = tableCols[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: y - headerH },
          end: { x, y },
          thickness: 0.45,
          color: RULE,
        });
      }
      const lines = wrapText(bold, label, HDR, w - PAD_X * 2, 3);
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + PAD_X,
          y: y - 11 - li * 9,
          size: HDR,
          font: bold,
          color: INK,
        });
      });
      x += w;
    });
    return y - headerH;
  };

  const paintRow = (page: PDFPage, y: number, row: PreparedRow): number => {
    const bottom = y - row.height;
    page.drawRectangle({
      x: MARGIN_X,
      y: bottom,
      width: contentW,
      height: row.height,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    let x = MARGIN_X;
    row.cells.forEach((lines, i) => {
      const w = tableCols[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: bottom },
          end: { x, y },
          thickness: 0.4,
          color: RULE,
        });
      }
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + PAD_X,
          y: y - PAD_Y - BODY - li * LINE_H,
          size: BODY,
          font,
          color: INK,
        });
      });
      x += w;
    });
    return bottom;
  };

  const paintTotals = (page: PDFPage, y: number) => {
    const bottom = y - totalsH;
    page.drawRectangle({
      x: MARGIN_X,
      y: bottom,
      width: contentW,
      height: totalsH,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    page.drawText('TOTAL', {
      x: MARGIN_X + PAD_X,
      y: bottom + 7,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText(String(totalPcs || '—'), {
      x: MARGIN_X + tableCols[0]! + PAD_X,
      y: bottom + 7,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText(totalWt ? formatWeight(totalWt) : '—', {
      x: MARGIN_X + tableCols[0]! + tableCols[1]! + PAD_X,
      y: bottom + 7,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText(`TOTAL NO OF HAWB : ${rows.length}`, {
      x: MARGIN_X + tableCols[0]! + tableCols[1]! + tableCols[2]! + PAD_X,
      y: bottom + 7,
      size: META,
      font: bold,
      color: INK,
    });
    let x = MARGIN_X;
    for (let i = 0; i < 3; i++) {
      x += tableCols[i]!;
      page.drawLine({
        start: { x, y: bottom },
        end: { x, y },
        thickness: 0.4,
        color: RULE,
      });
    }
    return bottom;
  };

  pages.forEach((pageRows, pageIndex) => {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    paintPageBorder(page);
    let y = paintLetterhead(page);
    if (pageIndex === 0) {
      y = paintMeta(page, y, metaH);
      y = paintRefRow(page, y);
      y -= 4;
    } else {
      y -= 6;
    }
    y = paintTableHeader(page, y);
    for (const row of pageRows) {
      y = paintRow(page, y, row);
    }
    if (pageIndex === pages.length - 1) {
      y = paintTotals(page, y);
    }
    paintFooter(page, pageIndex, pages.length);
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
