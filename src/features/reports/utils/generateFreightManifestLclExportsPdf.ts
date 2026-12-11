import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FREIGHT_MANIFEST_LCL_EXPORTS_CODE =
  'FREIGHT_MANIFEST_LCL_EXPORTS_REPORT_FORMAT';

/**
 * Landscape A4 — matches Fresa
 * freight-manifest-lcl-exports-report-format.pdf (rotated landscape face).
 */
const PAGE_W = 841.89;
const PAGE_H = 595.28;
/** Outer content inset — pin page border sits just inside the MediaBox. */
const BORDER_INSET = 14;
const MARGIN_X = 22;
const MARGIN_BOTTOM = 40;
const NAVY = rgb(0.05, 0.2, 0.45);
const INK = rgb(0.05, 0.05, 0.05);
const MUTED = rgb(0.32, 0.32, 0.32);
const RULE = rgb(0.05, 0.05, 0.05);
const META_BOX_FILL = rgb(0.97, 0.97, 0.97);
const ELLIPSIS = '...';
const BODY_SIZE = 7;
const META_SIZE = 7.5;
const HEADER_SIZE = 7;
const LINE_H = 8.2;
const CELL_PAD_X = 2;
const CELL_PAD_Y = 2.5;
const MAX_CELL_LINES = 14;
/** Readable letterhead mark (pin logo box is tiny; branding size is an allowed delta). */
const LOGO_MAX_H = 52;
/** Extra space under the top rule of the job-detail meta box. */
const META_TOP_PAD = 10;
const META_BOTTOM_PAD = 6;

/**
 * Table columns:
 * BL No. | Origin | Dest. | Shipper | Consignee | Commodity | Marks |
 * No. of Pcs | G.Weight | Volume | Charges | Remarks
 *
 * Charges shows live job / invoice charge lines (description + amount).
 */
const COL_HEADERS = [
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
  'Charges',
  'Remarks',
] as const;

/** Proportional shares (sum ≈ 1). */
const COL_SHARES = [
  0.07, // BL No.
  0.04, // Origin
  0.04, // Dest.
  0.145, // Shipper
  0.145, // Consignee
  0.115, // Commodity
  0.065, // Marks
  0.055, // Pcs
  0.07, // Weight
  0.055, // Volume
  0.1, // Charges
  0.1, // Remarks
] as const;

export function isFreightManifestLclExportsCode(code: string): boolean {
  return code.trim().toUpperCase() === FREIGHT_MANIFEST_LCL_EXPORTS_CODE;
}

type ManifestRow = {
  cells: string[];
  pcs?: number;
  weight?: number;
  volume?: number;
};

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
  maxLines = MAX_CELL_LINES,
): string[] {
  const raw = safePdfText(text, '').replace(/\r\n/g, '\n').trim();
  if (!raw || maxWidth <= 0 || maxLines <= 0) return [];

  const paragraphs = raw.split('\n');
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

  for (const para of paragraphs) {
    if (lines.length >= maxLines) break;
    pushWrapped(para.replace(/\s+/g, ' ').trim());
  }

  if (lines.length === maxLines) {
    const joined = lines.join(' ');
    const flat = raw.replace(/\s+/g, ' ');
    if (joined.length < flat.length) {
      lines[maxLines - 1] = truncateToWidth(font, lines[maxLines - 1]!, size, maxWidth);
    }
  }
  return lines;
}

function joinParty(lines: string[] | undefined, prefix?: string): string {
  const cleaned = (lines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean);
  if (!cleaned.length) return '';
  if (prefix) {
    return [`(${prefix})${cleaned[0]}`, ...cleaned.slice(1)].join('\n');
  }
  return cleaned.join('\n');
}

function parseNum(raw: string | undefined): number {
  if (!raw) return 0;
  const n = Number(String(raw).replace(/,/g, '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function formatNum(n: number, digits = 3): string {
  if (!n) return '';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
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

function buildCommodity(data: InvoiceFormatPdfData, base: string): string {
  const parts: string[] = [];
  const commodity = safePdfText(base || data.commodity || '', '').trim();
  if (commodity) {
    parts.push(/^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`);
  } else if (!data.entityBound) {
    parts.push('STC: VALVE MATERIALS');
  }
  const freight = safePdfText(data.freightTermsNote || '', '').trim();
  if (freight) {
    parts.push(freight);
  } else if (!data.entityBound) {
    parts.push('FREIGHT PREPAID');
    parts.push('ALL DESTINATION');
    parts.push('CHARGES ARE');
    parts.push('CONSIGNEE ACCOUNT');
  }
  return parts.join('\n');
}

/** Job / invoice charge lines for the Charges column. */
function buildChargesText(data: InvoiceFormatPdfData): string {
  const currency = safePdfText(data.currencyCode || '', '').trim();
  const fromLines = (data.lines || [])
    .map((line) => {
      const desc = safePdfText(line.description || '', '').trim();
      const amount = safePdfText(line.amount || '', '').trim();
      const lineCur = safePdfText(line.currency || currency, currency).trim();
      if (!desc && !amount) return '';
      if (desc && amount) {
        return `${desc} ${lineCur ? `${lineCur} ` : ''}${amount}`.trim();
      }
      return desc || amount;
    })
    .filter(Boolean);
  if (fromLines.length) return fromLines.join('\n');
  if (data.entityBound) return '';
  return 'Ocean Freight USD 450.00';
}

function buildShipperBlock(data: InvoiceFormatPdfData, demo?: InvoiceFormatPdfData['shipperLines']): string {
  const shipper = joinParty(
    data.shipperLines?.length ? data.shipperLines : data.entityBound ? undefined : demo,
    'SH',
  );
  const notify = joinParty(data.notifyLines, 'NT');
  return [shipper, notify].filter(Boolean).join('\n');
}

function buildRows(data: InvoiceFormatPdfData, demoShipper?: string[]): ManifestRow[] {
  const origin = safePdfText(data.pol || data.portOfLoading || data.placeOfReceipt || '', '').trim();
  const dest = safePdfText(
    data.pod || data.portOfDischarge || data.placeOfDelivery || '',
    '',
  ).trim();
  const shipper = buildShipperBlock(data, demoShipper);
  const consignee = joinParty(data.consigneeLines);
  const marks = safePdfText(data.marks || '', '').trim();
  const remarks = safePdfText(data.remarks || '', '').trim();
  const charges = buildChargesText(data);
  const bl =
    safePdfText(data.hblNo || data.hawbNo || data.bookingNo || data.referenceNo || '', '').trim();

  if (data.containerRows?.length) {
    return data.containerRows.map((row, i) => {
      const pcs = parseNum(row.packages);
      const weight = parseNum(row.weight);
      const volume = parseNum(row.measurement);
      return {
        pcs,
        weight,
        volume,
        cells: [
          bl || String(i + 1),
          origin,
          dest,
          shipper,
          consignee || joinParty([row.description].filter(Boolean)),
          buildCommodity(data, row.description || ''),
          safePdfText(row.marks || marks, marks),
          row.packages || '',
          row.weight || '',
          row.measurement || '',
          // Charges once on first cargo row; blank on continuations.
          i === 0 ? charges : '',
          remarks,
        ],
      };
    });
  }

  if (data.tableRows?.length) {
    return data.tableRows.map((row, i) => {
      const cells = row.map((c) => safePdfText(c || '', ''));
      // 11-col pin rows → insert Charges before Remarks.
      if (cells.length === 11) {
        cells.splice(10, 0, i === 0 ? charges : '');
      }
      while (cells.length < 12) cells.push('');
      if (cells.length > 12) cells.length = 12;
      if (!cells[0]) cells[0] = bl || String(i + 1);
      if (!cells[1] && origin) cells[1] = origin;
      if (!cells[2] && dest) cells[2] = dest;
      if (!cells[3] && shipper) cells[3] = shipper;
      if (!cells[4] && consignee) cells[4] = consignee;
      if (!cells[5]) cells[5] = buildCommodity(data, '');
      if (!cells[6] && marks) cells[6] = marks;
      if (!cells[10] && i === 0) cells[10] = charges;
      if (!cells[11] && remarks) cells[11] = remarks;
      return {
        cells: cells.slice(0, 12),
        pcs: parseNum(cells[7]),
        weight: parseNum(cells[8]),
        volume: parseNum(cells[9]),
      };
    });
  }

  const hasAny =
    shipper ||
    consignee ||
    data.commodity ||
    marks ||
    data.pieces ||
    data.grossWeight ||
    data.measurement ||
    remarks ||
    charges ||
    bl;

  if (!hasAny && data.entityBound) return [];

  const demo = !data.entityBound;
  const pcsRaw = safePdfText(data.pieces || '', demo ? '125' : '');
  const weightRaw = safePdfText(data.grossWeight || '', demo ? '18,000.000' : '');
  const volRaw = safePdfText(data.measurement || '', demo ? '24.000' : '');

  return [
    {
      pcs: parseNum(pcsRaw),
      weight: parseNum(weightRaw),
      volume: parseNum(volRaw),
      cells: [
        bl || (demo ? 'PLMAAJEA00081' : ''),
        origin || (demo ? 'INMAA' : ''),
        dest || (demo ? 'AEJEA' : ''),
        shipper ||
          (demo
            ? '(SH)4G LOGISTICS INDIA PVT LTD\n10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD\nCHENNAI TAMIL NADU 600084 INDIA\n(NT)AL NASER TRADING COMPANY LLC\n30 AL MAKTHOOM BUILDING\nSHARJAH UAE'
            : ''),
        consignee ||
          (demo
            ? 'AL NASER TRADING COMPANY LLC\n30 AL MAKTHOOM BUILDING\nSHARJAH UAE'
            : ''),
        buildCommodity(data, data.commodity || (demo ? 'VALVE MATERIALS' : '')),
        marks || (demo ? '4G CARGO' : ''),
        pcsRaw,
        weightRaw,
        volRaw,
        charges,
        remarks || (demo ? 'LCL Exports' : ''),
      ],
    },
  ];
}

function buildColWidths(contentW: number): number[] {
  return COL_SHARES.map((share) => contentW * share);
}

function drawCentered(
  page: PDFPage,
  text: string,
  x: number,
  width: number,
  y: number,
  size: number,
  font: PDFFont,
  color = INK,
) {
  const w = measure(font, text, size);
  page.drawText(text, {
    x: x + Math.max(0, (width - w) / 2),
    y,
    size,
    font,
    color,
  });
}

/** Outline-only band (no grey fill) for title / table header. */
function strokeBand(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  page.drawRectangle({
    x,
    y,
    width,
    height,
    borderColor: RULE,
    borderWidth: 0.75,
  });
}

function drawPageBorder(page: PDFPage) {
  page.drawRectangle({
    x: BORDER_INSET,
    y: BORDER_INSET,
    width: PAGE_W - BORDER_INSET * 2,
    height: PAGE_H - BORDER_INSET * 2,
    borderColor: RULE,
    borderWidth: 1.1,
  });
}

function drawLabelValue(
  page: PDFPage,
  label: string,
  value: string,
  x: number,
  y: number,
  labelW: number,
  valueW: number,
  font: PDFFont,
  bold: PDFFont,
  opts?: { size?: number; valueSize?: number },
): number {
  const labelSize = opts?.size ?? META_SIZE;
  const valueSize = opts?.valueSize ?? labelSize;
  page.drawText(label, { x, y, size: labelSize, font: bold, color: INK });
  page.drawText(':', {
    x: x + labelW,
    y,
    size: labelSize,
    font,
    color: INK,
  });
  const lines = wrapText(font, value, valueSize, valueW, 2);
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: x + labelW + 8,
      y: y - i * (valueSize + 1.5),
      size: valueSize,
      font,
      color: INK,
    });
  });
  return Math.max(1, lines.length) * (valueSize + 1.5) + 2;
}

/**
 * Dynamic FREIGHT MANIFEST (LCL Exports) aligned to the Fresa sample:
 * Delivery Agent + meta grid, pin table columns, freight terms in commodity,
 * totals row, repeating header chrome, dynamic wrapped row heights.
 */
export async function generateFreightManifestLclExportsPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFreightManifestLclExportsCode(code)) return null;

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
  const logoUrl =
    options.logoUrl?.trim() ||
    data.logoUrl?.trim() ||
    orgChrome?.logoUrl?.trim() ||
    resolveCommercialPdfLogoUrl() ||
    undefined;

  const meta = {
    mbl: pickField(data, demoGrid, [/^MBL/i], data.referenceNo || data.bookingNo),
    vessel: pickField(data, demoGrid, [/Vessel/i], data.vesselFlight),
    etd: pickField(data, demoGrid, [/^ETD$/i], data.etd),
    eta: pickField(data, demoGrid, [/^ETA$/i], data.eta),
    carrier: pickField(data, demoGrid, [/^Carrier$/i], data.carrier),
    job: pickField(data, demoGrid, [/Job/i], data.jobNumber || data.shipmentNumber),
    ppcc: pickField(data, demoGrid, [/PP\/CC|Prepaid|Freight/i], data.incoterm) || (!data.entityBound ? 'PREPAID' : ''),
    por: pickField(data, demoGrid, [/^POR$/i, /Place of Receipt/i], data.placeOfReceipt),
    pol: pickField(
      data,
      demoGrid,
      [/^POL$/i, /Port of Loading/i],
      data.pol || data.portOfLoading,
    ),
    pod: pickField(
      data,
      demoGrid,
      [/^POD$/i, /Port of Discharge/i],
      data.pod || data.portOfDischarge,
    ),
    pof: pickField(
      data,
      demoGrid,
      [/^POF$/i, /^FDP$/i, /Final Dest|Place of Delivery/i],
      data.placeOfDelivery || data.pod || data.portOfDischarge,
    ),
    container: pickField(
      data,
      demoGrid,
      [/Container/i],
      [data.containerNo, data.containerType].filter(Boolean).join(' / '),
    ),
    seal: pickField(data, demoGrid, [/Seal/i], data.sealNo),
  };

  const rows = buildRows(
    {
      ...data,
      shipperLines:
        data.shipperLines?.length
          ? data.shipperLines
          : data.entityBound
            ? undefined
            : demo?.partyLeft?.lines,
      consigneeLines:
        data.consigneeLines?.length
          ? data.consigneeLines
          : data.entityBound
            ? undefined
            : demo?.partyMid?.lines,
      notifyLines:
        data.notifyLines?.length
          ? data.notifyLines
          : data.entityBound
            ? undefined
            : demo?.partyNotify?.lines,
      commodity:
        data.commodity ||
        (data.entityBound
          ? undefined
          : demo?.termsLines?.find((t) => /STC:/i.test(t))?.replace(/^STC:\s*/i, '')),
      remarks: data.remarks || (data.entityBound ? undefined : demo?.remarks),
      pieces:
        data.pieces ||
        (data.entityBound
          ? undefined
          : demo?.fieldGrid?.find((f) => /Packages/i.test(f.k))?.v),
      grossWeight:
        data.grossWeight ||
        (data.entityBound
          ? undefined
          : demo?.fieldGrid?.find((f) => /Gross Weight/i.test(f.k))?.v),
      measurement:
        data.measurement ||
        (data.entityBound
          ? undefined
          : demo?.fieldGrid?.find((f) => /Measurement/i.test(f.k))?.v),
    },
    demo?.partyLeft?.lines,
  );

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const contentW = PAGE_W - MARGIN_X * 2;
  const colWidths = buildColWidths(contentW);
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

  const totalPcs = rows.reduce((s, r) => s + (r.pcs || 0), 0);
  const totalWeight = rows.reduce((s, r) => s + (r.weight || 0), 0);
  const totalVolume = rows.reduce((s, r) => s + (r.volume || 0), 0);

  /** Pin letterhead + grey title + bordered meta (fill first, then text). */
  const drawHeader = (page: PDFPage): number => {
    drawPageBorder(page);

    let y = PAGE_H - BORDER_INSET - 8;

    let logoDrawW = logo.width;
    let logoDrawH = logo.height;
    if (logo.image && logoDrawW > 120) {
      const scale = 120 / logoDrawW;
      logoDrawW *= scale;
      logoDrawH *= scale;
    }
    if (logo.image) {
      page.drawImage(logo.image, {
        x: MARGIN_X,
        y: y - logoDrawH,
        width: logoDrawW,
        height: logoDrawH,
      });
    }

    const letterRight = PAGE_W - MARGIN_X;
    let letterY = y - 2;
    if (companyName) {
      const nameSize = 11;
      const name = companyName.toUpperCase();
      page.drawText(name, {
        x: letterRight - measure(bold, name, nameSize),
        y: letterY - nameSize,
        size: nameSize,
        font: bold,
        color: NAVY,
      });
      letterY -= nameSize + 3;
    }
    if (companyAddress) {
      wrapText(font, companyAddress, 7, 260, 3).forEach((line) => {
        page.drawText(line, {
          x: letterRight - measure(font, line, 7),
          y: letterY - 7,
          size: 7,
          font,
          color: MUTED,
        });
        letterY -= 9;
      });
    }
    const contact = [
      companyPhone ? `PHONE: ${companyPhone}` : '',
      companyEmail ? `EMAIL: ${companyEmail}` : '',
    ]
      .filter(Boolean)
      .join('   ');
    if (contact) {
      wrapText(font, contact, 7, 280, 2).forEach((line) => {
        page.drawText(line, {
          x: letterRight - measure(font, line, 7),
          y: letterY - 7,
          size: 7,
          font,
          color: MUTED,
        });
        letterY -= 9;
      });
    }

    y -= Math.max(logo.image ? logoDrawH : 0, y - letterY, 28) + 6;

    const titleH = 18;
    strokeBand(page, MARGIN_X, y - titleH, contentW, titleH);
    drawCentered(page, 'FREIGHT MANIFEST', MARGIN_X, contentW, y - titleH + 5, 12, bold, INK);
    y -= titleH + 3;

    const metaTop = y;
    const metaPad = 4;
    const agentX = MARGIN_X + metaPad;
    const agentW = 168;
    const midX = agentX + agentW + 6;
    const midLabelW = 78;
    const midValueW = 148;
    const rightX = midX + midLabelW + midValueW + 10;
    const rightLabelW = 28;
    const rightValueW = Math.max(80, PAGE_W - MARGIN_X - rightX - rightLabelW - 14);
    const containerLabelW = 72;
    const containerValueW = Math.max(80, PAGE_W - MARGIN_X - rightX - containerLabelW - 16);
    // Content starts below the top rule with intentional padding.
    const contentTop = metaTop - META_TOP_PAD;

    const agentLines = wrapText(
      font,
      [
        companyName,
        companyAddress,
        [
          companyPhone && `PHONE: ${companyPhone}`,
          companyEmail && `EMAIL: ${companyEmail}`,
        ]
          .filter(Boolean)
          .join(' '),
      ]
        .filter(Boolean)
        .join('\n'),
      META_SIZE,
      agentW - 4,
      6,
    );

    // Measure content height first, then size the box tightly (more top pad, less bottom).
    const midFields: Array<[string, string]> = [
      ['MBL No.', meta.mbl],
      ['Vessel / Voyage', meta.vessel],
      ['ETD', meta.etd],
      ['ETA', meta.eta],
      ['Carrier', meta.carrier],
      ['Job No.', meta.job],
      ['PP/CC', meta.ppcc],
    ];
    const rightFields: Array<[string, string]> = [
      ['POR', meta.por],
      ['POL', meta.pol],
      ['POD', meta.pod],
      ['POF', meta.pof],
    ];

    let measureMidY = contentTop;
    for (const [, value] of midFields) {
      const lines = Math.max(1, wrapText(font, value, META_SIZE, midValueW, 2).length);
      measureMidY -= lines * (META_SIZE + 1.5) + 2;
    }
    let measureRightY = contentTop;
    for (const [, value] of rightFields) {
      const lines = Math.max(1, wrapText(font, value, META_SIZE, rightValueW, 2).length);
      measureRightY -= lines * (META_SIZE + 1.5) + 2;
    }
    measureRightY -= 4;
    measureRightY -= 10; // Container No. box top padding
    measureRightY -=
      Math.max(1, wrapText(font, meta.container, 9, containerValueW, 2).length) * (9 + 1.5) +
      2;
    measureRightY -= 3;
    measureRightY -=
      Math.max(1, wrapText(font, meta.seal, 9, containerValueW, 2).length) * (9 + 1.5) + 2;
    measureRightY -= 4; // box bottom pad
    const agentBottom =
      contentTop - 10 - agentLines.length * (META_SIZE + 1.5);
    const contentBottom = Math.min(agentBottom, measureMidY, measureRightY);
    const blockBottom = contentBottom - META_BOTTOM_PAD;
    const metaBlockH = metaTop - blockBottom;

    page.drawRectangle({
      x: MARGIN_X,
      y: blockBottom,
      width: contentW,
      height: metaBlockH,
      color: META_BOX_FILL,
    });
    page.drawRectangle({
      x: MARGIN_X,
      y: blockBottom,
      width: contentW,
      height: metaBlockH,
      borderColor: RULE,
      borderWidth: 0.75,
    });
    page.drawLine({
      start: { x: midX - 4, y: blockBottom },
      end: { x: midX - 4, y: metaTop },
      thickness: 0.55,
      color: RULE,
    });
    page.drawLine({
      start: { x: rightX - 5, y: blockBottom },
      end: { x: rightX - 5, y: metaTop },
      thickness: 0.55,
      color: RULE,
    });

    page.drawText('Delivery Agent', {
      x: agentX,
      y: contentTop,
      size: META_SIZE,
      font: bold,
      color: INK,
    });
    agentLines.forEach((line, i) => {
      page.drawText(line, {
        x: agentX,
        y: contentTop - 10 - i * (META_SIZE + 1.5),
        size: META_SIZE,
        font,
        color: INK,
      });
    });

    let midY = contentTop;
    for (const [label, value] of midFields) {
      midY -= drawLabelValue(
        page,
        label,
        value,
        midX,
        midY,
        midLabelW,
        midValueW,
        font,
        bold,
      );
    }

    let rightY = contentTop;
    for (const [label, value] of rightFields) {
      rightY -= drawLabelValue(
        page,
        label,
        value,
        rightX,
        rightY,
        rightLabelW,
        rightValueW,
        font,
        bold,
      );
    }

    // Container / Seal — boxed pair under ports with top padding inside the cell.
    rightY -= 4;
    const containerBoxTopPad = 10;
    const boxTop = rightY + 4;
    let containerY = rightY - containerBoxTopPad;
    containerY -= drawLabelValue(
      page,
      'Container No.',
      meta.container,
      rightX,
      containerY,
      containerLabelW,
      containerValueW,
      font,
      bold,
      { size: 8, valueSize: 9 },
    );
    containerY -= 3;
    containerY -= drawLabelValue(
      page,
      'Seal No.',
      meta.seal,
      rightX,
      containerY,
      containerLabelW,
      containerValueW,
      font,
      bold,
      { size: 8, valueSize: 9 },
    );
    rightY = containerY;
    page.drawRectangle({
      x: rightX - 3,
      y: rightY - 4,
      width: PAGE_W - MARGIN_X - (rightX - 3),
      height: boxTop - (rightY - 4),
      borderColor: RULE,
      borderWidth: 0.65,
    });

    return blockBottom - 4;
  };

  const drawFooter = (page: PDFPage, pageIndex: number, totalPages: number) => {
    const y = BORDER_INSET + 6;
    const left = `Printed By : ${printedBy || '—'}`;
    const mid = `Printed Date : ${printedDate}`;
    const right = `Page ${pageIndex + 1} of ${totalPages}`;
    page.drawText(left, { x: MARGIN_X, y, size: 6.5, font, color: MUTED });
    const midW = measure(font, mid, 6.5);
    page.drawText(mid, {
      x: MARGIN_X + contentW * 0.38 - midW / 2,
      y,
      size: 6.5,
      font,
      color: MUTED,
    });
    // KingFisher identity — never Fresa "Powered By".
    const powered = 'Powered By : KingFisher Wings';
    const poweredW = measure(font, powered, 6.5);
    page.drawText(powered, {
      x: PAGE_W - MARGIN_X - measure(font, right, 6.5) - poweredW - 18,
      y,
      size: 6.5,
      font,
      color: MUTED,
    });
    const rightW = measure(font, right, 6.5);
    page.drawText(right, {
      x: PAGE_W - MARGIN_X - rightW,
      y,
      size: 6.5,
      font,
      color: MUTED,
    });
  };

  const drawTableHeader = (page: PDFPage, yTop: number): number => {
    const headerH = 17;
    const y = yTop - headerH;
    strokeBand(page, MARGIN_X, y, contentW, headerH);
    let x = MARGIN_X;
    COL_HEADERS.forEach((label, i) => {
      const w = colWidths[i]!;
      page.drawLine({
        start: { x, y },
        end: { x, y: y + headerH },
        thickness: 0.5,
        color: RULE,
      });
      const lines = wrapText(bold, label, HEADER_SIZE, w - CELL_PAD_X * 2, 2);
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + CELL_PAD_X,
          y: y + headerH - 6.5 - li * 7,
          size: HEADER_SIZE,
          font: bold,
          color: INK,
        });
      });
      x += w;
    });
    page.drawLine({
      start: { x: MARGIN_X + contentW, y },
      end: { x: MARGIN_X + contentW, y: y + headerH },
      thickness: 0.5,
      color: RULE,
    });
    return y;
  };

  type PreparedRow = { cellLines: string[][]; height: number; source: ManifestRow };
  const prepared: PreparedRow[] = rows.map((row) => {
    const cellLines = row.cells.map((cell, i) =>
      wrapText(font, cell, BODY_SIZE, colWidths[i]! - CELL_PAD_X * 2, MAX_CELL_LINES),
    );
    const lineCount = Math.max(1, ...cellLines.map((lines) => lines.length || 1));
    return {
      cellLines,
      height: CELL_PAD_Y * 2 + lineCount * LINE_H,
      source: row,
    };
  });

  const estimateContentStart = () => PAGE_H - BORDER_INSET - 8 - 56 - 18 - 3 - 100;

  const pageRowBuckets: PreparedRow[][] = [[]];
  let cursorY = estimateContentStart() - 16;
  for (const row of prepared) {
    if (cursorY - row.height < MARGIN_BOTTOM + 20) {
      pageRowBuckets.push([]);
      cursorY = estimateContentStart() - 16;
    }
    pageRowBuckets[pageRowBuckets.length - 1]!.push(row);
    cursorY -= row.height;
  }
  if (!pageRowBuckets[0]) pageRowBuckets[0] = [];
  const pageCount = Math.max(1, pageRowBuckets.length);

  const paintRow = (
    page: PDFPage,
    y: number,
    row: PreparedRow,
  ): number => {
    const rowH = row.height;
    const rowBottom = y - rowH;
    page.drawLine({
      start: { x: MARGIN_X, y: rowBottom },
      end: { x: MARGIN_X + contentW, y: rowBottom },
      thickness: 0.4,
      color: RULE,
    });
    page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: MARGIN_X + contentW, y },
      thickness: 0.4,
      color: RULE,
    });
    let x = MARGIN_X;
    row.cellLines.forEach((lines, i) => {
      const w = colWidths[i]!;
      page.drawLine({
        start: { x, y: rowBottom },
        end: { x, y },
        thickness: 0.35,
        color: RULE,
      });
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + CELL_PAD_X,
          y: y - CELL_PAD_Y - 5.5 - li * LINE_H,
          size: BODY_SIZE,
          font,
          color: INK,
        });
      });
      x += w;
    });
    page.drawLine({
      start: { x: MARGIN_X + contentW, y: rowBottom },
      end: { x: MARGIN_X + contentW, y },
      thickness: 0.35,
      color: RULE,
    });
    return rowBottom;
  };

  for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    let y = drawHeader(page);
    y = drawTableHeader(page, y);
    const bucket = pageRowBuckets[pageIndex] || [];
    for (const row of bucket) {
      y = paintRow(page, y, row);
    }

    // Totals on last page (pin sample).
    if (pageIndex === pageCount - 1 && rows.length) {
      const totalsY = y - 14;
      const label = 'Total :';
      const pcsX =
        MARGIN_X +
        colWidths.slice(0, 7).reduce((s, w) => s + w, 0) +
        CELL_PAD_X;
      const weightX =
        MARGIN_X +
        colWidths.slice(0, 8).reduce((s, w) => s + w, 0) +
        CELL_PAD_X;
      const volX =
        MARGIN_X +
        colWidths.slice(0, 9).reduce((s, w) => s + w, 0) +
        CELL_PAD_X;
      page.drawText(label, {
        x: pcsX - measure(bold, label, BODY_SIZE) - 8,
        y: totalsY,
        size: BODY_SIZE,
        font: bold,
        color: INK,
      });
      if (totalPcs) {
        page.drawText(String(totalPcs), {
          x: pcsX,
          y: totalsY,
          size: BODY_SIZE,
          font: bold,
          color: INK,
        });
      }
      if (totalWeight) {
        page.drawText(formatNum(totalWeight), {
          x: weightX,
          y: totalsY,
          size: BODY_SIZE,
          font: bold,
          color: INK,
        });
      }
      if (totalVolume) {
        page.drawText(formatNum(totalVolume), {
          x: volX,
          y: totalsY,
          size: BODY_SIZE,
          font: bold,
          color: INK,
        });
      }
    }

    drawFooter(page, pageIndex, pageCount);
  }

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
