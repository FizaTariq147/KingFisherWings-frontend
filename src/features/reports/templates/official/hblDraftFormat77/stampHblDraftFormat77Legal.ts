import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat77Code } from './hblDraftFormat77.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1225 mid-right Taken-in-charge + MTD surrender (right of V 327.5,
 * below logo floor H 653.5 / above Modes @528.5 / H 536.5). Pin glyphs ~7pt with
 * ~9pt leading — Arimo is wider; restamp wrapped inside the cell.
 */
export const FORMAT_77_LEGAL_CLIP = {
  x: 331,
  topY: 643.5,
  /** Stay above Modes / Means @528.5 / H 536.5. */
  bottomY: 538,
  maxWidth: 238,
  size: 5.25,
  leading: 7.5,
};

export const FORMAT_77_LEGAL_TEXT = [
  'Taken in charge in apparently good condition herein at the place of receipt for transport and delivery as mentioned above unless otherwise stated. The MTO in accordance with the provisions contained in the MTD undertakes to perform or to procure the performance of the multimodal transport from the place at which the goods are taken in charge, to the place designated for delivery and assume responsibility for such transport.',
  'One of the MTD(s) must be surrendered, duly endorsed in exchange for the goods in witness where of the original MTD all of this tenor and date have been signed in the number indicated below one of which being accomplished the other(s) to be void. Terms and conditions overleaf.',
].join(' ');

/** Mid-right legal band beside Notify / Place of Receipt — skip every glyph there. */
export function isFormat77LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 325 || y < 535 || y > 655) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^(Modes?|Means|Route|Transport|FCL|Place of Receipt|Port of)/i.test(t)) return false;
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

export function stampHblDraftFormat77LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat77Code(face.code)) return;
  const clip = FORMAT_77_LEGAL_CLIP;
  wipe(page, clip.x - 1, clip.bottomY, clip.maxWidth + 4, clip.topY - clip.bottomY + 4, frame);

  let size = clip.size;
  let lines = wrapToWidth(fonts.latin, FORMAT_77_LEGAL_TEXT, size, clip.maxWidth);
  let leading = clip.leading;
  while (size > 4.25 && lines.length * leading > clip.topY - clip.bottomY + 2) {
    size -= 0.25;
    leading = Math.max(size + 1.5, leading - 0.25);
    lines = wrapToWidth(fonts.latin, FORMAT_77_LEGAL_TEXT, size, clip.maxWidth);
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
}
