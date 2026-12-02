import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat118Code } from './hblDraftFormat118.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Mid-right Taken-in-charge (right of V 297, below letterhead floor H 586.3 /
 * above routing H 520.1). Prefer pin line breaks; shrink/clamp into the cell.
 * Never white-wipe Delivery Agent / Freight / Place / Authorised / For.
 */
export const FORMAT_118_LEGAL_CLIP = {
  x: 304,
  topY: 575,
  /** Stay above routing H 520.1. */
  bottomY: 522,
  maxWidth: 266,
  size: 5,
  leading: 6.6,
};

/** Pin-style Taken-in-charge breaks (Magnitude multimodal letterhead cell). */
export const FORMAT_118_LEGAL_LINES = [
  'Taken in charge in apparently good condition herein at the place of receipt for transport and delivery as',
  'mentioned above, unless otherwise stated. The MTO in accordance with the provisions contained in the MTD',
  'undertakes to perform or to procure the performance of the multimodal transport from the place at which the',
  'goods are taken in charge, to the place designated for delivery and assumes responsibility for such transport.',
  'One of the MTD(s) must be surrendered, duly endorsed in exchange for the goods. In witness where of the',
  'original MTD all of this tenor and date have been signed in the number indicated below one of which being',
  'accomplished the other(s) to be void. Terms and conditions overleaf.',
] as const;

export const FORMAT_118_LEGAL_TEXT = FORMAT_118_LEGAL_LINES.join(' ');

/** Mid-right legal band — skip every glyph there (form underlay is wiped+restamped). */
export function isFormat118LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 297 || y < 518 || y > 585) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Delivery Agent$|^Freight|^Place and date|^Number of Original|^Authorised|^For\s+/i.test(t)) {
    return false;
  }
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
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = Math.max(clip.leading, size + 1.2);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);

  const fitLines = (sz: number): { size: number; leading: number; rows: string[] } => {
    const ld = Math.max(clip.leading, sz + 1.2);
    const rows: string[] = [];
    for (const line of lines) {
      let draw = line;
      while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, sz) > clip.maxWidth) {
        draw = draw.slice(0, -1);
      }
      rows.push(draw);
    }
    return { size: sz, leading: ld, rows };
  };

  let fitted = fitLines(size);
  if (fitted.rows.length > maxLines) {
    size = Math.max(4.0, size - 0.5);
    leading = Math.max(5.2, size + 1.1);
    fitted = fitLines(size);
    fitted.leading = leading;
  }
  if (fitted.rows.length > maxLines) {
    size = 4.0;
    leading = 5.2;
    fitted = fitLines(size);
    fitted.leading = leading;
  }

  let y = clip.topY;
  for (const line of fitted.rows) {
    if (y < clip.bottomY) break;
    page.drawText(line, {
      x: clip.x,
      y,
      size: fitted.size,
      font: fonts.latin,
      color: INK,
    });
    y -= fitted.leading;
  }
}

/** Pin Authorised Signatory — restamp if signature wipe nicks it. */
const AUTHORISED = { x: 420, y: 55, size: 8, maxW: 140 };

export function stampHblDraftFormat118IssueFooter(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat118Code(face.code)) return;
  putLabel(page, fonts, frame, AUTHORISED, 'Authorised Signatory');
}

export function stampHblDraftFormat118LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat118Code(face.code)) return;

  stampFixedLines(page, fonts, frame, FORMAT_118_LEGAL_CLIP, FORMAT_118_LEGAL_LINES);
  stampHblDraftFormat118IssueFooter(page, fonts, face, frame);
}
