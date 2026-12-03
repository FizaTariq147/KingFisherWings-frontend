import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1326 strokes are pure black (0,0,0) at 0.5pt. */
export const FORMAT_140_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1326 logo image (@333×683 209.21×101): mid-right, under the BL / CREATED chip
 * and above the Fresa letterhead glyphs (MUMBAI--1111 @672.4 …), so the org logo takes the pin box.
 */
export const FORMAT_140_LOGO_BOX = {
  x: 333,
  y: 683,
  width: 209,
  height: 101,
};

/**
 * Org letterhead baselines (company, hub, TEL, EMAIL) BELOW the logo at x 340. The Agent at
 * Destination band (label @605.5 / H 615.5) sits underneath: wipe bottom >= 620, left >= 301.
 */
export const FORMAT_140_LETTERHEAD_BASELINES = [672, 660, 648, 636] as const;
export const FORMAT_140_LETTERHEAD_FLOOR = 620;
export const FORMAT_140_LETTERHEAD_LEFT = 301;

type Line = readonly [number, number, number, number];

/**
 * The pin's 20 page-1 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format140-1326/_pin-geom-p1.json.
 */
export const FORMAT_140_PIN_LINES: ReadonlyArray<Line> = [
  [20, 804.5, 575, 804.5],
  [20, 529.5, 575, 529.5],
  [20, 721.5, 298, 721.5],
  [160.5, 560, 160.5, 501],
  [298.5, 804, 298.5, 500],
  [20, 560.5, 298, 560.5],
  [20, 640.5, 297, 640.5],
  [441, 478, 441, 459],
  [511, 478, 511, 459],
  [20, 500.5, 575, 500.5],
  [20, 458.5, 575, 458.5],
  [299, 615.5, 576, 615.5],
  [299, 786.5, 575, 786.5],
  [20, 478.5, 575, 478.5],
  [299.5, 159, 299.5, 20],
  [20, 130.5, 299, 130.5],
  [20, 101.5, 299, 101.5],
  [22, 78, 158, 78],
  [20, 159, 575, 159],
  [20, 20, 575, 20],
];

/**
 * Restore the FORMAT_140 section grid after logo / letterhead / BL / party wipes nick it.
 * Geometry from the pin only.
 */
export function strokeHblDraftFormat140SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_140_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_140_INK,
    });
  }
}
