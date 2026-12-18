import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat42Code } from './hblDraftFormat42.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_745 DRAFT mark (Delivery Agent cell). Logo/agent wipes can nick it. */
const DRAFT_MARK = { x: 393.2, y: 741.2, size: 26, maxW: 120 };

/**
 * Title stack left of BL chip divider V 435.5.
 * Pin ends: BILL 406.9 / OCEAN 420.8 / MULTIMODAL 433.0 — Arimo can overrun the chip.
 */
const TITLE_LINES: Array<{ x: number; y: number; size: number; text: string }> = [
  { x: 303, y: 812.6, size: 10, text: 'BILL OF LADING FOR' },
  { x: 303, y: 801.0, size: 10, text: 'OCEAN TRANSPORT OR' },
  { x: 303, y: 789.4, size: 10, text: 'MULTIMODAL TRANSPORT' },
];
/**
 * Keep end clear of BL chip divider V 435.5 (pin MULTIMODAL end ≈433).
 * pdfjs width can read ~2–3pt wider than pdf-lib widthOfTextAtSize — leave margin.
 */
const TITLE_RIGHT = 431;

/** Bill of Lading No. value cell (right of V 435.5). Pin PLMAAJEA… @438,796.5 + "1" @787.4. */
const BL_VALUE = { x: 438, y: 796.5, size: 12, maxW: 130 };
const BL_CHIP_WIPE = { x: 436, y: 785, width: 136, height: 28 };

/** Pin section label — restamp if agent value wipes / overlap skip removed it. */
const DELIVERY_AGENT_LABEL = {
  x: 301,
  y: 721.4,
  size: 8,
  maxW: 120,
};

/** Pin left issuer logo box — contact text must stay left of this. */
export const FORMAT_42_LOGO_BOX = { x: 121, y: 771, width: 72.5, height: 35 };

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
  let wy = Math.max(0, y - 1);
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

function fitTitleLine(
  font: PDFFont,
  text: string,
  preferSize: number,
  maxWidth: number,
): { size: number; text: string } {
  // Budget below maxWidth — pdfjs glyph widths run slightly wider than pdf-lib.
  const budget = Math.max(40, maxWidth - 3);
  let size = preferSize;
  while (size > 7.5 && font.widthOfTextAtSize(text, size) > budget) {
    size -= 0.25;
  }
  if (font.widthOfTextAtSize(text, size) <= budget) return { size, text };
  // Last resort: clip characters (should not hit for pin title strings).
  let clipped = text;
  while (clipped.length > 4 && font.widthOfTextAtSize(clipped, size) > budget) {
    clipped = clipped.slice(0, -1);
  }
  return { size, text: clipped };
}

/** Title stack left of BL chip — skip pin runs before restamp (Arimo wider than Arial). */
export function isFormat42TitleGlyph(x: number, y: number, text: string): boolean {
  if (x < 295 || x >= 435 || y < 785 || y > 820) return false;
  const t = String(text || '').trim();
  return /^(BILL OF LADING FOR|OCEAN TRANSPORT OR|MULTIMODAL TRANSPORT)$/i.test(t);
}

/** Pin sequence "1" under BL value — skip when live BL is restamped. */
export function isFormat42BlSequenceGlyph(x: number, y: number, text: string): boolean {
  if (x < 430 || y < 780 || y > 800) return false;
  return /^1$/.test(String(text || '').trim());
}

/**
 * FORMAT_42: keep DRAFT after agent wipe; restore Delivery Agent label; restamp
 * title stack inside chip divider; Bill of Lading No. value when bound (sample
 * PLMAAJEA… + "1" skipped; measured hblNo fieldSlot sits on the label chip).
 */
export function stampHblDraftFormat42BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat42Code(face.code)) return;

  // Wipe + redraw title so Arimo cannot spill past V 435.5 into the BL chip.
  wipe(page, 301, 786, TITLE_RIGHT - 301 + 2, 32, frame);
  for (const line of TITLE_LINES) {
    const maxW = TITLE_RIGHT - line.x;
    const fitted = fitTitleLine(fonts.latinBold || fonts.latin, line.text, line.size, maxW);
    page.drawText(fitted.text, {
      x: line.x,
      y: line.y,
      size: fitted.size,
      font: fonts.latinBold || fonts.latin,
      color: INK,
      maxWidth: maxW,
    });
  }

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, DELIVERY_AGENT_LABEL, 'Delivery Agent', true);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (!hbl) return;
  // Clear pin value + sequence "1" band before live stamp.
  wipe(
    page,
    BL_CHIP_WIPE.x,
    BL_CHIP_WIPE.y,
    BL_CHIP_WIPE.width,
    BL_CHIP_WIPE.height,
    frame,
  );
  let size = BL_VALUE.size;
  while (size > 8 && fonts.latin.widthOfTextAtSize(hbl, size) > BL_VALUE.maxW) {
    size -= 0.5;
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
