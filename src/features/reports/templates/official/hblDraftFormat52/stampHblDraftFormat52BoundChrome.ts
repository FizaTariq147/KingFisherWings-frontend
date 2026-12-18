import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat52Code } from './hblDraftFormat52.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_804 logo under DRAFT / above issuer letterhead. */
export const FORMAT_52_LOGO_BOX = {
  x: 395,
  y: 695,
  width: 84.9,
  height: 41,
};

/** Pin DRAFT mark. */
const DRAFT_MARK = { x: 545.9, y: 797.7, size: 8, maxW: 40 };

/**
 * Opaque wipe for pin Destination Agent @303,613.7 under cell top H 622.5.
 * Pin has ~9pt headroom — Arimo + wipe pad nick the rule; cover full glyph band.
 */
export const FORMAT_52_DESTINATION_AGENT_PIN_WIPE = {
  x: 301,
  y: 604,
  width: 160,
  height: 17.5,
};

export const FORMAT_52_DESTINATION_AGENT_CELL_TOP = 622.5;

/**
 * Destination Agent label — restamp below H 622.5 with clear headroom (≥ size+1).
 * Pin 613.7 clips; use 610.
 */
export const FORMAT_52_DESTINATION_AGENT_LABEL = {
  x: 303,
  y: 610,
  size: 7,
  maxW: 140,
};

/** MTD / B.L. No. value (pin PLMAAJEA… @302,769.6). */
const BL_VALUE = { x: 302, y: 769.6, size: 7, maxW: 120 };
const BL_WIPE = { x: 300, y: 766, width: 125, height: 12 };

/** Reference value (pin B/EXP… @430,769.6). */
const REF_VALUE = { x: 430, y: 769.6, size: 7, maxW: 140 };
const REF_WIPE = { x: 428, y: 766, width: 145, height: 12 };

/** Clear Fresa phone / MTO / FMC crumbs only (pin @655→635) — not issuer Tel @672. */
const LETTERHEAD_CRUMB_WIPE = {
  x: 310,
  y: 630,
  width: 255,
  height: 28,
};

/** Clear pin MTO Reg No. / MTO/DGS sample under MTD chip (not live BL value). */
const MTO_CHIP_WIPE = {
  x: 300,
  y: 736,
  width: 125,
  height: 28,
};

const printable = hblPrintable;

function wipe(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  frame?: PageFrame | null,
): void {
  let wx = Math.max(0, x);
  let wy = Math.max(0, y);
  let ww = Math.max(1, width);
  let wh = Math.max(1, height);
  if (frame) {
    wx = Math.max(frame.left, wx);
    wy = Math.max(frame.bottom, wy);
    const right = Math.min(frame.right, wx + ww);
    const top = Math.min(frame.top, wy + wh);
    ww = Math.max(1, right - wx);
    wh = Math.max(1, top - wy);
  }
  page.drawRectangle({
    x: wx,
    y: wy,
    width: ww,
    height: wh,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
}

function put(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  slot: { x: number; y: number; size: number; maxW: number },
  text: string,
  bold = false,
): void {
  const cleaned = printable(text);
  if (!cleaned) return;
  let size = slot.size;
  let line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  while (size > 5.5 && fonts.latin.widthOfTextAtSize(line, size) > slot.maxW) {
    size -= 0.25;
    line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  }
  if (!line) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  page.drawText(line, {
    x: slot.x,
    y: slot.y,
    size: Math.max(5.5, size),
    font: bold && fonts.latinBold ? fonts.latinBold : fonts.latin,
    color: INK,
    maxWidth: slot.maxW,
  });
}

/** Pin Destination Agent label band under H 622.5. */
export function isFormat52DestinationAgentLabelGlyph(
  x: number,
  y: number,
  text: string,
): boolean {
  if (x < 300 || y < 600 || y > 622) return false;
  return /^Destination Agent$/i.test(String(text || '').trim());
}

/**
 * Wipe pin Destination Agent + restamp below H 622.5.
 * Call after section-grid restroke so the label paints above the cell-top rule.
 */
export function stampHblDraftFormat52DestinationAgentLabel(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat52Code(face.code)) return;

  const wipeBox = FORMAT_52_DESTINATION_AGENT_PIN_WIPE;
  const maxH = Math.max(1, FORMAT_52_DESTINATION_AGENT_CELL_TOP - 1 - wipeBox.y);
  wipe(page, wipeBox.x, wipeBox.y, wipeBox.width, Math.min(wipeBox.height, maxH), frame);

  const slot = FORMAT_52_DESTINATION_AGENT_LABEL;
  page.drawText('Destination Agent', {
    x: slot.x,
    y: slot.y,
    size: slot.size,
    font: fonts.latinBold || fonts.latin,
    color: INK,
    maxWidth: slot.maxW,
  });
}

/**
 * FORMAT_52: DRAFT + Destination Agent; wipe letterhead crumbs; BL/Ref when bound.
 */
export function stampHblDraftFormat52BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat52Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  wipe(
    page,
    LETTERHEAD_CRUMB_WIPE.x,
    LETTERHEAD_CRUMB_WIPE.y,
    LETTERHEAD_CRUMB_WIPE.width,
    LETTERHEAD_CRUMB_WIPE.height,
    frame,
  );
  wipe(
    page,
    MTO_CHIP_WIPE.x,
    MTO_CHIP_WIPE.y,
    MTO_CHIP_WIPE.width,
    MTO_CHIP_WIPE.height,
    frame,
  );
  stampHblDraftFormat52DestinationAgentLabel(page, fonts, face, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) {
    wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
    let size = BL_VALUE.size;
    while (size > 6 && fonts.latin.widthOfTextAtSize(hbl, size) > BL_VALUE.maxW) {
      size -= 0.25;
    }
    page.drawText(hbl, {
      x: BL_VALUE.x,
      y: BL_VALUE.y,
      size,
      font: fonts.latinBold || fonts.latin,
      color: INK,
      maxWidth: BL_VALUE.maxW,
    });
  }

  const ref = printable(values.referenceNo || data.referenceNo || '');
  if (ref) {
    wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
    let size = REF_VALUE.size;
    while (size > 6 && fonts.latin.widthOfTextAtSize(ref, size) > REF_VALUE.maxW) {
      size -= 0.25;
    }
    page.drawText(ref, {
      x: REF_VALUE.x,
      y: REF_VALUE.y,
      size,
      font: fonts.latin,
      color: INK,
      maxWidth: REF_VALUE.maxW,
    });
  }
}
