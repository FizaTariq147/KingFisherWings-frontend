import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1327 strokes are pure black at 0.5pt. */
export const FORMAT_141_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1327 logo IMAGE (@301×656.21 273×131.79): fills the Consignee-right cell under the
 * BL chip down to H 651.5. The pin has NO letterhead glyphs under the logo (FRESA DEMO is baked
 * into the image only), so the org chrome here is the logo box and nothing else.
 */
export const FORMAT_141_LOGO_BOX = {
  x: 301,
  y: 656,
  width: 273,
  height: 132,
};

type Line = readonly [number, number, number, number];

/**
 * The pin's 36 page-1 vector strokes —
 * reports/qa/fresa-multi-format/hbl-format141-1327/_pin-geom-p1.json.
 */
export const FORMAT_141_PIN_LINES: ReadonlyArray<Line> = [
  [19.5, 822, 575.5, 822],
  [20, 822.5, 20, 19.5],
  [19.5, 20, 575.5, 20],
  [575, 822.5, 575, 19.5],
  [20, 809.5, 575, 809.5],
  [299.5, 810, 299.5, 542],
  [20, 724.5, 300, 724.5],
  [20, 651.5, 575, 651.5],
  [300, 793.5, 575, 793.5],
  [20, 577.5, 575, 577.5],
  [90.5, 577, 90.5, 542],
  [153.5, 577, 153.5, 542],
  [20, 563.5, 575, 563.5],
  [20, 541.5, 575, 541.5],
  [382.5, 577, 382.5, 542],
  [489.5, 577, 489.5, 542],
  [121.5, 541, 121.5, 496],
  [191.5, 541, 191.5, 496],
  [329.5, 542, 329.5, 496],
  [449.5, 541, 449.5, 496],
  [20, 526.5, 575, 526.5],
  [20, 495.5, 575, 495.5],
  [20, 793.5, 299, 793.5],
  [20, 711.5, 299, 711.5],
  [20, 637.5, 299, 637.5],
  [296, 637.5, 575, 637.5],
  [20, 468.5, 575, 468.5],
  [20, 180, 575, 180],
  [296.5, 169, 296.5, 20],
  [35, 56, 202, 56],
  [129.5, 179, 129.5, 126],
  [20, 125.5, 220, 125.5],
  [20, 147.5, 220, 147.5],
  [220.5, 169, 220.5, 126],
  [20, 169, 575, 169],
  [20, 20, 575, 20],
];

/**
 * Restore the FORMAT_141 section grid after logo / BL wipes nick it. Geometry from the pin only.
 */
export function strokeHblDraftFormat141SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_141_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_141_INK,
    });
  }
}
