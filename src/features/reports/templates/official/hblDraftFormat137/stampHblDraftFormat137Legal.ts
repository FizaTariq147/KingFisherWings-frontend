import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';

/**
 * Pin rpm_ref_1317 legal blocks (both KEPT, never wiped):
 *  - bottom-left "RECEIVED by Carrier, so far as can be reasonably ascertained…" (size 4,
 *    x 36→~360, baselines 75.7 → 22.1) — face runs are truncated at 120 glyphs, so these are
 *    restamped verbatim from the pin (`stampHblDraftFormat137ReceivedLegal`);
 *  - right "These items are controlled by the U.S. Government…" (size 4, x 350, 197.6 → 176.2)
 *    — kept as face glyphs.
 */
export const FORMAT_137_RECEIVED_LEGAL_CLIP = {
  maxX: 360,
  topY: 80,
  size: 4.5,
};

export const FORMAT_137_EXPORT_CONTROL_CLIP = {
  x: 350,
  topY: 200,
  bottomY: 175,
  size: 4.5,
};

/** True for pin glyphs inside the bottom-left RECEIVED legal. */
export function isFormat137ReceivedLegalGlyph(x: number, y: number, size: number): boolean {
  return (
    x < FORMAT_137_RECEIVED_LEGAL_CLIP.maxX &&
    size <= FORMAT_137_RECEIVED_LEGAL_CLIP.size &&
    y <= FORMAT_137_RECEIVED_LEGAL_CLIP.topY
  );
}

/** True for pin glyphs inside the right-hand US export-control legal. */
export function isFormat137ExportControlGlyph(x: number, y: number, size: number): boolean {
  return (
    x >= FORMAT_137_EXPORT_CONTROL_CLIP.x &&
    size <= FORMAT_137_EXPORT_CONTROL_CLIP.size &&
    y >= FORMAT_137_EXPORT_CONTROL_CLIP.bottomY &&
    y <= FORMAT_137_EXPORT_CONTROL_CLIP.topY
  );
}

/** Either legal block — never dropped by letterhead / demo filters. */
export function isFormat137LegalGlyph(x: number, y: number, size: number): boolean {
  return isFormat137ReceivedLegalGlyph(x, y, size) || isFormat137ExportControlGlyph(x, y, size);
}

/**
 * The measured face stores each RECEIVED legal run cut at 120 glyphs (extractor cap) while the
 * pin runs are 173-189 glyphs — drawn from the face they read "…(unless othe". The pin text is
 * restamped verbatim (static carrier legal, not Fresa identity) at the pin baselines, x 36, size 4.
 */
export const FORMAT_137_RECEIVED_LEGAL_X = 36;
export const FORMAT_137_RECEIVED_LEGAL_SIZE = 4;
export const FORMAT_137_RECEIVED_LEGAL_LINES: ReadonlyArray<{ y: number; text: string }> = [
  { y: 75.7, text: "RECEIVED by Carrier, so far as can be reasonably ascertained, in external apparent good order and condition (unless otherwise stated herein) the Goods as specified above for" },
  { y: 70.4, text: "carriage from the Place of Receipt or Port of Loading to the Port of Discharge or Place of Delivery, whichever is applicable. Not with standing any local customs or privileges to the" },
  { y: 65, text: "contrary, Merchant agrees on acceptance of contract or acceptance or notice of this Bill to be bound, and that the Goods and Services as evidenced herein are subject to, all terms of" },
  { y: 59.6, text: "the Bill including but not limited to Defences (as defined), indemnities, liberties and the law & jurisdiction provisions hereof whether appearing on the front or reverse or whether printed" },
  { y: 54.3, text: "or stamped or otherwise incorporated here in and in the Carrier's Tariff, as if all signed by the Merchant. Above particulars of the Goods and address details are as provided and as" },
  { y: 48.9, text: "declared by Merchant and are stated without warranty, liability or responsibility as to correctness by Carrier. Where the Bill is non-negotiable and unless Merchant gives written notice" },
  { y: 43.6, text: "of and Carrier has given written agreement to the contrary prior to Carrier's acceptance of the Goods, or if this is an Express Bill, then Carrier may give delivery of the Goods to the" },
  { y: 38.2, text: "named Merchant in the Consignee's box above (subject to payment of outstanding Freight and Charges), upon reasonable proof of identity and without the surrendering of any Original" },
  { y: 32.9, text: "Bill. Where the Bill is negotiable (To Order / of) in accordance with the terms of this Bill, one original Bill of Lading, duly endorsed, must be surrendered by the Merchant to the Carrier" },
  { y: 27.5, text: "(together with payment of outstanding Freight and Charges) in exchange for the Goods or a Delivery Order. IN WITNESS WHEREOF the Carrier or their Agent has signed the number" },
  { y: 22.1, text: "of Bills of Lading stated above, all of this tenor and date, and wherever as required by this Bill one original Bill of Lading has been surrendered all other Bills of Lading shall be void." },
];

export function stampHblDraftFormat137ReceivedLegal(
  page: PDFPage,
  fonts: { latin: PDFFont },
): void {
  for (const line of FORMAT_137_RECEIVED_LEGAL_LINES) {
    page.drawText(line.text, {
      x: FORMAT_137_RECEIVED_LEGAL_X,
      y: line.y,
      size: FORMAT_137_RECEIVED_LEGAL_SIZE,
      font: fonts.latin,
      color: rgb(0, 0, 0),
    });
  }
}
