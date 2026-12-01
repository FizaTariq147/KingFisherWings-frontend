import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat54Code } from './hblDraftFormat54.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_821 Jurisdiction clause (right of charges / above Place and date).
 * Pin glyphs @6pt x=303, y=200.6→120.2; Arimo is wider — wrap inside clip.
 */
export const FORMAT_54_LEGAL_CLIP = {
  x: 303,
  topY: 200.6,
  bottomY: 108,
  maxWidth: 268,
  size: 5.5,
  leading: 7.4,
};

export const FORMAT_54_LEGAL_TEXT =
  'The Contract evidenced by or contained in this Bill of Lading is governed by the law of England and any claim or dispute arising hereunder or in connection herewith shall be determined by the Courts in England and no other Court. Received by the Carrier the Goods as specified above in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, authorised or permitted herein and subject to all the terms and conditions appearing on the front and reverse of this Bill of Lading to which the Merchant agrees by accepting this Bill of Lading, any local privileges and custom notwithstanding. The Particulars given above as stated by the Shipper and the carrier. In WITNESS whereof on (1) original Bill of Lading has been signed if not otherwise stated above, the same being accomplished the other(s), if any, to be void. If required by the carrier on(1) original Bill of Lading must be surrendered duly endorsed in exchange for the goods or deliver order.';

export function isFormat54LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 290 || y < 105 || y > 212) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (
    /^(Freight Details|Place and date|Signed on behalf|JURISDICATION AND LAW CLAUSE)/i.test(
      t,
    )
  ) {
    return false;
  }
  return (
    /Contract evidenced|governed by the law|Courts in|Received by the Carrier|apparent good order|transported to such|Merchant agrees|notwithstanding|WITNESS whereof|accomplished|surrendered duly|deliver order|privileges and custom|Particulars given/i.test(
      t,
    ) || (x >= 300 && y >= 115 && y <= 205)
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

export function stampHblDraftFormat54LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat54Code(face.code)) return;

  const clip = FORMAT_54_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_54_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 5.2;
    leading = 7.0;
    lines = wrapToWidth(fonts.latin, FORMAT_54_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.8;
    leading = 6.5;
    lines = wrapToWidth(fonts.latin, FORMAT_54_LEGAL_TEXT, size, clip.maxWidth);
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
