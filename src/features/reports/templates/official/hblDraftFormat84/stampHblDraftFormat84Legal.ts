import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat84Code } from './hblDraftFormat84.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1019 fine-print band (below freight H 144.5, above issue H 85.5).
 * Pin glyphs are ~3.3pt full width; Arimo is wider — restamp wrapped so lines
 * do not truncate / bleed past V 575 into the signature band.
 */
export const FORMAT_84_LEGAL_CLIP = {
  x: 22,
  topY: 140.5,
  bottomY: 87,
  maxWidth: 548,
  size: 3.1,
  leading: 4.3,
};

export const FORMAT_84_LEGAL_TEXT = [
  '-Cargo at Port is at merchant risk, expenses and responsibility.',
  '-FCL',
  '-THC at destination payable by consignees as per line/port tariff.',
  '-Demurrage and detention shall be calculated and paid as per general tariff of the carrier.However if special free time conditions are granted,these rates applicable as per general tariff grid shall start from the day following the last free day.',
  '-Mis-declaration of cargo weight endangers crew, port workers and vessels safety. Your cargo may be weighed at any place and time of carriage and any mis-declaration will expose you to claims for all losses, expenses or damages whatsoever resulting thereof and be subject to freight surcharge.',
  '-The shipper acknowledges that the Carrier may carry the goods identified in this bill of lading on the deck of any vessel and in taking remittance of this bill of lading the Merchant (including the shipper, the consignee and the holder of the bill of lading, as the case may be) confirms his express acceptance of all the terms and conditions of this bill of lading and expressly confirms his unconditional and irrevocable consent to the possible carriage of the goods on the deck of any vessel.',
  'RECEIVED by the Carrier from the shipper in apparent good order and condition (unless otherwise noted herein) the total number of quantity of Containers or other packages or units as indicated above for Carriage subject to all the terms and conditions hereof (INCLUDING THE TERMS AND CONDITIONS ON THE REVERSE HEREOF AND THE TERMS AND CONDITIONS OF THE CARRIERS APPLICABLE TARIFF) from the place of Receipt or the port of Loading, whichever is applicable to the port of All claims and actions arising between the Carrier and the Merchant in relation with the contract of Carriage evidenced by this Bill of Lading shall be brought before the Courts of Dubai (UAE) and no other Court shall have jurisdiction with regards to any such claim or action. Notwithstanding the above, the Carrier is also entitled to bring the claim of action before the Discharge or the Place of Delivery, whichever is applicable. One original Bill of Lading duty endorsed must be surrendered by the Merchant to the Carrier in exchange for the Goods or Delivery order, in accepting this Bill of Lading, the Merchant expressly accepts and agress to all it\'s terms and conditions.',
  'IN WITNESS WHEREOF, the number of original Bills of Lading stated above all of this service date has been signed, one of which accomplished the other to stand void (OTHER TERMS AND CONDITIONS OF THE CONTRACT ON PAGE ONE/RIDER SHEET)',
].join(' ');

export function isFormat84LegalGlyph(x: number, y: number, text: string): boolean {
  if (y < 85 || y > 145) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^DISBURSEMENTS$/i.test(t)) return false;
  if (/^PLACE AND DATE/i.test(t)) return false;
  if (/^For\b/i.test(t)) return false;
  if (/as agents on behalf/i.test(t)) return false;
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

export function stampHblDraftFormat84LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat84Code(face.code)) return;

  const clip = FORMAT_84_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_84_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 2.9;
    leading = 4.0;
    lines = wrapToWidth(fonts.latin, FORMAT_84_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 2.7;
    leading = 3.8;
    lines = wrapToWidth(fonts.latin, FORMAT_84_LEGAL_TEXT, size, clip.maxWidth);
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
