import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat51Code } from './hblDraftFormat51.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_790 mid-right Received clause (right of V 300.5, above Delivery
 * Agent @567.5 / below logo floor ~653.5). Pin glyphs are 4pt; Arimo is wider —
 * restamp wrapped so nothing bleeds past V 575 or into Delivery Agent.
 */
export const FORMAT_51_LEGAL_CLIP = {
  x: 303,
  topY: 648.7,
  bottomY: 572,
  maxWidth: 266,
  size: 3.5,
  leading: 5.3,
};

export const FORMAT_51_LEGAL_TEXT =
  'Received in apparent good order and condition, weight, measure, marks, numbers, quality. up contents and value unknown, for carriage to the Port of Discharge or so near thereunto as the vessel may safely get and lie always afloat, to be delivered in the like good order and condition at the aforesaid Port unto Consignees or their Assigns, or their Bailee they paying freight as indicated to the left plus other charges incurred in accordance with the provisions contained in this Bill of Lading. The term apparent good order & condition used in this Bill of Lading with reference to iron, steel, metal products, wood & wood products does not mean that the goods when received were free from visible rust, moisture, staining, chaffing and / or breakage, and this term used for containerised cargo doesnot mean that the Carriers have checked contents / packages stuffed by the shipper into the container unless specifically mentioned in this B/L the cargo stuffed in container/s having been checked by the Carrier. In accepting this Bill of Lading the Merchant expressly accepts and agrees to all its stipulations on both pages, whether written, printed stamped or otherwise incorporated, as fully as if they were all signed by the Merchant One original Bill of Lading must be surrendered duly endorsed in exchange for the goods or delivery order. IN WITNESS whereof the Master of the said Vessel has signed the number of original Bills of Lading stated below, all of this tenor and date, one of which being accomplished, the others to stand void.';

/** Mid-right Received band above Delivery Agent — skip every glyph there. */
export function isFormat51LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 300 || y < 570 || y > 655) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Delivery Agent$/i.test(t)) return false;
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

export function stampHblDraftFormat51LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat51Code(face.code)) return;

  const clip = FORMAT_51_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_51_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 3.2;
    leading = 4.8;
    lines = wrapToWidth(fonts.latin, FORMAT_51_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 3.0;
    leading = 4.5;
    lines = wrapToWidth(fonts.latin, FORMAT_51_LEGAL_TEXT, size, clip.maxWidth);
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
