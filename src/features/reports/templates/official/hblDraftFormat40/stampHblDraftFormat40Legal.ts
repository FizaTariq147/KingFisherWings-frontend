import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat40Code } from './hblDraftFormat40.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_717 legal cell (right of V 298.5, between H 157.5 and H 90.5).
 * Pin glyphs are 4pt but measured line ends run past outer V 575 (Arimo is
 * wider than Arial) — restamp wrapped inside the cell so nothing bleeds into
 * the signature band below or past the right border.
 */
export const FORMAT_40_LEGAL_CLIP = {
  x: 300,
  /** First baseline (pin "* Taken in charge…"). */
  topY: 152.7,
  /** Keep baselines above H 90.5 / signature floor. */
  bottomY: 92,
  /** Right edge inset from outer V 575 (keep end ≤ ~572). */
  maxWidth: 268,
  /** Slightly under pin 4pt so Arimo metrics fit the same cell. */
  size: 3.5,
  leading: 4.55,
};

/** Pin legal block (joined measured lines @ size 4). */
export const FORMAT_40_LEGAL_TEXT = [
  '* Taken in charge apparently good condition herein at the place of receipt for transport and delivery as mentioned above, unless otherwise stated. The',
  'MTO in accordance with the provisions contained in the provisions contained in the MTD undertakes to perform or to procure the performance of the',
  'multimodal transport from the place at which the goods are taken in charge, to the place designated for delivery and assumes responsibility for such',
  "transport. * one of the MTD's must be surrendered, duly endorsed in exchange for the goods. In witness where of the original MTD all of this tenor and",
  'date have been signed in the number indicated below one of which being accomplished the other(s) to be void. Term and condition overleaf. *',
  'Demurrage/ Detention charge at port of destination payable by consignee as per lines tariff. * No. of Packages mentioned above have been received in',
  'Apparent Good Condition carrier does not certify the content of the package and is not responsible for any shortage there in. * By accepting this bill of',
  'Loading, the shipper accept his responsibility to wards the carrier for payment of freight(in case of freight collect shipment) Accrued Ground rent,',
  'reshipment or disposal cost(as the case may be) if the consignee fails to take delivery of the cargo within 90 days from the date the cargo reached',
  'destination. * The carrier reserves the night to repack the goods if the same are not in seaworthy packing. The packing condition will be certified by the',
  'local bonded warehouse or competent surveyor, and the shipper by the virtue of accepting this Bill of Lading accepts the liability towards the cost for the',
  'same.',
].join(' ');

export function isFormat40LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 290 || y < 90 || y > 157) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  return (
    /^\*\s*Taken in charge/i.test(t) ||
    /^MTO in accordance/i.test(t) ||
    /^multimodal transport/i.test(t) ||
    /^transport\.\s*\*\s*one of the MTD/i.test(t) ||
    /^date have been signed/i.test(t) ||
    /^Demurrage\/\s*Detention/i.test(t) ||
    /^Apparent Good Condition/i.test(t) ||
    /^Loading,\s*the shipper/i.test(t) ||
    /^reshipment or disposal/i.test(t) ||
    /^destination\.\s*\*\s*The carrier/i.test(t) ||
    /^local bonded warehouse/i.test(t) ||
    /^same\.$/i.test(t)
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
 * Wipe pin legal runs and redraw wrapped inside FORMAT_40_LEGAL_CLIP.
 * Runs unbound so catalogue preview also stays inside the cell.
 */
export function stampHblDraftFormat40LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat40Code(face.code)) return;

  const clip = FORMAT_40_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_40_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.floor((clip.topY - clip.bottomY) / leading) + 1;
  if (lines.length > maxLines) {
    size = 3.2;
    leading = 4.2;
    lines = wrapToWidth(fonts.latin, FORMAT_40_LEGAL_TEXT, size, clip.maxWidth);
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
