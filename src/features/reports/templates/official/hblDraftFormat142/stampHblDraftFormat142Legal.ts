import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';

/**
 * Pin rpm_ref_1339 "Take in Charge in apparently good condition…" legal: four size-7 baselines
 * @x 23 (166.5 / 157.1 / 147.8 / 138.4) between the "Above particulars furnished by
 * Shipper/Consignee" header (@176.2, size 8) and the freight-row top rule (H 126.5).
 * Static carrier legal — KEPT. This constant is the clip box used to recognise (and never
 * skip as a demo value / wipe) those glyphs.
 */
export const FORMAT_142_LEGAL_CLIP = {
  x: 23,
  topY: 170,
  bottomY: 130,
  maxX: 575,
  size: 7,
};

/** True for pin glyphs inside the Take-in-Charge legal block (kept). */
export function isFormat142LegalGlyph(x: number, y: number, size: number): boolean {
  return (
    x >= FORMAT_142_LEGAL_CLIP.x &&
    size <= FORMAT_142_LEGAL_CLIP.size &&
    y >= FORMAT_142_LEGAL_CLIP.bottomY &&
    y <= FORMAT_142_LEGAL_CLIP.topY
  );
}

/**
 * The measured face stores each legal run cut at 120 glyphs (extractor cap) while the pin runs
 * are 156-177 glyphs — drawn from the face they read "…as mentioned abo". The pin text is
 * restamped verbatim (static carrier legal, not Fresa identity) at the pin baselines, x 23, size 7.
 * Face runs inside the clip are skipped in the face loop so the legal is stamped exactly once.
 */
export const FORMAT_142_LEGAL_X = 23;
export const FORMAT_142_LEGAL_SIZE = 7;
export const FORMAT_142_LEGAL_LINES: ReadonlyArray<{ y: number; text: string }> = [
  {
    y: 166.5,
    text: 'Take in Charge in apparently good condition, herein at the place of receipt, for transport and delivery as mentioned above, unless otherwise stated. The MTO, in accordance with',
  },
  {
    y: 157.1,
    text: 'the provisions contained in the MTD, undertakes to perform or to procure the performance of the multimodal transport from the place at which the goods are taken in charge, to',
  },
  {
    y: 147.8,
    text: 'the place designated for delivery and assumes the responsibility for such transport. One of the MTD(s) must be surrendered, duly endorsed in exchange for the goods in witness',
  },
  {
    y: 138.4,
    text: 'where of the original MTD all of this tenor and date have been signed in the number indicated below one of which being accomplished the other(s) to be void',
  },
];

export function stampHblDraftFormat142Legal(page: PDFPage, fonts: { latin: PDFFont }): void {
  for (const line of FORMAT_142_LEGAL_LINES) {
    page.drawText(line.text, {
      x: FORMAT_142_LEGAL_X,
      y: line.y,
      size: FORMAT_142_LEGAL_SIZE,
      font: fonts.latin,
      color: rgb(0, 0, 0),
    });
  }
}
