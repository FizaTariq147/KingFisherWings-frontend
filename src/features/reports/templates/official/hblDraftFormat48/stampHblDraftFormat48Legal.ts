import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat48Code } from './hblDraftFormat48.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

type LegalClip = {
  x: number;
  topY: number;
  bottomY: number;
  maxWidth: number;
  size: number;
  leading: number;
};

/**
 * Pin rpm_ref_786 mid-right RECEIVED cell (below logo floor H 650.5, above
 * routing H 576.5). Pin glyphs are 6pt; Arimo is wider — restamp wrapped.
 */
export const FORMAT_48_RECEIVED_CLIP: LegalClip = {
  x: 303,
  topY: 643.6,
  bottomY: 578,
  maxWidth: 266,
  size: 5.5,
  leading: 8,
};

/**
 * Pin mid-right tariff / ALL DESTINATION cell (below H 576.5, above cargo H 463.5).
 * Keep below FCL @567.5.
 */
export const FORMAT_48_TARIFF_CLIP: LegalClip = {
  x: 304,
  topY: 556.6,
  bottomY: 470,
  maxWidth: 265,
  size: 5.2,
  leading: 8,
};

/**
 * Pin bottom "carriage by sea" disclaimer (above outer H 32, below signature H 101.5).
 */
export const FORMAT_48_BOTTOM_LEGAL_CLIP: LegalClip = {
  x: 23,
  topY: 94.7,
  bottomY: 36,
  maxWidth: 545,
  size: 4.5,
  leading: 6.5,
};

export const FORMAT_48_RECEIVED_TEXT =
  'RECEIVED on board vessel at port of receipt named herein the container and / or goods as enumerated below in the apparent good order and condition unless otherwise state (weight, measure, brand, contents, quality and value unknown) to be transported as provided herein for delivery alongside at mentioned port of discharge (or as near to ass the vessel may safely get). Subject always to the exceptions, Limitations, conditions, Liberties mentioned on this and the reverse side hereof which are mutually agreed upon by acceptance of this Bill of Lading in witness whereof the stated number of original Bills of Lading all of their tenor and date have been signed one of which being accomplished the other(s) to stand void, One Original Bill of Lading must be surrendered duly endorsed in exchange for the Goods or delivery order.';

export const FORMAT_48_TARIFF_TEXT =
  "ALL DESTINATION CHARGES INCLUDING APPLICABLE SURCHARGES IF ANY, PAYABLE BY CONSIGNEE AT PER LINE'S TARIFF.CONTAINER CLEANING CHARGES, AND REPAIR COST FOR CONTAINER DAMAGES, IF ANY, CAUSED BY CARGO, OR DUE TO CARGO MISHANDLING OR FOR ANY REASON WHATSOEVER, SHALL BE TO THE CONSIGNEE ACCOUNT AND PAYABLE AS PER LINE'S TARIFF. EMPTY CONTAINER TO BE RETURNED TO LINE NOMINATED DEPOT AT CONSIGNEE'S COST AND RISK.SECURITY DEPOSIT PAYABLE AS PER LINE'S TARIFF AT POD TO POD CMC PAYABLE BY CONSIGNEE AS PER TARIFF. ALL THE CHARGES WILL BE ON SHIPPER ACCOUNT ONLY IF CONSIGNEE OR NOTIFY FAILS TO CLEAR CARGO/CONTAINER AT FINAL DESTINATION OR DEFAULT AGAINST ANY PAYMENT AT FINAL DESTINATION. FURTHER TERMS AND CONDITIONS FURNISHED BACK SIDE OF THE BL.";

export const FORMAT_48_BOTTOM_LEGAL_TEXT = [
  'The term "carriage by sea" by defination being the transport of goods, merchandise or their packing inclusive of containers and/or goods of any type between one port, the carrier is not and shall not be reponsible for:',
  'a) Any damage occasioned to the goods arising out of or in relation to the loading and unloading of containers and/or goods on or off the vessel: and/or',
  'b) Any damage to containers and/or goods before the loading and after the unloading of the said containers and/or goods from the vessel.',
  "c) Any damage caused to the containers and/or goods on board the vessel by yother containers in the course of loading or unloading of those other containers and/or goods on board the vessel by stevedores; and/or",
  "d) Any damage cuased to the containers and/or goods prior to loading and subsequent to the unloading of other containers and/or goods arising out of the vessel's ancillary equipment (or any part thereof) coming into contact with the said containers and/or goods lying on the quayside should the said containers and/or goodsto be stacked one on top of the other or improperly arranged on the quayside.",
  "e) Any Mis-information on the Import/Export General Manifest and re-export of import containers and/or goods and where appropirate to furnish guarantees to the Carrier's agent if these are breached.",
].join(' ');

/** Mid-right RECEIVED band. */
export function isFormat48ReceivedGlyph(x: number, y: number, text: string): boolean {
  if (x < 300 || y < 575 || y > 650) return false;
  return Boolean(String(text || '').trim());
}

/** Mid-right tariff band — keep FCL @567.5. */
export function isFormat48TariffGlyph(x: number, y: number, text: string): boolean {
  if (x < 300 || y < 468 || y > 565) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^FCL$/i.test(t)) return false;
  return true;
}

/** Bottom carriage-by-sea disclaimer. */
export function isFormat48BottomLegalGlyph(x: number, y: number, text: string): boolean {
  if (y < 34 || y > 98) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^E-mail/i.test(t)) return false;
  if (/^For,?$/i.test(t)) return false;
  return /carriage by sea|reponsible|damage|containers|Mis-information|quayside|stevedores|defination/i.test(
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

function stampClip(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  clip: LegalClip,
  text: string,
): void {
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = Math.max(4.2, size - 0.5);
    leading = Math.max(5.5, leading - 0.8);
    lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.2;
    leading = 5.5;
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

export function stampHblDraftFormat48LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat48Code(face.code)) return;

  stampClip(page, fonts, frame, FORMAT_48_RECEIVED_CLIP, FORMAT_48_RECEIVED_TEXT);
  stampClip(page, fonts, frame, FORMAT_48_TARIFF_CLIP, FORMAT_48_TARIFF_TEXT);
  stampClip(page, fonts, frame, FORMAT_48_BOTTOM_LEGAL_CLIP, FORMAT_48_BOTTOM_LEGAL_TEXT);
}
