import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat129Code } from './hblDraftFormat129.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0, 0, 0);

/**
 * Pin rpm_ref_1259 carries both legal paragraphs as justified, EXTRACTABLE text
 * that the pin itself clips (left paragraph runs past V 295.5 into the signature
 * column; right paragraph past the page edge). The face glyphs spill, so they are
 * skipped and the paragraphs are restamped line-for-line inside their own boxes.
 */

/** Left legal: x 22 → V 295.5 (pin lines @22, 7.4pt leading, y 252.1 → 23.7). */
export const FORMAT_129_LEFT_LEGAL_BOX = {
  x: 22,
  /** Stay clear of V 295.5 (stroke) by 3pt. */
  maxWidth: 270,
  size: 5.5,
  minSize: 4.4,
};

/** Right legal: x 298 → page content edge 575 (pin lines @298, size 6, y 73.6 → 33.4). */
export const FORMAT_129_RIGHT_LEGAL_BOX = {
  x: 298,
  maxWidth: 274,
  size: 6,
  minSize: 4.6,
};

export const FORMAT_129_LEFT_LEGAL: ReadonlyArray<{ y: number; text: string }> = [
  { y: 252.1, text: 'Neither Carrier of the Forwarding Agent is Responsible for Damage, Shortage, Weight, Description and' },
  { y: 244.8, text: 'contents of cargo as its been Declared by Shipper Cargo at port is at merchant risk,expenses and' },
  { y: 237.4, text: 'responsibility.' },
  { y: 230, text: 'As per Libyan decree nr 17' },
  { y: 222.6, text: 'no detention charges are payable if Consignees return the dry container within ten days after day of berthing of' },
  { y: 215.3, text: 'vessel. Return later than ten days will be subject to a detention charge of USD 10 per tue per day until returned' },
  { y: 207.9, text: 'no detention charges are payable if Consignees return the reefer container within three days after day of' },
  { y: 200.5, text: 'berthing of vessel. Return later than three days will be subject to a detention charge of USD 35 per tue per day' },
  { y: 193.2, text: 'until returned.' },
  { y: 185.8, text: 'THC at destination payable by Consignee as per declared by destination agent. All cargo expenses including' },
  { y: 178.4, text: "reloading of empty equipment are for Receivers' account. Mis-declaration of cargo weight endangers crew, port" },
  { y: 171.1, text: "workers and vessels' safety. Your cargo maybe weighed at any place and time of carriage and any Mis-" },
  { y: 163.7, text: 'declaration will expose you to claims for al losses, expenses or damages whatsoever resulting thereof and be' },
  { y: 156.3, text: 'subject to freight surcharge. The shipper acknowledges that the Carrier may carry the goods identified in this' },
  { y: 148.9, text: 'bill of lading on the deck of any vessel and in taking remittance of this bill of lading the Merchant (including the' },
  { y: 141.6, text: 'shipper, the consignee and the holder of the bill of lading as the case may be) Confirms his express' },
  { y: 134.2, text: 'acceptance of all the terms and conditions of this bill of lading and expressly confirms his unconditional and' },
  { y: 126.8, text: 'irrevocable consent to the possible carriage of the goods on the deck of any vessel. The Merchant is' },
  { y: 119.5, text: 'responsible for returning any empty container, with interior clean, free of any dangerous goods placards, labels' },
  { y: 112.1, text: 'or markings, at the designated place, The Merchant shall be liable to indemnify the Carrier for any loss or' },
  { y: 104.7, text: 'expense. Delivery will only be made on Payment of all Freight and Charges and to the named Consignee or' },
  { y: 97.4, text: 'any third party nominated by the Consignee by written instruction to the Carrier or his Agent, unless the' },
  { y: 90, text: 'Shipper following the exceptional measures adopted by various governments in relation will the outbreak of' },
  { y: 82.6, text: 'COVD-19 virus and the operational constraints resulting thereof, the Merchants are hereby notified that the' },
  { y: 75.3, text: 'carriage of cargo may be disrupted or delayed. Cargo may not be loaded on the intended vessel and may be' },
  { y: 67.9, text: "on forwarded to the port of dentation on any alternative vessel at Carrier's sole discretion.Furthermore in case" },
  { y: 60.5, text: 'of disruption of ports operations, the cargo may be discharged in any alternative port without notice and-' },
  { y: 53.1, text: 'subject to availability- be on forwarded to the original intended port of destination. Carrier reserve its rights to' },
  { y: 45.8, text: 'accomplish the bill of lading in any alternative port. All additional costs, including but not limited to storage,' },
  { y: 38.4, text: 'demurrage, plugging, monitoring at the alternative discharge port or extra on forwarding costs, shall be on' },
  { y: 31.1, text: "Merchant's account and payable before delivery and the carrier shall have no liability hatsoever for any loss or" },
  { y: 23.7, text: 'damage resulting thereof shipping instruction or otherwise weighted during the Carriage.' },
];

/**
 * Right legal. The pin clips "Carrier" / "or any" at the page edge, so the two
 * clipped line ends are completed from the pin raster (…to the Carrier / …or any).
 */
export const FORMAT_129_RIGHT_LEGAL: ReadonlyArray<{ y: number; text: string }> = [
  { y: 73.6, text: 'Bill of lading cannot be shared with any Third party Expect for Parties Mentioned on it.' },
  { y: 65.5, text: 'One Original Bill of Lading, duty endorsed must be surrendered by the Merchant to the Carrier' },
  { y: 57.5, text: '(together with any outstanding Freight) in exchange for the Goods or a Delivery Order or any' },
  { y: 49.5, text: 'applicable Electronic Release System IN WITNESS WHEREOF the Carrier or their Agent has signed' },
  { y: 41.4, text: 'the number of Bill of Lading stated at the top, all of this tenor and date, and whenever one original bill' },
  { y: 33.4, text: 'of lading has been surrendered all other Bill of Lading shall be void.' },
];

/**
 * True for pin legal glyphs that must NOT be painted from the face:
 *  - left paragraph: every size-5.5 run at y ≤ 253 (justified words spill past
 *    V 295.5 into the Number-of-Originals / Freight / Signed column);
 *  - right paragraph: size-6 runs at x ≥ 296 and y ≤ 76 (spill past the page edge).
 * "(as agents only)" is size 6 @507,177.1 and is kept.
 */
export function isFormat129LegalGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  if (!String(text || '').trim()) return false;
  if (size <= 5.75 && y <= 253.5 && y >= 20) return true;
  if (size > 5.75 && size <= 6.5 && x >= 296 && y <= 76 && y >= 28) return true;
  return false;
}

/** Largest size ≤ box.size at which every line fits box.maxWidth. */
function paragraphSize(
  font: PDFFont,
  lines: ReadonlyArray<{ text: string }>,
  box: { maxWidth: number; size: number; minSize: number },
): number {
  let size = box.size;
  const widest = () =>
    Math.max(...lines.map((line) => font.widthOfTextAtSize(line.text, size)));
  while (size > box.minSize && widest() > box.maxWidth) size -= 0.05;
  return size;
}

function stampParagraph(
  page: PDFPage,
  fonts: FaceFonts,
  lines: ReadonlyArray<{ y: number; text: string }>,
  box: { x: number; maxWidth: number; size: number; minSize: number },
): void {
  const font = fonts.latin;
  const size = paragraphSize(font, lines, box);
  for (const line of lines) {
    // Last-resort clip: never let a line cross its own column.
    let draw = line.text;
    while (draw.length > 1 && font.widthOfTextAtSize(draw, size) > box.maxWidth) {
      draw = draw.slice(0, -1);
    }
    page.drawText(draw, {
      x: box.x,
      y: line.y,
      size,
      font,
      color: INK,
    });
  }
}

/**
 * Restamp both legal paragraphs, clipped to their own column:
 * left x 22 → 292 (never into the signature column at V 295.5), right x 298 → 572.
 * Pin glyphs are skipped in the face loop, so no white wipe is needed.
 */
export function stampHblDraftFormat129LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  _frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat129Code(face.code)) return;
  stampParagraph(page, fonts, FORMAT_129_LEFT_LEGAL, FORMAT_129_LEFT_LEGAL_BOX);
  stampParagraph(page, fonts, FORMAT_129_RIGHT_LEGAL, FORMAT_129_RIGHT_LEGAL_BOX);
}
