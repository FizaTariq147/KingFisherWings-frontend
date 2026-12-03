import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1358 strokes are pure black at 0.5pt. */
export const FORMAT_146_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1358 logo IMAGE (@301×735 274×87) top-right above H 734.5. FRESA DEMO is
 * image-only — no under-logo letterhead. Mid-right agent stack (@713.5) sits BELOW the logo
 * floor next to "Consigned to order of". Raw measured slots have logo = null.
 */
export const FORMAT_146_LOGO_BOX = {
  x: 301,
  y: 735,
  width: 274,
  height: 87,
};

type Line = readonly [number, number, number, number];

/**
 * The pin's 24 page-1 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format146-1358/_pin-geom-p1.json.
 */
export const FORMAT_146_PIN_LINES: ReadonlyArray<Line> = [
  [20, 594.5, 300, 594.5],
  [20, 567.5, 300, 567.5],
  [300.5, 822, 300.5, 516],
  [20, 734.5, 575, 734.5],
  [20, 663.5, 301, 663.5],
  [20, 513.5, 575, 513.5],
  [20, 540.5, 299, 540.5],
  [379.5, 261, 571.5, 261],
  [380, 261.5, 380, 222.5],
  [379.5, 223, 571.5, 223],
  [571, 261.5, 571, 222.5],
  [38.5, 261, 230.5, 261],
  [39, 261.5, 39, 222.5],
  [38.5, 223, 230.5, 223],
  [230, 261.5, 230, 222.5],
  [37, 129.5, 572, 129.5],
  [365.5, 158, 365.5, 20],
  [236.5, 159, 236.5, 99],
  [37, 99.5, 364, 99.5],
  [36.8, 159, 572.3, 159],
  [37, 159.3, 37, 19.8],
  [36.8, 20, 572.3, 20],
  [572, 159.3, 572, 19.8],
  [36, 295.5, 575, 295.5],
];

/** Restore the FORMAT_146 section grid after logo / BL / agent wipes nick it. */
export function strokeHblDraftFormat146SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_146_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_146_INK,
    });
  }
}
