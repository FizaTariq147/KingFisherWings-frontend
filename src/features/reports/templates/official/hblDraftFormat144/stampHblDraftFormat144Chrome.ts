import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1353 strokes are pure black at 0.5pt. */
export const FORMAT_144_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1353 logo IMAGE (@312×662 246.5×119) mid-right under the B/L chip (H 781.5) and
 * above the Delivery Agent's Address cell (H 661.5). FRESA DEMO is baked into the image — there
 * are NO under-logo letterhead glyphs. Raw measured slots have logo = null.
 */
export const FORMAT_144_LOGO_BOX = {
  x: 312,
  y: 662,
  width: 247,
  height: 119,
};

/**
 * Delivery Agent's Address cell (label @304,652.5 stays). Org / hub / TEL EMAIL stamp in bound
 * chrome only — branding company is null so logo wipes never paint into this cell.
 */
export const FORMAT_144_AGENT_FLOOR = 565;
export const FORMAT_144_AGENT_LEFT = 301;

type Line = readonly [number, number, number, number];

/**
 * The pin's 20 page-1 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format144-1353/_pin-geom-p1.json.
 */
export const FORMAT_144_PIN_LINES: ReadonlyArray<Line> = [
  [19.8, 797, 575.3, 797],
  [20, 797.3, 20, 19.8],
  [19.8, 20, 575.3, 20],
  [575, 797.3, 575, 19.8],
  [20, 537.5, 575, 537.5],
  [20, 721.5, 299, 721.5],
  [160.5, 564, 160.5, 508],
  [299.5, 797, 299.5, 509],
  [20, 564.5, 575, 564.5],
  [20, 643.5, 299, 643.5],
  [20, 508.5, 575, 508.5],
  [299, 661.5, 575, 661.5],
  [438.5, 564, 438.5, 508],
  [299, 781.5, 575, 781.5],
  [20, 489.5, 575, 489.5],
  [20, 209.5, 575, 209.5],
  [298.5, 209, 298.5, 44],
  [20, 91.5, 575, 91.5],
  [20, 43.5, 575, 43.5],
  [299, 62.5, 575, 62.5],
];

/**
 * Restore the FORMAT_144 section grid after logo / BL / delivery-agent wipes nick it.
 * Geometry from the pin only. Page 2 is an empty stub (no strokes).
 */
export function strokeHblDraftFormat144SectionGrid(page: PDFPage, pageIndex = 0): void {
  if (pageIndex !== 0) return;
  for (const [x1, y1, x2, y2] of FORMAT_144_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_144_INK,
    });
  }
}
