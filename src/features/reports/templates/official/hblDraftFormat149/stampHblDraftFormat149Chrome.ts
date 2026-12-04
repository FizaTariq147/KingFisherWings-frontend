import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1365 strokes are pure black at 0.5pt. */
export const FORMAT_149_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1365 logo IMAGE (@301×637.69 272×131.31) fills the mid-right cell under the
 * BL / MTD chip down to H 633.5. FRESA DEMO is image-only — no under-logo letterhead glyphs.
 * Raw measured logo = null.
 */
export const FORMAT_149_LOGO_BOX = {
  x: 301,
  y: 638,
  width: 272,
  height: 131,
};

type Line = readonly [number, number, number, number];

/** Page-1 pin strokes (19) — reports/qa/fresa-multi-format/hbl-format149-1365/_pin-geom-p1.json. */
export const FORMAT_149_PIN_LINES: ReadonlyArray<Line> = [
  [19.8, 822, 575.3, 822],
  [20, 822.3, 20, 36.8],
  [19.8, 37, 575.3, 37],
  [575, 822.3, 575, 36.8],
  [20, 771.5, 575, 771.5],
  [20, 532.5, 300, 532.5],
  [20, 703.5, 299, 703.5],
  [299.5, 822, 299.5, 483],
  [20, 557.5, 300, 557.5],
  [20, 633.5, 575, 633.5],
  [300, 797.5, 575, 797.5],
  [20, 507.5, 575, 507.5],
  [21, 483, 573, 483],
  [21, 468, 573, 468],
  [20, 132.5, 575, 132.5],
  [107.5, 203, 107.5, 133],
  [20, 203.5, 575, 203.5],
  [206.5, 203, 206.5, 133],
  [424.5, 203, 424.5, 133],
];

export function strokeHblDraftFormat149SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_149_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_149_INK,
    });
  }
}
