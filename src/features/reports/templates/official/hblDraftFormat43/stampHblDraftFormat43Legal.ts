import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat43Code } from './hblDraftFormat43.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_754 legal cell (right of V 300.5, below logo / above routing H 569.5).
 * Pin glyphs are 7pt; Arimo is wider than Arial, so restamp wrapped inside the
 * cell so nothing bleeds past content right (~575).
 */
export const FORMAT_43_LEGAL_CLIP = {
  x: 303,
  /** First baseline (pin "Received by the Carrier…"). */
  topY: 674.5,
  /** Keep baselines above routing floor H 569.5. */
  bottomY: 578,
  /** Right edge inset from content right 575. */
  maxWidth: 268,
  /** Slightly under pin 7pt so Arimo metrics fit the same cell. */
  size: 6.5,
  leading: 9.0,
};

/** Pin legal block (joined measured lines @ size 7). */
export const FORMAT_43_LEGAL_TEXT = [
  'Received by the Carrier, the Goods as specified below in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, authorized or permitted herein and subject to all the terms and conditions appearing on the front and reverse of this Bill of Lading to which the Merchant agrees by accepting this Bill of Lading, any local privileges and customs notwithstanding.',
  'The particulars given below as stated by the shipper and the weight, measure, quantity, condition, contents and value of the Goods are unknown to the Carrier.',
  'In WITNESS whereof one(1) original Bill of Lading has been signed if not otherwise stated below, the same being accomplished the other(s), if any to be void, if required by the Carrier. One(1) original Bill of Lading must be surrendered duly endorsed in exchange for the Goods or delivery order.',
].join(' ');

/**
 * Pin Singapore LAW AND JURISDICTION clause (left of V 383.5, above bottom).
 * Pin glyphs are 5pt; Arimo can overrun the Note column divider.
 */
export const FORMAT_43_LAW_CLIP = {
  x: 22,
  topY: 43.7,
  bottomY: 28,
  maxWidth: 358,
  size: 4.6,
  leading: 6.7,
};

export const FORMAT_43_LAW_TEXT =
  "The Contract evidenced by or contained in this Bill of Lading shall be governed by the law in Singapore and any claim or dispute arising hereunder or in connection herewith shall (without prejudice to the Carrier's rights to commence proceedings in any other jurisdiction) be subject to the jurisdiction of the Courts of Singapore.";

/** Pin Note clause (right of V 383.5). */
export const FORMAT_43_NOTE_CLIP = {
  x: 386,
  topY: 36.7,
  bottomY: 22,
  maxWidth: 186,
  size: 4.6,
  leading: 6.7,
};

export const FORMAT_43_NOTE_TEXT =
  "The Merchant's attention is called to the fact that according to Clauses 10, 11 and 12 of this Bill of Lading, the liability of the Carrier is, in most cases, limited in the respect of loss of or damage to the goods and delay.";

/** Pin legal cell is right of V 300.5 — skip every glyph there (word-split runs). */
export function isFormat43LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 300 || y < 575 || y > 680) return false;
  return Boolean(String(text || '').trim());
}

/** Singapore law + Note body (not the LAW AND JURISDICTION / Note: labels). */
export function isFormat43LawNoteGlyph(x: number, y: number, text: string): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^(LAW AND JURISDICTION CLAUSE|Note:)$/i.test(t)) return false;
  // Law body left of divider, Note body right.
  if (y < 20 || y > 48) return false;
  if (x < 380 && y <= 45) return true;
  if (x >= 380 && y <= 40) return true;
  return false;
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
  shrinkSize: number,
  shrinkLeading: number,
): void {
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  const maxLines = Math.floor((clip.topY - clip.bottomY) / leading) + 1;
  if (lines.length > maxLines) {
    size = shrinkSize;
    leading = shrinkLeading;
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
 * Wipe pin legal runs and redraw wrapped inside FORMAT_43_LEGAL_CLIP.
 * Also restamp Singapore law + Note so Arimo cannot cross V 383.5.
 */
export function stampHblDraftFormat43LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat43Code(face.code)) return;

  stampWrapped(page, fonts, frame, FORMAT_43_LEGAL_CLIP, FORMAT_43_LEGAL_TEXT, 5.8, 8.0);
  stampWrapped(page, fonts, frame, FORMAT_43_LAW_CLIP, FORMAT_43_LAW_TEXT, 4.2, 6.2);
  stampWrapped(page, fonts, frame, FORMAT_43_NOTE_CLIP, FORMAT_43_NOTE_TEXT, 4.2, 6.2);
}
