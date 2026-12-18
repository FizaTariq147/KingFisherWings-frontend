import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat51Code } from './hblDraftFormat51.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_790 logo mark under DRAFT / above Received legal. */
export const FORMAT_51_LOGO_BOX = {
  x: 352,
  y: 660,
  width: 167.8,
  height: 81,
};

/** Pin DRAFT mark — logo wipe can nick it. */
const DRAFT_MARK = { x: 433.4, y: 750.5, size: 10, maxW: 60 };

/**
 * Opaque wipe for pin "Delivery Agent" @304,567.5 (size 7) under cell top H 576.5.
 * Covers full glyph height so the clipped original cannot show through.
 * Top stays ≤575.5 so the restroked rule is not punched.
 */
export const FORMAT_51_DELIVERY_AGENT_PIN_WIPE = {
  x: 301,
  y: 558,
  width: 140,
  height: 17.5,
};

/**
 * Delivery Agent label under cell top H 576.5.
 * Pin baseline 567.5 / prior restamp 564.5 still clipped Arimo ascenders.
 * Restamp @561 → headroom to H 576.5 is 15.5pt (≥ size+1); org stack nudged below.
 */
export const FORMAT_51_DELIVERY_AGENT_LABEL = {
  x: 304,
  y: 561,
  size: 7,
  maxW: 120,
};

/** Cell top rule above Delivery Agent. */
export const FORMAT_51_DELIVERY_AGENT_CELL_TOP = 576.5;

/** MTD Number value (pin PLMAAJEA… @465.5,791.5). */
const MTD_VALUE = { x: 465.5, y: 791.5, size: 8, maxW: 100 };
const MTD_WIPE = { x: 464, y: 788, width: 105, height: 12 };

/** Shipment Reference value (pin CEXP… @473.3,776.5). */
const REF_VALUE = { x: 473.3, y: 776.5, size: 8, maxW: 95 };
const REF_WIPE = { x: 472, y: 773, width: 98, height: 12 };

/** Pin footer labels under FOR signature. */
const AUTHORISED = { x: 505.1, y: 50.5, size: 7, maxW: 120 };
const AS_AGENTS = { x: 463.9, y: 24.5, size: 7, maxW: 160 };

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

/** Pin Delivery Agent label band (right of V 300.5, under H 576.5). */
export function isFormat51DeliveryAgentLabelGlyph(
  x: number,
  y: number,
  text: string,
): boolean {
  if (x < 300 || y < 560 || y > 575) return false;
  return /^Delivery Agent$/i.test(String(text || '').trim());
}

/**
 * Wipe pin Delivery Agent + restamp below H 576.5 with clear Arimo headroom.
 * Call after section-grid restroke so the label paints above the cell-top rule.
 */
export function stampHblDraftFormat51DeliveryAgentLabel(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat51Code(face.code)) return;

  const wipeBox = FORMAT_51_DELIVERY_AGENT_PIN_WIPE;
  // Keep wipe top under the cell rule.
  const maxH = Math.max(1, FORMAT_51_DELIVERY_AGENT_CELL_TOP - 1 - wipeBox.y);
  wipe(page, wipeBox.x, wipeBox.y, wipeBox.width, Math.min(wipeBox.height, maxH), frame);

  const slot = FORMAT_51_DELIVERY_AGENT_LABEL;
  page.drawText('Delivery Agent', {
    x: slot.x,
    y: slot.y,
    size: slot.size,
    font: fonts.latinBold || fonts.latin,
    color: INK,
    maxWidth: slot.maxW,
  });
}

/**
 * FORMAT_51: restore DRAFT + Authorised / AS AGENTS; MTD/Ref when bound.
 * Delivery Agent label is stamped after section-grid restroke (see
 * stampHblDraftFormat51DeliveryAgentLabel).
 */
export function stampHblDraftFormat51BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat51Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  // Early wipe so agent-band company paint cannot leave pin label crumbs visible
  // before the post-restroke stamp.
  stampHblDraftFormat51DeliveryAgentLabel(page, fonts, face, frame);
  put(page, fonts, frame, AUTHORISED, 'Authorised Signatory', false);
  put(page, fonts, frame, AS_AGENTS, 'AS AGENTS FOR THE CARRIER', false);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) {
    wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
    let size = MTD_VALUE.size;
    while (size > 6 && fonts.latin.widthOfTextAtSize(hbl, size) > MTD_VALUE.maxW) {
      size -= 0.25;
    }
    page.drawText(hbl, {
      x: MTD_VALUE.x,
      y: MTD_VALUE.y,
      size,
      font: fonts.latinBold || fonts.latin,
      color: INK,
      maxWidth: MTD_VALUE.maxW,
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
