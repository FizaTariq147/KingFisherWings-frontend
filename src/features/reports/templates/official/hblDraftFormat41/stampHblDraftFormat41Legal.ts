import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat41Code } from './hblDraftFormat41.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_721 legal cell (right of V 298.5, below H 169, above date @109.5).
 * Pin glyphs are 7pt and measured line ends sit at ~574 — Arimo is wider than
 * Arial, so restamp wrapped inside the cell so nothing bleeds past outer V 575
 * or into the place/date / signature band.
 */
export const FORMAT_41_LEGAL_CLIP = {
  x: 302,
  /** First baseline (pin "Received for shipment…"). */
  topY: 160.5,
  /** Keep baselines above place/date @109.5 / H 92.5 signature floor. */
  bottomY: 118,
  /** Right edge inset from outer V 575 (keep end ≤ ~572). */
  maxWidth: 268,
  /** Slightly under pin 7pt so Arimo metrics fit the same cell. */
  size: 6.2,
  leading: 9.4,
};

/** Pin legal block (joined measured lines @ size 7). */
export const FORMAT_41_LEGAL_TEXT = [
  'Received for shipment in apparent good order and condtion. Terms of this Bill of',
  'Lading continued on reverse side hereof. IN WITNESS WHEREOF, the carrier by its',
  'agents has signed three (3) original Bils of Lading all of this tenor and date. one of',
  'which being accomplished the others to stand void.',
].join(' ');

export function isFormat41LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 290 || y < 118 || y > 169) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  return (
    /^Received for shipment/i.test(t) ||
    /^Lading continued/i.test(t) ||
    /^agents has signed/i.test(t) ||
    /^which being accomplished/i.test(t)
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

/**
 * Wipe pin legal runs and redraw wrapped inside FORMAT_41_LEGAL_CLIP.
 * Runs unbound so catalogue preview also stays inside the cell.
 */
export function stampHblDraftFormat41LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat41Code(face.code)) return;

  const clip = FORMAT_41_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_41_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.floor((clip.topY - clip.bottomY) / leading) + 1;
  if (lines.length > maxLines) {
    size = 5.6;
    leading = 8.5;
    lines = wrapToWidth(fonts.latin, FORMAT_41_LEGAL_TEXT, size, clip.maxWidth);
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
