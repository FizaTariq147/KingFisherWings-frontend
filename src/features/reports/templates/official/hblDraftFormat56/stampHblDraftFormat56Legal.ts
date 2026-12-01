import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat56Code } from './hblDraftFormat56.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_838 RECEIVED clause (right of V 300.5, below H 624 / above DRAFT).
 * Pin glyphs @7pt; Arimo is wider — wrap inside clip.
 */
export const FORMAT_56_RECEIVED_CLIP = {
  x: 303,
  topY: 614.5,
  bottomY: 568,
  maxWidth: 268,
  size: 6.2,
  leading: 8.2,
};

export const FORMAT_56_RECEIVED_TEXT =
  'RECEIVED by the Carrier the Goods as specified above in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, authorised or permitted herein and subject to all the terms and conditions appearing on the front and reverse of this Bill of Lading to which the Merchant agreed by accepting the Bill of Lading any local privileges and customs notwithstanding.';

/**
 * Pin Singapore LAW AND JURISDICTION body (left of V 298.5, above Delivery Agent).
 */
export const FORMAT_56_LAW_CLIP = {
  x: 23,
  topY: 147.5,
  bottomY: 108,
  maxWidth: 270,
  size: 6.2,
  leading: 8.2,
};

export const FORMAT_56_LAW_TEXT =
  "The Contract evidenced by or contained in this Bill of Lading shall be governed by the law of Singapore and any claim or dispute arising hereunder or in connection herewith shall (without prejudice to the Carrier's right to commence proceedings in any other jurisdiction) be Subject to the jurisdiction of the Courts of Singapore.";

/**
 * Pin WITNESS / surrender clause (right of V 298.5, above Place and date).
 */
export const FORMAT_56_WITNESS_CLIP = {
  x: 301,
  topY: 145.5,
  bottomY: 112,
  maxWidth: 268,
  size: 6.2,
  leading: 8.2,
};

export const FORMAT_56_WITNESS_TEXT =
  'In WITNESS whereof one (1) original Bill of Lading has been signed it not otherwise stated above, the same being accomplished the other(s), If any, to be void, if required by the Carrier ona (1) original Bill of Lading must bo surrendered duly endorsed in exchange for the Goods or delivery order.';

export function isFormat56ReceivedGlyph(x: number, y: number, text: string): boolean {
  if (x < 290 || y < 565 || y > 620) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^DRAFT$/i.test(t)) return false;
  return (
    /RECEIVED|Carrier the Goods|apparent good order|authorised or permitted|Merchant agreed|local privileges/i.test(
      t,
    ) || (x >= 300 && y >= 570 && y <= 618)
  );
}

export function isFormat56LawGlyph(x: number, y: number, text: string): boolean {
  if (x >= 290 || y < 105 || y > 155) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^(LAW AND JURISDICTION|Note\s*:|Delivery Agent)$/i.test(t)) return false;
  return /Contract evidenced|governed by the law of Singapore|Courts of Singapore|commence proceedings|claim or dispute/i.test(
    t,
  );
}

export function isFormat56WitnessGlyph(x: number, y: number, text: string): boolean {
  if (x < 290 || y < 110 || y > 155) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^(Place and date|Signed as Agents|Ecess Value|The particulars)/i.test(t)) {
    return false;
  }
  return /WITNESS whereof|accomplished the other|surrendered duly|delivery order|original Bill of Lading/i.test(
    t,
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

function stampWrapped(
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
  text: string,
): void {
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 5.6;
    leading = 7.4;
    lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 5.1;
    leading = 6.8;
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

export function stampHblDraftFormat56LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat56Code(face.code)) return;

  stampWrapped(page, fonts, frame, FORMAT_56_RECEIVED_CLIP, FORMAT_56_RECEIVED_TEXT);
  stampWrapped(page, fonts, frame, FORMAT_56_LAW_CLIP, FORMAT_56_LAW_TEXT);
  stampWrapped(page, fonts, frame, FORMAT_56_WITNESS_CLIP, FORMAT_56_WITNESS_TEXT);
}
