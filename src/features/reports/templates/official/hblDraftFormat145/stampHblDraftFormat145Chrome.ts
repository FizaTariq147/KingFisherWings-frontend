import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1354 strokes are pure black at 0.5pt. */
export const FORMAT_145_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1354 logo IMAGE (@304×657 263.07×127) mid-right under the BL chip (H 786.5) and
 * above the AGENT DETAILS cell (H 656.5). FRESA DEMO is image-only — no under-logo letterhead.
 * Raw measured slots have logo = null.
 */
export const FORMAT_145_LOGO_BOX = {
  x: 304,
  y: 657,
  width: 263,
  height: 127,
};

type Line = readonly [number, number, number, number];

/**
 * The pin's 28 page-1 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format145-1354/_pin-geom-p1.json.
 */
export const FORMAT_145_PIN_LINES: ReadonlyArray<Line> = [
  [19.8, 822, 575.3, 822],
  [20, 822.3, 20, 19.8],
  [19.8, 20, 575.3, 20],
  [575, 822.3, 575, 19.8],
  [20, 532.5, 575, 532.5],
  [20, 724.5, 299, 724.5],
  [160.5, 560, 160.5, 506],
  [299.5, 801, 299.5, 506],
  [20, 560.5, 575, 560.5],
  [20, 642.5, 299, 642.5],
  [20, 505.5, 575, 505.5],
  [299, 656.5, 575, 656.5],
  [450.5, 532, 450.5, 487],
  [299, 786.5, 575, 786.5],
  [20, 486.5, 575, 486.5],
  [20, 801.5, 575, 801.5],
  [126.5, 506, 126.5, 488],
  [212.5, 505, 212.5, 487],
  [510.5, 505, 510.5, 487],
  [450.5, 486, 450.5, 185],
  [510.5, 486, 510.5, 185],
  [212.5, 486, 212.5, 185],
  [126.5, 486, 126.5, 185],
  [20, 184.5, 575, 184.5],
  [298.5, 185, 298.5, 20],
  [20, 94.5, 298, 94.5],
  [319, 24.5, 573, 24.5],
  [20, 144.5, 298, 144.5],
];

/** Restore the FORMAT_145 section grid after logo / BL / agent wipes nick it. */
export function strokeHblDraftFormat145SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_145_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_145_INK,
    });
  }
}
