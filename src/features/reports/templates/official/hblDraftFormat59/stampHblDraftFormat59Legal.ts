import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat59Code } from './hblDraftFormat59.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_872 Taken-in-charge legal (right of V 299.5 / above routing H 532.5).
 * Pin glyphs @7pt; Arimo is wider — wrap inside clip.
 */
export const FORMAT_59_LEGAL_CLIP = {
  x: 305,
  topY: 613.5,
  bottomY: 534,
  maxWidth: 266,
  size: 5.8,
  leading: 7.8,
};

export const FORMAT_59_LEGAL_TEXT =
  'Taken in charge in apparently good condition herein at the place of receipt for transport and delivery as mentioned above unless otherwise stated. The MTO in accordance with the provision contained in the MTD undertakes to perform or to procure the performance of the multimodal transport from the place at which the goods are taken in charge, to the place designated for delivery & assumes responsibility for such transport. One of the MTD (S) must be surrendered, duly endorsed exchange for the goods in witness where of the original MTD all of this tenor & date have been signed in the number indicated below one of which being accomplished the other (s) to be void.';

export function isFormat59LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 295 || y < 530 || y > 620) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^(Place of Receipt|Pre carriage|Port of|Vessel|MTD Number|Shipment Reference|DRAFT|MTO\/DGS)/i.test(t)) {
    return false;
  }
  return (
    /Taken|charge|apparently|condition|receipt|transport|delivery|MTO|MTD|multimodal|surrendered|witness|void|procure|provition|mentained|responsiblity|accompolished/i.test(
      t,
    ) || (x >= 300 && y >= 535 && y <= 618)
  );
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

export function stampHblDraftFormat59LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat59Code(face.code)) return;

  const clip = FORMAT_59_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_59_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 5.3;
    leading = 7.1;
    lines = wrapToWidth(fonts.latin, FORMAT_59_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.9;
    leading = 6.5;
    lines = wrapToWidth(fonts.latin, FORMAT_59_LEGAL_TEXT, size, clip.maxWidth);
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
