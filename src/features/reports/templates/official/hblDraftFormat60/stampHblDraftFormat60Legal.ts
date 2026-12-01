import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat60Code } from './hblDraftFormat60.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_881 RECEIVED clause (between H 206.5 and H 127.5, content x≈63→565).
 * Pin glyphs are 6pt; Arimo is wider — restamp wrapped inside the cell.
 */
export const FORMAT_60_LEGAL_CLIP = {
  x: 63,
  topY: 199.6,
  bottomY: 130,
  maxWidth: 498,
  size: 5.5,
  leading: 7.2,
};

export const FORMAT_60_LEGAL_TEXT = [
  "Received by the carrier in apparent good order and condition unless otherwise stated here in the total no of Container / Packages or units indicated in the box entitled Carrier's Receipt for carriage subject to all the terms and conditions hereof from the Place of Receipt or Port of Loading to the Port of Discharge or Place of Delivery, whichever is applicable IN ACCEPTING THIS BILL OF LADING THE MERCHANT EXPRESSLY ACCEPTS AND AGREES TO ALL THE TERMS AND CONDITION, WHETHER PRINTED STAMPED OR OTHERWISE INCORPORATED ON THIS SIDE AND ON THE REVERSE SIDE OF THIS BILL OF LADING AND THE TERMS AND CONDITION OF THE CARRIER'S APPLICABLE TARRIF AS IF THEY WERE ALL SIGNED BY THE MERCHANT.",
  'If this is a negotiable (To Order/ of) Bill of Lading, one original Bill of Lading duly endorsed must be surrendered by the Merchant to the Carrier(together with outstanding Freight and charges) in exchange for the goods or a Delivery Order. If this is a non-negotiable (straight) Bill of Lading, the carrier shall deliver the goods or such a Delivery Order (after payment of outstanding freight and charges) against the surrender of one original Bill of Lading or in accordance with National law at the port of discharge or place of delivery whichever is applicable.',
  'IN WITNESS whereof the Carrier, Master or their Agent has signed the number of original Bills of Lading stated below right, all of the hence and date wherever, one original.',
].join(' ');

export function isFormat60LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 60 || x > 570 || y < 128 || y > 205) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Above particulars as declared/i.test(t)) return false;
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

export function stampHblDraftFormat60LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat60Code(face.code)) return;

  const clip = FORMAT_60_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_60_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.floor((clip.topY - clip.bottomY) / leading) + 1;
  if (lines.length > maxLines) {
    size = 5;
    leading = 6.5;
    lines = wrapToWidth(fonts.latin, FORMAT_60_LEGAL_TEXT, size, clip.maxWidth);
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
