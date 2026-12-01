import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat49Code } from './hblDraftFormat49.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_787 disclaimer between cargo body and freight row
 * (below H 253, above H 171.5). Pin glyphs are 8pt full-width; Arimo is wider
 * so measured runs truncate mid-sentence ("…fully endorsed i") — restamp wrapped.
 */
export const FORMAT_49_LEGAL_CLIP = {
  x: 22,
  /** First baseline (pin "Shipped in appearent…"). */
  topY: 242.4,
  /** Keep baselines above freight top H 171.5. */
  bottomY: 174,
  maxWidth: 548,
  size: 7,
  leading: 10.5,
};

export const FORMAT_49_LEGAL_TEXT = [
  'Shipped in appearent good order and condition unless otherwise specified on board the aforementioned vessel the goods described above(the particular given being supplied by the shipper and the measurement,weight,quantity,brand contents, marks, numbers, quality and value being unknown to the carrier) for the carriage to the port of discharge or so near thereunto as she may safely go subject to the terms, conditions and exemptions of this Bill of Lading.',
  'In accepting this Bill of Lading the owners of the goods,expressly accepts and agree to all its stipulations on both pages, whether written, printed, stamped or otherwise interporated as fully as if they were all signed by the owners of the Goods.',
  'In witness where of the Master.Purser or Agent of the said vessel has signed the number of original Bills of Lading stated above, all of this tenor and date,one of which being accomplished, the others stand void one of the Bills of Lading must be given up fully endorsed in exchagne for the goods.',
].join(' ');

/** Disclaimer band below H 253 / above freight — skip pin glyphs there. */
export function isFormat49LegalGlyph(x: number, y: number, text: string): boolean {
  if (y < 172 || y > 250) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^According to the declaration/i.test(t)) return false;
  return /Shipped|appearent|accepting|witness|accomplished|endorsed|exchagne|Bill of Lading|carrier|stipulations|interporated/i.test(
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

export function stampHblDraftFormat49LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat49Code(face.code)) return;

  const clip = FORMAT_49_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_49_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 6.2;
    leading = 9.2;
    lines = wrapToWidth(fonts.latin, FORMAT_49_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 5.5;
    leading = 8.2;
    lines = wrapToWidth(fonts.latin, FORMAT_49_LEGAL_TEXT, size, clip.maxWidth);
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
