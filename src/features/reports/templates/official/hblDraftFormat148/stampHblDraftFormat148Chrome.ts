import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1361 strokes are pure black at 0.5pt. */
export const FORMAT_148_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1361 logo IMAGE (@381×737 111.86×54) mid-right under the BL / DRAFT chip.
 * Letterhead glyphs (MUMBAI--1111 / INDIA / Phone / Email) sit BELOW the logo above the
 * Agent at Destination band. Raw measured logo is already correct; normalizer keeps it.
 */
export const FORMAT_148_LOGO_BOX = {
  x: 381,
  y: 737,
  width: 112,
  height: 54,
};

/** Letterhead must stay above Agent at Destination label (@609.5) / H 618.5. */
export const FORMAT_148_LETTERHEAD_FLOOR = 620;

type Line = readonly [number, number, number, number];

/** Page-1 pin strokes (23) — reports/qa/fresa-multi-format/hbl-format148-1361/_pin-geom-p1.json. */
export const FORMAT_148_PIN_LINES: ReadonlyArray<Line> = [
  [20, 804.5, 575, 804.5],
  [20, 544.5, 575, 544.5],
  [20, 725.5, 298, 725.5],
  [160.5, 569, 160.5, 520],
  [298.5, 804, 298.5, 520],
  [20, 569.5, 298, 569.5],
  [20, 647.5, 298, 647.5],
  [20, 520.5, 575, 520.5],
  [299, 618.5, 575, 618.5],
  [299, 791.5, 575, 791.5],
  [299, 682.5, 575, 682.5],
  [100, 499, 100, 480],
  [447, 499, 447, 480],
  [507, 499, 507, 480],
  [163, 499, 163, 480],
  [20, 499, 575, 499],
  [20, 480, 575, 480],
  [446.5, 545, 446.5, 521],
  [506.5, 545, 506.5, 521],
  [20, 142.5, 480, 142.5],
  [20, 117.5, 575, 117.5],
  [20, 169, 575, 169],
  [20, 20, 575, 20],
];

export function strokeHblDraftFormat148SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_148_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_148_INK,
    });
  }
}
