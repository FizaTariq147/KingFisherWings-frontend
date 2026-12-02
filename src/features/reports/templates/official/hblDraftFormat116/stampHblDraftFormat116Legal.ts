import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat116Code } from './hblDraftFormat116.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Mid-right Taken-in-charge + MTD surrender (right of V 299.5, below Registration
 * ~652.8 / above Delivery Agent @567.2 / H 576.5). Pin glyphs ~6pt; Arimo is wider —
 * prefer pin line breaks, shrink/clamp into the cell. Never white-wipe Delivery Agent /
 * Place of Receipt / Pre-Carriage / Authorised / For signature.
 */
export const FORMAT_116_LEGAL_CLIP = {
  x: 304,
  topY: 638.6,
  /** Stay above Delivery Agent label @567.2 / H 576.5. */
  bottomY: 578,
  maxWidth: 266,
  size: 5.25,
  leading: 7.2,
};

/** Pin rpm_ref_1198 line breaks (baselines 638.6 → 580.5). */
export const FORMAT_116_LEGAL_LINES = [
  'Taken in charge in apparently good condition herein at the place of receipt for transport and delivery',
  'as mentioned above, unless otherwise stated. The MTO in accordance with the provisions',
  'contained in the MTD undertakes to perform or to procure the performance of the multimodal',
  'transport from the place at which the goods are taken in charge, to the place designated for delivery',
  'and assumes responsibility for such transport',
  'One of the MTD(s) must be surrendered, duly endorsed in exchange for the goods. In witness',
  'where of the original MTD all of this tenure and date have been signed in the number indicated',
  'below one of which being accomplished the other(s)',
] as const;

export const FORMAT_116_LEGAL_TEXT = FORMAT_116_LEGAL_LINES.join(' ');

/** Mid-right legal band above Delivery Agent — skip every glyph there. */
export function isFormat116LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 300 || y < 575 || y > 650) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Delivery Agent$/i.test(t)) return false;
  if (/^Registration No/i.test(t)) return false;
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

/** Stamp pin-broken legal lines into the clip (no reflow across H 576.5). */
function stampFixedLines(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  clip: {
    x: number;
    topY: number;
    bottomY: number;
    maxWidth: number;
    size: number;
    leading: number;
  },
  lines: readonly string[],
): void {
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  // Do NOT white-wipe below H 576.5 — that would cut Delivery Agent label.
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let y = clip.topY;
  for (const raw of lines) {
    if (y < clip.bottomY) break;
    let size = clip.size;
    let draw = String(raw || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!draw) {
      y -= clip.leading;
      continue;
    }
    while (size > 4.25 && fonts.latin.widthOfTextAtSize(draw, size) > clip.maxWidth) {
      size -= 0.2;
    }
    while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, size) > clip.maxWidth) {
      draw = draw.slice(0, -1);
    }
    page.drawText(draw, {
      x: clip.x,
      y,
      size,
      font: fonts.latin,
      color: INK,
    });
    y -= clip.leading;
  }
}

/** Pin Delivery Agent — restamp after legal wipe so H 576.5 cannot nick it. */
const DELIVERY_AGENT_LABEL = { x: 304, y: 567.2, size: 8, maxW: 120 };

/** Pin Authorised Signatory — restamp after signature wipe. */
const AUTHORISED = { x: 466.4, y: 23.4, size: 8, maxW: 120 };

/**
 * Restamp Delivery Agent / Authorised after legal wrap (org For line is branding
 * signatureBy — do not invent pin "FRESA DEMO…").
 */
export function stampHblDraftFormat116IssueFooter(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat116Code(face.code)) return;
  putLabel(page, fonts, frame, DELIVERY_AGENT_LABEL, 'Delivery Agent');
  putLabel(page, fonts, frame, AUTHORISED, 'Authorised Signatory');
}

export function stampHblDraftFormat116LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat116Code(face.code)) return;

  stampFixedLines(page, fonts, frame, FORMAT_116_LEGAL_CLIP, FORMAT_116_LEGAL_LINES);
  stampHblDraftFormat116IssueFooter(page, fonts, face, frame);
}
