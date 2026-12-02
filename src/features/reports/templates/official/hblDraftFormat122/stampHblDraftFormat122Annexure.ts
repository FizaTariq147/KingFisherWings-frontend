import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat122Code } from './hblDraftFormat122.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);
const BLACK = rgb(0, 0, 0);
const SECTION_TH = 0.55;

/** Pin rpm_ref_1221 page-2 annexure table geometry (constructPath). */
const TABLE = {
  left: 35,
  right: 475,
  headerTop: 780,
  headerMid: 750,
  rowFloor: 720,
  cols: [35, 85, 175, 255, 335, 405, 475] as const,
};

const TITLE = { x: 23, y: 804.8, size: 8, maxW: 520 };
const HDR_Y = 769.6;
const HDR_Y2 = 754.6;
const ROW_Y = 739.6;

const PIN_ROW = {
  no: '1',
  container: 'TTNU0712894',
  seal: '',
  packages: '3 PACKAGES',
  gw: '22,700.000',
  m3: '',
};

function printable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatGw(raw: string): string {
  const cleaned = printable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  const numPart = cleaned.replace(/\s*kgs?\s*$/i, '').trim();
  const num = Number(numPart);
  if (!Number.isFinite(num)) return printable(raw).slice(0, 14);
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
}

function put(
  page: PDFPage,
  fonts: FaceFonts,
  x: number,
  y: number,
  text: string,
  size: number,
  maxW: number,
  bold = false,
): void {
  const cleaned = printable(text);
  if (!cleaned) return;
  let draw = cleaned;
  let drawSize = size;
  while (drawSize > 5 && fonts.latin.widthOfTextAtSize(draw, drawSize) > maxW) {
    drawSize -= 0.25;
  }
  while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, drawSize) > maxW) {
    draw = draw.slice(0, -1);
  }
  page.drawText(draw, {
    x,
    y,
    size: drawSize,
    font: bold && fonts.latinBold ? fonts.latinBold : fonts.latin,
    color: INK,
  });
}

function strokeAnnexureGrid(page: PDFPage): void {
  const h = (y: number, x1: number, x2: number) =>
    page.drawLine({
      start: { x: x1, y },
      end: { x: x2, y },
      thickness: SECTION_TH,
      color: BLACK,
    });
  const v = (x: number, y1: number, y2: number) =>
    page.drawLine({
      start: { x, y: Math.min(y1, y2) },
      end: { x, y: Math.max(y1, y2) },
      thickness: SECTION_TH,
      color: BLACK,
    });
  h(TABLE.headerTop, TABLE.left, TABLE.right);
  h(TABLE.headerMid, TABLE.left, TABLE.right);
  h(TABLE.rowFloor, TABLE.left, TABLE.right);
  for (const x of TABLE.cols) {
    v(x, TABLE.rowFloor, TABLE.headerTop);
  }
}

/**
 * FORMAT_122 page-2 ANNEXURE table. Pin glyphs are skipped for this code, so
 * headers + title + container row must be stamped (live when bound, pin sample
 * when catalog-unbound).
 */
export function stampHblDraftFormat122Annexure(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  _frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat122Code(face.code)) return;

  strokeAnnexureGrid(page);

  const bound = Boolean(data.entityBound);
  const hbl = printable(data.hblNo || (bound ? '' : 'NSAJED85630124277'));
  const vesselRaw = printable(
    data.flightDate || data.carrier || data.byCarrier || (bound ? '' : 'CAP SAN JUAN / 310W'),
  );
  const vesselCompact = vesselRaw.replace(/\s*\/\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const title = hbl
    ? `ANNEXURE FOR BL NO : ${hbl}${vesselCompact ? ` /VSL: ${vesselCompact}` : ''}`
    : vesselCompact
      ? `ANNEXURE /VSL: ${vesselCompact}`
      : 'ANNEXURE';
  put(page, fonts, TITLE.x, TITLE.y, title.slice(0, 90), TITLE.size, TITLE.maxW, false);

  put(page, fonts, 37, HDR_Y, 'NO.', 10, 40, true);
  put(page, fonts, 87, HDR_Y, 'CONTAINER', 10, 80, true);
  put(page, fonts, 177, HDR_Y, 'SEAL NO', 10, 70, true);
  put(page, fonts, 257, HDR_Y, 'NO. OF', 10, 70, true);
  put(page, fonts, 257, HDR_Y2, 'PACKAGES', 10, 70, true);
  put(page, fonts, 360, HDR_Y, 'G/W', 10, 40, true);
  put(page, fonts, 359.4, HDR_Y2, 'KGS', 10, 40, true);
  put(page, fonts, 433.1, HDR_Y, 'M3', 10, 35, true);

  const containerJoined = printable(data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(
    bound
      ? (sealSplit ? sealSplit[1] : containerJoined)
          .replace(/\s*-\s*\d+['′]?\s*(?:DC|HC|OT|FR|TK)?\s*$/i, '')
          .trim()
      : PIN_ROW.container,
  );
  const seal = printable(
    bound
      ? (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : '')
      : PIN_ROW.seal,
  );
  const piecesRaw = printable(bound ? data.pieces || '' : PIN_ROW.packages);
  const packages = piecesRaw
    ? /\bPACKAGES?\b/i.test(piecesRaw)
      ? piecesRaw
      : `${piecesRaw} PACKAGES`
    : '';
  const gw = bound ? formatGw(data.grossWeight || '') : PIN_ROW.gw;
  const m3 = printable(
    bound
      ? String(
          data.chargeableWeight ||
            (data as { measurement?: string }).measurement ||
            '',
        ).replace(/\s*CBM\s*$/i, '')
      : PIN_ROW.m3,
  );

  if (!containerRaw && !packages && !gw && bound) return;

  put(page, fonts, 37, ROW_Y, bound ? '1' : PIN_ROW.no, 10, 40, false);
  if (containerRaw) put(page, fonts, 87, ROW_Y, containerRaw.slice(0, 18), 10, 82, false);
  if (seal) put(page, fonts, 177, ROW_Y, seal.slice(0, 14), 10, 72, false);
  if (packages) put(page, fonts, 257, ROW_Y, packages.slice(0, 16), 10, 72, false);
  if (gw) put(page, fonts, 353, ROW_Y, gw.slice(0, 14), 10, 48, false);
  if (m3) put(page, fonts, 410, ROW_Y, m3.slice(0, 10), 10, 58, false);
}
