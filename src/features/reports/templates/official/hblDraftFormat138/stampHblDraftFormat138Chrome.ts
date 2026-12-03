import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1321 strokes are pure black (0,0,0) at 0.5pt. */
export const FORMAT_138_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1321 logo image (img_p0_1 @359×672 151.21×73): mid-right in the Consignee cell
 * band (above H 671.5, below H 746.5). The org company / hub / TEL / EMAIL letterhead sits
 * BELOW the logo in the (empty) AGENTE DESPACHANTE band (H 671.5 → H 593.5).
 */
export const FORMAT_138_LOGO_BOX = {
  x: 359,
  y: 672,
  width: 151,
  height: 73,
};

/**
 * Letterhead under the logo in the AGENTE DESPACHANTE value band.
 * Company sits BELOW the pin label (@302,662.5) so it never overprints "AGENTE DESPACHANTE".
 */
export const FORMAT_138_LETTERHEAD_COMPANY_Y = 650;
export const FORMAT_138_LETTERHEAD_BASELINES = [639, 628, 617] as const;
export const FORMAT_138_LETTERHEAD_FLOOR = 600;

type Line = readonly [number, number, number, number];

/**
 * The pin's 15 page-1 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format138-1321/_pin-geom-p1.json. Page 2 has none.
 */
export const FORMAT_138_PIN_LINES: ReadonlyArray<Line> = [
  [20, 567.5, 299, 567.5],
  [20, 746.5, 575, 746.5],
  [160.5, 594, 160.5, 541],
  [299.5, 822, 299.5, 540],
  [20, 593.5, 575, 593.5],
  [20, 671.5, 575, 671.5],
  [21, 540.5, 576, 540.5],
  [20, 821.5, 299, 821.5],
  [20, 145.5, 298, 145.5],
  [298.5, 196, 298.5, 20],
  [20, 197.5, 575, 197.5],
  [299, 102.5, 575, 102.5],
  [20, 110.5, 298, 110.5],
  [20, 46.5, 298, 46.5],
  [299, 168.5, 575, 168.5],
];

/**
 * Restore the FORMAT_138 section grid after logo / letterhead / B/L wipes nick it.
 * Geometry from the pin only (page 1; the pin has NO outer page box and page 2 is empty).
 */
export function strokeHblDraftFormat138SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_138_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_138_INK,
    });
  }
}
