import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1291 strokes are pure black (0,0,0) at 0.5pt. */
export const FORMAT_135_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1291 logo image (cm @302×662.14 269×129.86): the Fresa sail. The
 * letterhead face glyphs (MUMBAI--1111 / INDIA / Phone / Email) are drawn BELOW the
 * image (baselines 646.3 → 606.1), not over it, so the org logo takes the FULL pin box.
 */
export const FORMAT_135_PIN_LOGO_IMAGE = {
  x: 302,
  y: 662.14,
  width: 269,
  height: 129.86,
};

/** Org logo box = the full pin image box (rounded). */
export const FORMAT_135_LOGO_BOX = {
  x: 302,
  y: 662,
  width: 269,
  height: 130,
};

/**
 * Pin letterhead stack (MUMBAI--1111 / INDIA / Phone / Email face glyphs, size ~10,
 * baselines 646.3 / 632.9 / 619.5 / 606.1) — replaced by the org name + hub / TEL /
 * EMAIL. Stays above the routing labels (@567.5).
 */
export const FORMAT_135_LETTERHEAD_BASELINES = [646, 633, 620, 606] as const;

/**
 * The pin's 31 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format135-1291/_face135.json.
 */
export const FORMAT_135_PIN_LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  [20, 548.5, 575, 548.5],
  [20, 734.5, 299, 734.5],
  [160.5, 576, 160.5, 520],
  [299.5, 822, 299.5, 520],
  [20, 576.5, 300, 576.5],
  [20, 654.5, 299, 654.5],
  [20, 519.5, 575, 519.5],
  [20, 811.5, 575, 811.5],
  [50, 434, 205, 434],
  [50, 422, 205, 422],
  [205, 434, 296, 434],
  [205, 422, 296, 422],
  [296, 434, 370, 434],
  [296, 422, 370, 422],
  [370, 434, 444, 434],
  [370, 422, 444, 422],
  [444, 434, 510, 434],
  [444, 422, 510, 422],
  [510, 434, 563, 434],
  [510, 422, 563, 422],
  [50, 410, 205, 410],
  [205, 410, 296, 410],
  [296, 410, 370, 410],
  [370, 410, 444, 410],
  [444, 410, 510, 410],
  [510, 410, 563, 410],
  [20, 102.5, 298, 102.5],
  [298.5, 192, 298.5, 20],
  [20, 191.5, 575, 191.5],
  [299, 68.5, 575, 68.5],
  [410, 49, 570, 49],
];

/**
 * Restore the FORMAT_135 BILL OF LADING section grid after logo / letterhead / value
 * wipes nick it. Geometry from the pin only.
 */
export function strokeHblDraftFormat135SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_135_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_135_INK,
    });
  }
}
