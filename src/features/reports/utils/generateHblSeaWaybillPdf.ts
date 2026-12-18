import {
  PDFDocument,
  PDFName,
  PDFNumber,
  StandardFonts,
  decodePDFRawStream,
  rgb,
  type PDFFont,
  type PDFPage,
} from 'pdf-lib';
import pinPdfUrl from '../assets/HBL_Sea_Waybill_Pin_Page1.pdf?url';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  cleanLines,
  measure,
  resolveOrgBlock,
  wrapLines,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import {
  hblFitWholeWords,
  hblRealMarksOnly,
  hblSplitContainerNumbers,
} from '../templates/official/hblShared/hblBoundText';

/** Pin demo / title / flourish fill (rgb 217,48,37). */
const PIN_RED_FILL = '.8509804 .1882353 .145098045 rg';

/**
 * HBL Sea Waybill (non-negotiable) — page-1 pin underlay from TP-251218
 * (exact grid, colors, mid-page watermark image). Live job values wipe+stamp only.
 * Listed directly under HBL Shipping Instructions.
 */
export const HBL_SEA_WAYBILL_CODE = 'HBL_SEA_WAYBILL';

export function isHblSeaWaybillCode(code: string | null | undefined): boolean {
  return /^HBL_SEA_WAYBILL$/i.test(String(code || '').trim());
}

const INK = rgb(0, 0, 0);
/**
 * Pin cell fill is white (vector fills are 255,255,255). Grey/blue wipe rects
 * read as field highlighters — always wipe with white.
 */
const CELL_FILL = rgb(1, 1, 1);
/** Pin mid-page watermark (COPY / Non Negotiable) — pale blue. */
const WATERMARK = rgb(0.84, 0.89, 0.976);
const BODY = 8;
const SMALL = 7;

/** Pin form content box — wipes must stay inset so section rules survive. */
const FORM = {
  left: 23.1,
  right: 575.9,
  mid: 298.4,
  rule: 0.5,
} as const;

/**
 * Major pin section rules (from TP-251218 page-1 constructPath).
 * Restroked after value wipes so borders never stay broken.
 */
const PIN_H_RULES: ReadonlyArray<readonly [number, number, number]> = [
  // [x1, x2, y]
  [23.1, 575.9, 780.2],
  [298.4, 574.7, 749.0],
  [23.1, 575.9, 706.0],
  [298.4, 574.7, 653.0],
  [23.1, 575.9, 630.0],
  [23.1, 575.9, 555.2],
  [23.1, 575.9, 534.0],
  [23.1, 575.9, 513.0],
  [23.1, 575.9, 491.0],
  [23.1, 575.9, 479.0],
  [23.1, 575.9, 297.5],
  [23.1, 575.9, 276.0],
  [23.1, 575.9, 125.5],
  [288.2, 574.5, 106.0],
  [288.2, 574.5, 85.5],
  [348.6, 575.3, 64.5],
  [23.1, 288.1, 38.0],
  [325.9, 575.3, 32.5],
];

const PIN_V_RULES: ReadonlyArray<readonly [number, number, number]> = [
  // [x, y1, y2]
  [298.4, 555.7, 780.2],
  [207.1, 491.4, 555.2],
  [391.3, 492.8, 555.2],
  [177.7, 104.4, 275.9],
  [288.2, 37.5, 275.9],
  [353.2, 104.4, 275.9],
  [464.4, 104.4, 275.9],
  [119.1, 459.3, 479.1],
  [176.2, 459.3, 479.1],
  [414.3, 459.3, 479.1],
  [500.0, 459.3, 479.1],
];

type Fonts = { font: PDFFont; bold: PDFFont };

function t(v: string | undefined | null): string {
  return safePdfText(String(v || ''), '').trim();
}

/**
 * Cover pin demo glyphs (often red) with white. Slight inset keeps section rules;
 * restrokePinGrid repairs any nick. Use padY so glyph ascent above the baseline
 * is covered (pdf y is baseline).
 */
function wipe(page: PDFPage, x: number, y: number, w: number, h: number): void {
  const inset = 0.35;
  const left = Math.max(x, FORM.left + inset);
  const right = Math.min(x + w, FORM.right - inset);
  const width = right - left;
  if (width <= 1 || h <= 0) return;
  page.drawRectangle({
    x: left,
    y,
    width,
    height: h,
    color: CELL_FILL,
    borderWidth: 0,
  });
}

/** Wipe a text baseline band including ascent above and a little descent below. */
function wipeGlyphBand(
  page: PDFPage,
  x: number,
  baselineY: number,
  w: number,
  fontSize: number,
): void {
  const ascent = fontSize * 0.85;
  const descent = fontSize * 0.25;
  wipe(page, x, baselineY - descent, w, ascent + descent);
}

/** Restroke internal section rules only — never invent an outer page frame. */
function strokePinGrid(page: PDFPage): void {
  for (const [x1, x2, y] of PIN_H_RULES) {
    page.drawLine({
      start: { x: x1, y },
      end: { x: x2, y },
      thickness: FORM.rule,
      color: INK,
    });
  }
  for (const [x, y1, y2] of PIN_V_RULES) {
    page.drawLine({
      start: { x, y: y1 },
      end: { x, y: y2 },
      thickness: FORM.rule,
      color: INK,
    });
  }
}

function put(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  y: number,
  text: string,
  size = BODY,
  bold = false,
  maxW?: number,
): void {
  const cleaned = t(text);
  if (!cleaned) return;
  const font = bold ? fonts.bold : fonts.font;
  const draw =
    typeof maxW === 'number' && maxW > 8
      ? hblFitWholeWords(font, cleaned, size, maxW)
      : cleaned;
  if (!draw) return;
  page.drawText(draw, { x, y, size, font, color: INK });
}

/** Stamp one value — no backplate (backplates read as field highlighters). */
function putValue(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  y: number,
  text: string,
  size = BODY,
  bold = false,
  maxW = 200,
): void {
  put(page, fonts, x, y, text, size, bold, maxW);
}

function putLines(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  yTop: number,
  w: number,
  text: string,
  size: number,
  maxLines: number,
  bold = false,
): void {
  const font = bold ? fonts.bold : fonts.font;
  const lines = wrapLines(font, text, size, Math.max(20, w)).slice(0, maxLines);
  let y = yTop;
  for (const line of lines) {
    page.drawText(line, { x, y, size, font, color: INK });
    y -= size + 1.5;
  }
}

/**
 * Cover pin cell outer strokes that form a continuous page frame (left/right).
 * Internal section rules stay; white margin outside the form is clean.
 */
function maskOuterPageFrame(page: PDFPage): void {
  const white = rgb(1, 1, 1);
  const { width, height } = page.getSize();
  const edge = 1.15;
  page.drawRectangle({
    x: 0,
    y: 0,
    width: FORM.left + edge,
    height,
    color: white,
    borderWidth: 0,
  });
  page.drawRectangle({
    x: FORM.right - edge,
    y: 0,
    width: width - (FORM.right - edge),
    height,
    color: white,
    borderWidth: 0,
  });
}

function normalizeFreight(raw: string): string {
  const freightRaw = t(raw);
  if (!freightRaw) return '';
  if (/prepaid/i.test(freightRaw)) return 'FREIGHT PREPAID';
  if (/collect/i.test(freightRaw)) return 'FREIGHT COLLECT';
  return /freight/i.test(freightRaw) ? freightRaw.toUpperCase() : freightRaw.toUpperCase();
}

function containersInWords(count: number): string {
  const words = [
    'ZERO',
    'ONE',
    'TWO',
    'THREE',
    'FOUR',
    'FIVE',
    'SIX',
    'SEVEN',
    'EIGHT',
    'NINE',
    'TEN',
    'ELEVEN',
    'TWELVE',
  ];
  if (count <= 0) return '';
  const w = words[count] || String(count);
  return `${w}(${count}) CONTAINER${count === 1 ? '' : 'S'} ONLY`;
}

function resolveContainers(data: InvoiceFormatPdfData): Array<{
  number: string;
  seal: string;
  type: string;
}> {
  const type = t(data.containerType);
  const sealGlobal = t(data.sealNo);
  const nos = hblSplitContainerNumbers(data.containerNo || '');
  if (nos.length) {
    return nos.map((number, i) => ({
      number,
      seal: i === 0 ? sealGlobal : '',
      type: i === 0 ? type : '',
    }));
  }
  const rows = data.containerRows || [];
  return rows
    .map((row) => {
      const marks = t(row.marks);
      const number = marks.split(/[,;/|]+/).map((p) => t(p)).filter(Boolean)[0] || '';
      return { number, seal: '', type: '' };
    })
    .filter((r) => r.number)
    .filter(
      (r, i, all) =>
        all.findIndex((x) => x.number.toUpperCase() === r.number.toUpperCase()) === i,
    )
    .map((r, i) => ({
      ...r,
      seal: i === 0 ? sealGlobal : r.seal,
      type: i === 0 ? type : r.type,
    }));
}

const assetCache = new Map<string, ArrayBuffer>();

async function loadAssetBytes(url: string, relativeFromCwd: string): Promise<ArrayBuffer> {
  const cached = assetCache.get(relativeFromCwd);
  if (cached) return cached.slice(0);
  let bytes: ArrayBuffer | undefined;
  try {
    const res = await fetch(url);
    if (res.ok) bytes = await res.arrayBuffer();
  } catch {
    // Vitest/Node path fallback
  }
  if (!bytes) {
    const { readFile } = await import('node:fs/promises');
    const { join } = await import('node:path');
    let filePath = join(process.cwd(), relativeFromCwd);
    if (typeof url === 'string' && url.includes('assets/')) {
      const idx = url.indexOf('src/features/reports/assets/');
      if (idx >= 0) filePath = join(process.cwd(), url.slice(idx).split('?')[0]);
    }
    const buf = await readFile(filePath);
    bytes = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  }
  assetCache.set(relativeFromCwd, bytes.slice(0));
  return bytes.slice(0);
}

async function loadPinPage1Bytes(): Promise<ArrayBuffer> {
  return loadAssetBytes(pinPdfUrl, 'src/features/reports/assets/HBL_Sea_Waybill_Pin_Page1.pdf');
}

/**
 * Remap pin red fills to black so SEA WAYBILL title and leftover demo glyphs
 * never render red. Logo-adjacent red flourishes are wiped separately.
 * Browser-safe: writes uncompressed content (no node:zlib).
 */
function neutralizePinRedFills(doc: PDFDocument): void {
  const page = doc.getPages()[0];
  if (!page) return;
  const contents = page.node.get(PDFName.of('Contents'));
  if (!contents) return;
  const refs =
    typeof (contents as { size?: () => number }).size === 'function'
      ? Array.from({ length: (contents as { size: () => number }).size() }, (_, i) =>
          (contents as { get: (i: number) => unknown }).get(i),
        )
      : [contents];
  for (const ref of refs) {
    const stream = doc.context.lookup(ref as never) as
      | {
          dict: {
            set: (n: unknown, v: unknown) => void;
            delete: (n: unknown) => void;
          };
          contents: Uint8Array;
        }
      | undefined;
    if (!stream?.contents) continue;
    let decoded: string;
    try {
      const bytes = decodePDFRawStream(stream as never).decode();
      decoded = Array.from(bytes, (c) => String.fromCharCode(c)).join('');
    } catch {
      continue;
    }
    if (!decoded.includes(PIN_RED_FILL)) continue;
    const next = decoded.split(PIN_RED_FILL).join('0 0 0 rg');
    const raw = new Uint8Array(next.length);
    for (let i = 0; i < next.length; i += 1) raw[i] = next.charCodeAt(i) & 0xff;
    stream.dict.delete(PDFName.of('Filter'));
    stream.dict.set(PDFName.of('Length'), PDFNumber.of(raw.length));
    stream.contents = raw;
  }
}

/**
 * Pin watermark image is "COPY" over "Non Negotiable" (pale blue) in the cargo band.
 * Repainted as vector after cargo wipes so the white wipe never erases it.
 */
function paintCopyWatermark(page: PDFPage, fonts: Fonts): void {
  const boxX = 127.3;
  const boxW = 308.23;
  const copy = 'COPY';
  const copySize = 64;
  const copyW = measure(fonts.bold, copy, copySize);
  page.drawText(copy, {
    x: boxX + (boxW - copyW) / 2,
    y: 368,
    size: copySize,
    font: fonts.bold,
    color: WATERMARK,
  });
  const nn = 'Non Negotiable';
  const nnSize = 16;
  const nnW = measure(fonts.font, nn, nnSize);
  page.drawText(nn, {
    x: boxX + (boxW - nnW) / 2,
    y: 348,
    size: nnSize,
    font: fonts.font,
    color: WATERMARK,
  });
}

/**
 * Dedicated Sea Waybill: pin page-1 underlay (section grid/colors, no invented
 * outer page frame) with job/org values wiped over demo glyphs + COPY watermark.
 */
export async function generateHblSeaWaybillPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isHblSeaWaybillCode(code)) return null;

  const org = await resolveOrgBlock(data, options);
  const pinBytes = await loadPinPage1Bytes();
  const pinDoc = await PDFDocument.load(pinBytes, { ignoreEncryption: true });
  neutralizePinRedFills(pinDoc);
  const out = await PDFDocument.create();
  const [page] = await out.copyPages(pinDoc, [0]);
  out.addPage(page);

  const font = await out.embedFont(StandardFonts.Helvetica);
  const bold = await out.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(out, org.logoUrl || options.logoUrl || data.logoUrl, {
    maxHeight: 36,
    allowProductFallback: true,
  });

  const shipper = cleanLines(data.shipperLines).join('\n');
  const consignee = cleanLines(data.consigneeLines).join('\n');
  const notify = cleanLines(data.notifyLines).join('\n');
  const blNo = t(data.hblNo || data.hawbNo);
  const booking = t(data.bookingNo || data.referenceNo);
  const vesselRaw = t(data.vesselFlight || data.carrier);
  const voyageExplicit = t(data.voyageNo);
  const vesselParts = vesselRaw.split(/\s*\/\s*/).map((p) => t(p)).filter(Boolean);
  const vesselName = vesselParts[0] || vesselRaw;
  const voyageFromSlash = vesselParts[1] || '';
  const voyage = voyageExplicit || voyageFromSlash;
  // Avoid "LIBRA V# LIBRA" when voyage repeats the vessel token.
  const vesselLine =
    voyage && voyage.toUpperCase() !== vesselName.toUpperCase()
      ? `${vesselName}  V# ${voyage}`
      : vesselName;
  const receipt = t(data.placeOfReceipt);
  const loading = t(data.portOfLoading || data.pol);
  const discharge = t(data.portOfDischarge || data.pod);
  const delivery = t(data.placeOfDelivery || data.pod);
  const freight = normalizeFreight(data.freightTermsNote || data.incoterm || '');
  const pieces = t(data.pieces);
  const gross = t(data.grossWeight);
  const measurement = t(data.measurement || data.chargeableWeight);
  const commodity = t(data.commodity || data.nature || data.handling);
  const loadType = t(data.loadType);
  const originals = t(data.numberOfBls);
  const issuePlace = t(data.executedAt);
  const issueDate = t(data.executedOn || data.invoiceDate);
  const sob = t(data.shippedOnBoardDate);
  const containers = resolveContainers(data);
  const marks = hblRealMarksOnly(
    data.marks,
    containers.map((c) => c.number),
  );
  const forwardingAgent = cleanLines([
    org.company,
    ...(org.addressLines || []).slice(0, 3),
  ]).join('\n');
  const exportRefs = cleanLines([
    data.jobNumber ? `JOB: ${data.jobNumber}` : '',
    data.referenceNo && data.referenceNo !== booking ? `REF: ${data.referenceNo}` : '',
  ]).join('\n');
  const origin =
    t((data as { countryOfOrigin?: string }).countryOfOrigin) ||
    (loading ? loading.split(',')[0]?.trim() || '' : '');

  // —— SEA WAYBILL title: restamp black (pin title was red) ——
  wipe(page, 210, 788, 180, 36);
  page.drawText('SEA', {
    x: 223.2,
    y: 796.9,
    size: 22,
    font: fonts.bold,
    color: INK,
  });
  page.drawText('WAYBILL', {
    x: 278.4,
    y: 796.9,
    size: 22,
    font: fonts.bold,
    color: INK,
  });

  // —— Cover pin logo image + flourish left of logo + HDMU chip ——
  // Keep plate left of FORM.right so maskOuterPageFrame cannot clip the logo.
  wipe(page, 498, 782, 76, 40);
  wipeGlyphBand(page, 470, 773.8, 100, 8);

  // —— Shipper (pin red TRENDY… baselines 738–765; label @774) ——
  wipe(page, 24, 716, 272, 56);
  putLines(page, fonts, 31, 765, 260, shipper, BODY, 5);

  // Booking / BL values (pin SELA @764)
  wipeGlyphBand(page, 302, 764.2, 130, 10);
  wipeGlyphBand(page, 435, 764.2, 140, 10);
  putValue(page, fonts, 308, 764, booking, BODY, true, 118);
  putValue(page, fonts, 442, 764, blNo, BODY, true, 118);

  wipe(page, 302, 708, 268, 30);
  putLines(page, fonts, 308, 730, 260, exportRefs, SMALL, 2);

  // —— Consignee (pin CARGO CONNECT @671–690; label @700) ——
  wipe(page, 24, 652, 272, 46);
  putLines(page, fonts, 31, 690, 260, consignee, BODY, 4);
  wipe(page, 302, 652, 268, 46);
  putLines(page, fonts, 308, 690, 260, forwardingAgent, BODY, 4);

  wipeGlyphBand(page, 302, 636, 260, 10);
  putValue(page, fonts, 308, 636, origin, BODY, false, 255);

  // —— Notify (pin CARGO CONNECT @595–614; label @624) ——
  wipe(page, 24, 556, 272, 66);
  putLines(page, fonts, 31, 614, 260, notify, BODY, 4);
  wipe(page, 302, 556, 268, 66);
  putLines(page, fonts, 308, 614, 260, t(data.remarks), SMALL, 4);

  // —— Routing (pin BUSAN / JEBEL / HMM @517–538) ——
  wipeGlyphBand(page, 210, 538.5, 175, 10);
  wipeGlyphBand(page, 395, 538.5, 175, 10);
  wipeGlyphBand(page, 26, 517.6, 175, 10);
  wipeGlyphBand(page, 210, 517.6, 175, 10);
  wipeGlyphBand(page, 395, 517.6, 175, 10);
  wipe(page, 395, 488, 175, 16);
  putValue(page, fonts, 212, 538, receipt || loading, BODY, false, 170);
  putValue(page, fonts, 397, 538, discharge, BODY, false, 170);
  putValue(page, fonts, 28, 518, vesselLine, BODY, false, 170);
  putValue(page, fonts, 212, 518, loading, BODY, false, 170);
  putValue(page, fonts, 397, 518, delivery || discharge, BODY, false, 170);
  if (delivery && delivery !== discharge) {
    putValue(page, fonts, 397, 496, delivery, BODY, false, 170);
  }

  // —— Cargo body: marks NAJAFI/ART/QTY, desc, SEGU container strip ——
  // Cover from above Marks values (~456) down through container line (~318).
  wipe(page, 24, 310, 552, 150);
  paintCopyWatermark(page, fonts);

  // Marks column — stamp on pin baselines so no red ghost beside black.
  if (marks) {
    putLines(page, fonts, 26, 445.5, 90, marks, SMALL, 5);
  }

  const pkg = [
    containers.length
      ? `${containers.length} X ${t(data.containerType) || 'CONTAINER'}`
      : '',
    pieces ? `${pieces} CARTONS` : '',
  ]
    .filter(Boolean)
    .join('\n');
  putLines(page, fonts, 122, 445.5, 50, pkg, SMALL, 4);

  const desc = [
    '"SHIPPER\'S LOAD, COUNT, SEALED & WEIGHT S.T.C."',
    commodity,
    freight ? `=${freight}=` : '',
    loadType ? loadType.toUpperCase() : '',
  ]
    .filter(Boolean)
    .join('\n');
  putLines(page, fonts, 182, 453.5, 220, desc, SMALL, 7);

  if (gross) putValue(page, fonts, 450, 445.5, gross, SMALL, false, 48);
  if (gross) put(page, fonts, 482, 435, 'KGS', SMALL);
  if (measurement) putValue(page, fonts, 540, 445.5, measurement, SMALL, false, 40);
  if (measurement) put(page, fonts, 558, 435, 'CBM', SMALL);

  // Container No. / Seal No. on pin strip (~323) — wipe band again then stamp.
  wipeGlyphBand(page, 24, 323.2, 400, 10);
  if (containers.length) {
    let cy = 323.2;
    containers.slice(0, 6).forEach((row) => {
      wipeGlyphBand(page, 24, cy, 400, 10);
      put(page, fonts, 26, cy, row.number, SMALL, true, 90);
      if (row.seal) {
        put(page, fonts, 108, cy, `/ ${row.seal}`, SMALL, false, 70);
      }
      const typeBits = [row.type, loadType.toUpperCase()].filter(Boolean).join(' ');
      if (typeBits) put(page, fonts, 182, cy, typeBits, SMALL, false, 120);
      cy -= SMALL + 2.5;
    });
  }

  const totalWords =
    containers.length > 0
      ? containersInWords(containers.length)
      : pieces
        ? `${pieces} PACKAGES`
        : '';
  wipeGlyphBand(page, 190, 290.8, 280, 10);
  putValue(page, fonts, 195, 290.8, totalWords, BODY, true, 270);

  // Pin red "FREIGHT ALL AS ARRANGED" — wipe once, stamp black once.
  wipeGlyphBand(page, 28, 259.3, 160, 10);
  if (freight) {
    put(page, fonts, 30.4, 259.3, 'FREIGHT ALL AS ARRANGED', SMALL, false, 155);
  }

  // Remove pin "Rate Applicability Date : …" (not used on this face).
  wipeGlyphBand(page, 22, 134.3, 200, 9);

  wipeGlyphBand(page, 290, 89.9, 110, 10);
  wipeGlyphBand(page, 420, 89.9, 150, 10);
  // Pin red OBD parenthetical sits on its own baseline (~78.7) — must wipe fully.
  wipeGlyphBand(page, 370, 78.7, 200, 9);
  putValue(page, fonts, 296, 89.9, originals || 'NIL', BODY, false, 95);
  putValue(page, fonts, 428, 88, sob || issueDate, BODY, false, 135);
  wipeGlyphBand(page, 348, 68.3, 220, 10);
  putValue(
    page,
    fonts,
    353,
    68.3,
    [issuePlace, issueDate].filter(Boolean).join(' '),
    BODY,
    false,
    210,
  );

  const carrierLine = org.company
    ? `${org.company.toUpperCase()} AS CARRIER`
    : t(data.carrier)
      ? `${t(data.carrier).toUpperCase()} AS CARRIER`
      : '';
  wipeGlyphBand(page, 312, 58.7, 250, 9);
  putValue(page, fonts, 318, 58.7, carrierLine, BODY, true, 245);

  if (logo?.image) {
    // Slightly larger logo; right edge stays inside FORM so the outer mask cannot cut it.
    const lh = Math.min(logo.height, 32);
    const lw = Math.min(logo.width, 70);
    const logoRight = FORM.right - 2.5;
    const logoX = Math.max(500, logoRight - lw);
    const logoY = 842 - 10 - lh;
    wipe(page, logoX - 3, logoY - 2, lw + 6, lh + 6);
    page.drawImage(logo.image, {
      x: logoX,
      y: logoY,
      width: lw,
      height: lh,
    });
  } else {
    wipe(page, 498, 782, 76, 40);
  }

  // Internal section rules only (no invented outer page frame).
  strokePinGrid(page);
  // Erase continuous left/right page-frame strokes left by pin cell rects.
  maskOuterPageFrame(page);

  const bytes = await out.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
