import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat65Code } from './hblDraftFormat65.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

type LegalClip = {
  x: number;
  topY: number;
  bottomY: number;
  maxWidth: number;
  size: number;
  leading: number;
};

/**
 * Pin rpm_ref_913 mid-right has TWO stacked cells (divider H 626):
 *   upper (H 660→626): Taken-in-charge / MTO responsibility
 *   lower (H 626→599): "One of the MTD(s) must be surrendered…"
 * Pin glyphs are 5pt; Arimo is wider — restamp each clause wrapped into its own cell.
 */

/** Upper cell — Taken in charge (pin baselines 652.7→632.6). */
export const FORMAT_65_TAKEN_CLIP: LegalClip = {
  x: 306,
  topY: 652.7,
  /** Stay above divider H 626. */
  bottomY: 628,
  maxWidth: 274,
  size: 5,
  leading: 6.7,
};

/** Lower cell — MTD surrender (pin baselines 617.7→604.3). */
export const FORMAT_65_MTD_SURRENDER_CLIP: LegalClip = {
  x: 306,
  topY: 617.7,
  /** Stay above Delivery Agent floor H 599 / label @590.5. */
  bottomY: 601,
  maxWidth: 274,
  size: 5,
  leading: 6.7,
};

export const FORMAT_65_LEGAL_CLIP = {
  x: FORMAT_65_TAKEN_CLIP.x,
  topY: FORMAT_65_TAKEN_CLIP.topY,
  bottomY: FORMAT_65_MTD_SURRENDER_CLIP.bottomY,
  maxWidth: FORMAT_65_TAKEN_CLIP.maxWidth,
  size: FORMAT_65_TAKEN_CLIP.size,
  leading: FORMAT_65_TAKEN_CLIP.leading,
};

export const FORMAT_65_TAKEN_TEXT =
  'Taken in charge in apparently good condition hereinat the place of receipt for transport and delivery as mentioned above, unless otherwise stated. The MTO in accordance with the provisions contained in the MTD undertakes to perform or to procure the performance of the multimodal transport from the place at which the goods are taken in charge, to the place designated for delivery and assumes responsibility for such transport.';

export const FORMAT_65_MTD_SURRENDER_TEXT =
  'One of the MTD(s) must be surrendered, duly endorsed in exchange for the goods.In witness where of the original MTD all of this tenure and date have been signed in the number indicated below one of which being accomplished the other(s) to be void.';

export const FORMAT_65_LEGAL_TEXT = [
  FORMAT_65_TAKEN_TEXT,
  FORMAT_65_MTD_SURRENDER_TEXT,
].join(' ');

/** Mid-right legal band above Delivery Agent — skip every glyph there (both cells). */
export function isFormat65LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 300 || y < 598 || y > 660) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Delivery Agent$/i.test(t)) return false;
  return true;
}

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

function wrapToWidth(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
): string[] {
  const words = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (current && font.widthOfTextAtSize(next, size) > maxWidth) {
      lines.push(current);
      current = word;
      continue;
    }
    current = next;
  }
  if (current) lines.push(current);
  return lines;
}

function stampClip(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  clip: LegalClip,
  text: string,
): void {
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = Math.max(4.5, size - 0.5);
    leading = Math.max(5.8, leading - 0.8);
    lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.5;
    leading = 5.8;
    lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  }

  let y = clip.topY;
  for (const line of lines) {
    if (y < clip.bottomY) break;
    page.drawText(line, {
      x: clip.x,
      y,
      size,
      font: fonts.latin,
      color: INK,
      maxWidth: clip.maxWidth,
    });
    y -= leading;
  }
}

/**
 * Restamp Taken-in-charge into the upper mid-right cell and the MTD-surrender
 * clause into the next cell below H 626 (never merge into one wrap band).
 */
export function stampHblDraftFormat65LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat65Code(face.code)) return;

  stampClip(page, fonts, frame, FORMAT_65_TAKEN_CLIP, FORMAT_65_TAKEN_TEXT);
  stampClip(
    page,
    fonts,
    frame,
    FORMAT_65_MTD_SURRENDER_CLIP,
    FORMAT_65_MTD_SURRENDER_TEXT,
  );
}
