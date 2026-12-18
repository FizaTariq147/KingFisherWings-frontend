import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat40Code } from './hblDraftFormat40.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_717 DRAFT mark (above logo). Restamp unbound — logo wipe can nick it. */
const DRAFT_MARK = { x: 418.7, y: 779.6, size: 11, maxW: 70 };

/** Bill of Lading No value cell (label stays from face). */
const BL_VALUE = { x: 429, y: 799.7, size: 7, maxW: 140 };

/** Fresa MTO registration in MTD No chip — wipe only, never copy. */
const MTD_VALUE_WIPE = { x: 303, y: 799.2, width: 120, height: 10 };

/** Pin section label — restamp if agent value wipes / overlap skip removed it. */
const DESTINATION_AGENT_LABEL = {
  x: 303,
  y: 622.7,
  size: 7,
  maxW: 120,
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

/**
 * FORMAT_40: keep DRAFT after logo wipe; clear Fresa MTD registration; restamp
 * Bill of Lading No when bound (sample PLMAAJEA… is skipped by hblDemoLeftover).
 */
export function stampHblDraftFormat40BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat40Code(face.code)) return;

  // Always restore DRAFT (catalogue preview + generate) — pin mark above logo.
  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);

  // Always restore Destination Agent label (agent value wipes sit just below).
  put(page, fonts, frame, DESTINATION_AGENT_LABEL, 'Destination Agent', true);

  // Never leave Fresa MTO/DGS registration in the MTD chip (skip glyph + wipe).
  wipe(
    page,
    MTD_VALUE_WIPE.x,
    MTD_VALUE_WIPE.y,
    MTD_VALUE_WIPE.width,
    MTD_VALUE_WIPE.height,
    frame,
  );

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl);
}
