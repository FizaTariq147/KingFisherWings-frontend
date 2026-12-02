import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat101Code } from './hblDraftFormat101.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Mid-right Taken-in-charge + MTD surrender (right of V 299.5, below logo
 * bottom ~638 / above Modes @538.5 / H 548.5). Pin glyphs ~6pt; Arimo is wider —
 * restamp wrapped inside the cell. Never white-wipe Modes / Place of Acceptance /
 * Authorised / FOR signature.
 */
export const FORMAT_101_LEGAL_CLIP = {
  x: 304,
  topY: 611.6,
  /** Stay above Modes labels @538.5 / H 548.5. */
  bottomY: 552,
  maxWidth: 266,
  size: 5.25,
  leading: 7.2,
};

export const FORMAT_101_LEGAL_TEXT = [
  'Taken in charge in apparently good condition herein at the place of receipt for transport and delivery as mentioned above',
  'unless otherwise stated. The MTO in accordance with the provisions contained in the MTD undertakes to perform or to',
  'procure the performance of the multimodal transport from the place at which the goods are taken in charge, to the',
  'place designated for delivery and assume responsibility for such transport.',
  'One of the MTD(s) must be surrendered, duly endorsed in exchange for the goods. In',
  'witness whereof the original MTD all of this tenor and date have been signed in the number indicated below one of which',
  'being accomplished the other(s) to be void.',
].join(' ');

/** Mid-right legal band below logo — skip every glyph there. */
export function isFormat101LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 300 || y < 548 || y > 640) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Modes\b|^Route\b|^FCL$/i.test(t)) return false;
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

function putLabel(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  slot: { x: number; y: number; size: number; maxW: number },
  text: string,
): void {
  const cleaned = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  let size = slot.size;
  let draw = cleaned.slice(0, 64);
  while (size > 5.5 && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) {
    size -= 0.25;
  }
  while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) {
    draw = draw.slice(0, -1);
  }
  page.drawText(draw, {
    x: slot.x,
    y: slot.y,
    size,
    font: fonts.latin,
    color: INK,
  });
}

/** Pin Modes / Route labels — restamp after legal wipe so H 548.5 cannot nick them. */
const MODES_LABEL = { x: 303, y: 538.5, size: 8, maxW: 120 };
const ROUTE_LABEL = { x: 430, y: 538.5, size: 8, maxW: 140 };

/** Pin Authorised Signatory — restamp after signature wipe. */
const AUTHORISED = { x: 466.4, y: 22.4, size: 8, maxW: 120 };

/**
 * Restamp Modes/Route/Authorised after legal wrap (org FOR line is branding
 * signatureBy — do not invent pin "FRESA DEMO…").
 */
export function stampHblDraftFormat101IssueFooter(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat101Code(face.code)) return;
  putLabel(page, fonts, frame, MODES_LABEL, 'Modes / means of transport');
  putLabel(page, fonts, frame, ROUTE_LABEL, 'Route/Place of transhipment(if any)');
  putLabel(page, fonts, frame, AUTHORISED, 'Authorised Signatory');
}

export function stampHblDraftFormat101LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat101Code(face.code)) return;

  const clip = FORMAT_101_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  // Do NOT white-wipe below H 548.5 — that would cut Modes / Route labels.
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = Math.max(clip.leading, size + 1.5);
  let lines = wrapToWidth(fonts.latin, FORMAT_101_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 4.75;
    leading = Math.max(6.5, size + 1.5);
    lines = wrapToWidth(fonts.latin, FORMAT_101_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.5;
    leading = 6.2;
    lines = wrapToWidth(fonts.latin, FORMAT_101_LEGAL_TEXT, size, clip.maxWidth);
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
    });
    y -= leading;
  }

  stampHblDraftFormat101IssueFooter(page, fonts, face, frame);
}
