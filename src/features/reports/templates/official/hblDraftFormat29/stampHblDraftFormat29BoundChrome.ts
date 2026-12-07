import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const CODE = 'HBL_DRAFT_REPORT_FORMAT_29';
const INK = rgb(0.05, 0.05, 0.08);

/** Pin value under "MTD / B/L.No:" (sample PLMAAJEA00081). */
const BL_SLOT = { x: 299.3, y: 768.5, size: 7.6, width: 200 };
/**
 * Pin label sits at y≈779.3 but that is flush under the cell top rule (~787) so
 * ascenders look sliced. Redraw slightly lower with room above the value.
 */
const BL_LABEL = { x: 299.3, y: 777.2, size: 7.6, text: 'MTD / B/L.No:' };
/** Under-BL horizontal (top of logo cell). */
const BL_CELL_FLOOR_Y = 764.8;
/** Pin value under "Job No:" (sample CEXP190150) — not the label row at y=664.7. */
const JOB_SLOT = { x: 299.3, y: 656.2, size: 7.6, width: 130 };
const JOB_LABEL = { x: 299.3, y: 664.7, size: 7.6, text: 'Job No:' };
/** Logo / issuer cell floor (right of Consignee) — must survive branding + job wipes. */
const LOGO_CELL_FLOOR_Y = 671.8;
const JOB_ROW_FLOOR_Y = 649.6;
const COL_DIVIDER_X = 299.3;
const PAGE_RIGHT = 583;

function printable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wipe(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  frame?: PageFrame | null,
): void {
  let wx = x;
  let wy = y;
  let ww = width;
  let wh = height;
  if (frame) {
    const inset = 1.25;
    wx = Math.max(wx, frame.left + inset);
    wy = Math.max(wy, frame.bottom + inset);
    ww = Math.min(ww, Math.max(2, frame.right - inset - wx));
    wh = Math.min(wh, Math.max(2, frame.top - inset - wy));
  }
  page.drawRectangle({
    x: wx,
    y: wy,
    width: Math.max(2, ww),
    height: Math.max(2, wh),
    color: rgb(1, 1, 1),
  });
}

function stamp(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  x: number,
  y: number,
  text: string,
  size: number,
  maxWidth: number,
  /** Keep wipe below this y so cell rules are not erased. */
  wipeCeiling?: number,
): void {
  const value = printable(text).slice(0, 40);
  if (!value) return;
  const wipeY = y - 1;
  let wipeH = size + 3;
  if (wipeCeiling != null && wipeY + wipeH > wipeCeiling - 0.5) {
    wipeH = Math.max(size + 1, wipeCeiling - 0.5 - wipeY);
  }
  wipe(page, x - 1, wipeY, maxWidth + 2, wipeH, frame);
  page.drawText(value, {
    x,
    y,
    size,
    font: fonts.latin,
    color: INK,
    maxWidth,
  });
}

/** Pin top of Consignor / MTD row (title band floor). */
const CONSIGNOR_TOP_Y = 787;
const PAGE_LEFT = 15.5;
/** Pin Consignee top / Consignor floor (left column). */
const CONSIGNEE_TOP_Y = 718.3;

/** Restore logo-cell / Job-row / BL-cell / Consignor-top rules after org + party wipes. */
export function strokeHblDraftFormat29IssuerGrid(page: PDFPage): void {
  const color = INK;
  const th = 0.55;
  // Consignor cell top — party wipe from mis-anchored title-band slot nicks this.
  page.drawLine({
    start: { x: PAGE_LEFT, y: CONSIGNOR_TOP_Y },
    end: { x: COL_DIVIDER_X, y: CONSIGNOR_TOP_Y },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: COL_DIVIDER_X, y: CONSIGNOR_TOP_Y },
    end: { x: PAGE_RIGHT, y: CONSIGNOR_TOP_Y },
    thickness: th,
    color,
  });
  // Consignee top / Consignor floor (left).
  page.drawLine({
    start: { x: PAGE_LEFT, y: CONSIGNEE_TOP_Y },
    end: { x: COL_DIVIDER_X, y: CONSIGNEE_TOP_Y },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: COL_DIVIDER_X, y: BL_CELL_FLOOR_Y },
    end: { x: PAGE_RIGHT, y: BL_CELL_FLOOR_Y },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: COL_DIVIDER_X, y: LOGO_CELL_FLOOR_Y },
    end: { x: PAGE_RIGHT, y: LOGO_CELL_FLOOR_Y },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: COL_DIVIDER_X, y: JOB_ROW_FLOOR_Y },
    end: { x: PAGE_RIGHT, y: JOB_ROW_FLOOR_Y },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: COL_DIVIDER_X, y: JOB_ROW_FLOOR_Y },
    end: { x: COL_DIVIDER_X, y: CONSIGNOR_TOP_Y },
    thickness: th,
    color,
  });
}

/** Pin Place and Date / Pages boxes (signature wipe often erases y≈83.2 + x≈447). */
const PLACE_DATE_TOP_Y = 107.1;
const PLACE_DATE_FLOOR_Y = 83.2;
const PLACE_DATE_LEFT_X = 299.3;
const PAGES_DIVIDER_X = 447.1;

export function strokeHblDraftFormat29PlaceDatePagesGrid(page: PDFPage): void {
  const color = INK;
  const th = 0.55;
  // Top of Place and Date + Pages row.
  page.drawLine({
    start: { x: PLACE_DATE_LEFT_X, y: PLACE_DATE_TOP_Y },
    end: { x: PAGE_RIGHT, y: PLACE_DATE_TOP_Y },
    thickness: th,
    color,
  });
  // Floor under labels (above FOR {org} signature band).
  page.drawLine({
    start: { x: PLACE_DATE_LEFT_X, y: PLACE_DATE_FLOOR_Y },
    end: { x: PAGE_RIGHT, y: PLACE_DATE_FLOOR_Y },
    thickness: th,
    color,
  });
  // Left of Place and Date.
  page.drawLine({
    start: { x: PLACE_DATE_LEFT_X, y: PLACE_DATE_FLOOR_Y },
    end: { x: PLACE_DATE_LEFT_X, y: PLACE_DATE_TOP_Y },
    thickness: th,
    color,
  });
  // Place and Date | Pages divider.
  page.drawLine({
    start: { x: PAGES_DIVIDER_X, y: PLACE_DATE_FLOOR_Y },
    end: { x: PAGES_DIVIDER_X, y: PLACE_DATE_TOP_Y },
    thickness: th,
    color,
  });
  // Right edge of Pages (meets outer frame).
  page.drawLine({
    start: { x: PAGE_RIGHT, y: PLACE_DATE_FLOOR_Y },
    end: { x: PAGE_RIGHT, y: PLACE_DATE_TOP_Y },
    thickness: th,
    color,
  });
}

/**
 * Format-29 pin: BL under MTD/B/L.No @ 299.3,770.8; Job under Job No: @ 299.3,656.2.
 * Measured jobNumber fieldSlot sits on the label row (y=664.7) — skip that path.
 */
export function stampHblDraftFormat29BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (face.code.toUpperCase() !== CODE || !data.entityBound) return;

  const rawBl = String(values.hblNo || '').trim();
  // Reject job-number lookalikes (JB… / JOB/…) — not every string that contains "JOB".
  const looksLikeJobNo = /^(JB|JOB[/-\s])/i.test(rawBl);
  const docNo = rawBl && !looksLikeJobNo ? rawBl.slice(0, 32) : '';
  // Clear pin sample BL + pinched label band, stamp value, then redraw label last
  // so value wipe cannot slice "MTD / B/L.No:" again.
  wipe(page, BL_LABEL.x - 1, BL_SLOT.y - 1, 220, BL_LABEL.y - BL_SLOT.y + BL_LABEL.size + 2, frame);
  if (docNo) {
    stamp(
      page,
      fonts,
      frame,
      BL_SLOT.x,
      BL_SLOT.y,
      docNo,
      BL_SLOT.size,
      BL_SLOT.width,
      BL_LABEL.y,
    );
  }
  page.drawText(BL_LABEL.text, {
    x: BL_LABEL.x,
    y: BL_LABEL.y,
    size: BL_LABEL.size,
    font: fonts.latin,
    color: INK,
  });

  const job = String(values.jobNumber || '').trim();
  if (job) {
    // Value cell only — never wipe up through logo-cell floor @ 671.8.
    stamp(
      page,
      fonts,
      frame,
      JOB_SLOT.x,
      JOB_SLOT.y,
      job.slice(0, 28),
      JOB_SLOT.size,
      JOB_SLOT.width,
      LOGO_CELL_FLOOR_Y,
    );
    // Ocean-HBL glyph skip can drop "Job No:" — restore the pin label.
    page.drawText(JOB_LABEL.text, {
      x: JOB_LABEL.x,
      y: JOB_LABEL.y,
      size: JOB_LABEL.size,
      font: fonts.latin,
      color: INK,
    });
  }

  strokeHblDraftFormat29IssuerGrid(page);
}
