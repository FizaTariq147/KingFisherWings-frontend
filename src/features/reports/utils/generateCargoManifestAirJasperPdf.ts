import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const CARGO_MANIFEST_AIR_JASPER_CODE = 'CARGO_MANIFEST_AIR_JASPER_REPORT_FORMAT';

/** Portrait A4 matching Fresa cargo-manifest-air-jasper sample. */
const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN_X = 22;
const NAVY = rgb(0.055, 0.302, 0.584);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.12, 0.12, 0.12);
const HEADER_FILL = rgb(0.92, 0.94, 0.96);
const WHITE = rgb(1, 1, 1);
const ELLIPSIS = '...';
const BODY = 7.5;
const META = 8;
const HDR = 7;
const LINE_H = 9.5;
const PAD_X = 3;
const PAD_Y = 4;
const MAX_LINES = 16;
/** Larger than measured pin (~54×40) so org logo is readable. */
const LOGO_MAX_H = 62;
const LOGO_MAX_W = 140;
const FOOTER_RESERVE = 36;
const TITLE_H = 22;

const COL_HEADERS = [
  'HAWB NO.',
  'NO OF PCS',
  'WT.IN KG/LB',
  'SHIPPER NAME & ADDRESS',
  'CONSIGNEE NAME & ADDRESS',
  'NATURE OF GOODS / LIC NO.',
  'AGENT / DEST.',
] as const;

const COL_SHARES = [0.14, 0.07, 0.1, 0.21, 0.21, 0.15, 0.12] as const;

export function isCargoManifestAirJasperCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === CARGO_MANIFEST_AIR_JASPER_CODE) return true;
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty && `${twenty[1]}_FORMAT` === CARGO_MANIFEST_AIR_JASPER_CODE) return true;
  return needle.replace(/_20FORMAT$/, '_FORMAT') === CARGO_MANIFEST_AIR_JASPER_CODE;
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
  consignee: string;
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
        consignee: cells[4] || '',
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
      : 'BABU SECTOR PTLTD\n144/78B GKM TOWERS\nMUTHUSAMY STREET, NEAR A2B SIGNAL, NEELANKARAI\nCHENNAI TAMILNADU INDIA');
  const consignee =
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
      consignee,
      goods: buildCommodity(data),
      agentDest,
    },
  ];
}

/**
 * Dynamic Cargo Manifest Air Jasper:
 * larger letterhead logo, meta grid, 7-col cargo table with growing cells,
 * totals + simple footer — no measured clip/overlap.
 */
export async function generateCargoManifestAirJasperPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isCargoManifestAirJasperCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(code);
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
  const owner =
    pickField(data, demoGrid, [/Owner|Airline|Carrier/i], data.carrier) ||
    (!data.entityBound ? 'EMIRATES' : '');
  const flight =
    pickField(data, demoGrid, [/Flight|Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'EK9876/EK9876' : '');
  const flightDate = withDate(flight, jobDate || (!data.entityBound ? '20-FEB-19' : ''));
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

  const deliveryAgent = [
    companyName,
    companyAddress,
    companyPhone ? `PHONE: ${companyPhone}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const mawb = withDate(
    pickField(data, demoGrid, [/MAWB|MBL/i], data.mawbNo || data.bookingNo),
    jobDate || (!data.entityBound ? '18-FEB-19' : ''),
  );
  const job = withDate(
    pickField(data, demoGrid, [/Job/i], data.jobNumber),
    jobDate || (!data.entityBound ? '20-FEB-19' : ''),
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

  const labelW = 88;
  const valueW = colW - labelW - 8;

  const leftMeta: Array<[string, string]> = [
    ['Owner Operator', owner],
    ['Port of Loading', pol],
    ['Consolidator', consolidator],
    ['MAWB NO.', mawb],
  ];
  const rightMeta: Array<[string, string]> = [
    ['Flight No. / Date', flightDate],
    ['Port of Unloading', pou],
    ['Delivery Agent', deliveryAgent],
    ['JOB NO.', job],
  ];

  const measureMeta = (fields: Array<[string, string]>) => {
    let h = 0;
    for (const [, value] of fields) {
      const n = Math.max(1, wrapText(font, value, META, valueW, 8).length);
      h += META + 2 + n * (META + 1.5) + 3;
    }
    return h + 6;
  };

  type PreparedRow = { cells: string[][]; height: number };
  const prepared: PreparedRow[] = rows.map((row) => {
    const values = [
      row.hawb,
      row.pcs,
      row.weight,
      row.shipper,
      row.consignee,
      row.goods,
      row.agentDest,
    ];
    const cells = values.map((v, i) => wrapText(font, v, BODY, tableCols[i]! - PAD_X * 2, MAX_LINES));
    const lineCount = Math.max(1, ...cells.map((c) => c.length || 1));
    return { cells, height: Math.max(PAD_Y * 2 + lineCount * LINE_H, 26) };
  });

  const headerH = 28;
  const totalsH = 20;
  const pages: PreparedRow[][] = [];
  let bucket: PreparedRow[] = [];
  let used = 0;

  const letterheadEstimate = LOGO_MAX_H + 18;
  const metaH = Math.max(measureMeta(leftMeta), measureMeta(rightMeta));
  const firstBodyTop =
    PAGE_H - MARGIN_X - letterheadEstimate - TITLE_H - metaH - 8 - headerH;
  const contBodyTop = PAGE_H - MARGIN_X - 40 - headerH;
  const bodyFloor = MARGIN_X + FOOTER_RESERVE + totalsH + 8;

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

  const paintFooter = (page: PDFPage, pageIndex: number, pageCount: number) => {
    const y = MARGIN_X + 10;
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
    let y = PAGE_H - MARGIN_X - 6;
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
    const companyMaxW = Math.min(300, contentW * 0.5);
    const right = PAGE_W - MARGIN_X;
    let ry = y - 2;
    if (companyName) {
      const name = truncateToWidth(bold, companyName.toUpperCase(), 13, companyMaxW);
      page.drawText(name, {
        x: right - measure(bold, name, 13),
        y: ry - 13,
        size: 13,
        font: bold,
        color: NAVY,
      });
      ry -= 16;
    }
    for (const line of wrapText(
      font,
      [companyAddress, companyWeb ? `WEB : ${companyWeb}` : ''].filter(Boolean).join('\n'),
      7.5,
      companyMaxW,
      4,
    )) {
      page.drawText(line, {
        x: right - measure(font, line, 7.5),
        y: ry - 7.5,
        size: 7.5,
        font,
        color: MUTED,
      });
      ry -= 10;
    }
    for (const raw of [
      companyPhone ? `PHONE: ${companyPhone}` : '',
      companyEmail ? `EMAIL: ${companyEmail}` : '',
    ].filter(Boolean)) {
      const line = truncateToWidth(font, raw, 7.5, companyMaxW);
      page.drawText(line, {
        x: right - measure(font, line, 7.5),
        y: ry - 7.5,
        size: 7.5,
        font,
        color: MUTED,
      });
      ry -= 10;
    }
    return Math.min(y - (logo.image ? logoDrawH : 0), ry) - 8;
  };

  const paintTitle = (page: PDFPage, y: number): number => {
    page.drawRectangle({
      x: MARGIN_X,
      y: y - TITLE_H,
      width: contentW,
      height: TITLE_H,
      borderColor: RULE,
      borderWidth: 0.8,
    });
    const title = 'AIR CARGO MANIFEST';
    page.drawText(title, {
      x: MARGIN_X + (contentW - measure(bold, title, 11)) / 2,
      y: y - 15,
      size: 11,
      font: bold,
      color: INK,
    });
    return y - TITLE_H;
  };

  const paintMeta = (page: PDFPage, y: number, height: number) => {
    const paintBlock = (fields: Array<[string, string]>, x: number) => {
      page.drawRectangle({
        x,
        y: y - height,
        width: colW,
        height,
        borderColor: RULE,
        borderWidth: 0.7,
      });
      let cy = y - 8;
      for (const [label, value] of fields) {
        page.drawText(`${label} :`, {
          x: x + PAD_X,
          y: cy,
          size: META,
          font: bold,
          color: INK,
        });
        const lines = wrapText(font, value, META, valueW, 8);
        lines.forEach((line, i) => {
          page.drawText(line, {
            x: x + PAD_X + labelW,
            y: cy - i * (META + 1.5),
            size: META,
            font,
            color: INK,
          });
        });
        cy -= META + 2 + Math.max(1, lines.length) * (META + 1.5) + 3;
      }
    };
    paintBlock(leftMeta, MARGIN_X);
    paintBlock(rightMeta, MARGIN_X + colW);
    return y - height;
  };

  const paintTableHeader = (page: PDFPage, y: number): number => {
    page.drawRectangle({
      x: MARGIN_X,
      y: y - headerH,
      width: contentW,
      height: headerH,
      color: HEADER_FILL,
    });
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
          y: y - 10 - li * 9,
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
    const pcsLabel = `TOTAL: ${totalPcs || '—'}`;
    const wtLabel = totalWt ? formatWeight(totalWt) : '—';
    const hawbLabel = `TOTAL NO OF HAWB : ${rows.length}`;
    page.drawText(pcsLabel, {
      x: MARGIN_X + tableCols[0]! + PAD_X,
      y: bottom + 6,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText(wtLabel, {
      x: MARGIN_X + tableCols[0]! + tableCols[1]! + PAD_X,
      y: bottom + 6,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText(hawbLabel, {
      x: MARGIN_X + tableCols[0]! + tableCols[1]! + tableCols[2]! + PAD_X,
      y: bottom + 6,
      size: META,
      font: bold,
      color: INK,
    });
    // vertical dividers for totals alignment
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
    let y = paintLetterhead(page);
    y = paintTitle(page, y);
    if (pageIndex === 0) {
      y = paintMeta(page, y, metaH);
      y -= 6;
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
