import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1257 strokes are pure black (0,0,0) at 0.5pt. */
export const FORMAT_128_INK = rgb(0, 0, 0);
export const FORMAT_128_GREEN = FORMAT_128_INK;
const SECTION_TH = 0.5;

/**
 * Nominal pin page content box (595×842×1). The pin has NO continuous outer
 * Vs and no top/bottom page rules — this box only documents extents for
 * wipes; it is never stroked.
 */
export const FORMAT_128_OUTER = {
  left: 20,
  right: 575,
  top: 822,
  bottom: 26.5,
};

/**
 * Pin rpm_ref_1257 constructPath segments [x1, y1, x2, y2]
 * (reports/qa/fresa-multi-format/hbl-format128-1257/_pin-geom-p1.json).
 */
export const FORMAT_128_PIN_LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  // Title band / chip + party|agent dividers.
  [299.5, 822, 299.5, 791],
  [438.5, 822, 438.5, 792],
  [20, 791.5, 575, 791.5],
  [299.5, 792, 299.5, 513],
  // Party / Delivery Agent / Country of Origin / routing floors.
  [20, 720.5, 299, 720.5],
  [300, 743.5, 575, 743.5],
  [20, 645.5, 575, 645.5],
  [300, 620.5, 575, 620.5],
  [300, 601.5, 575, 601.5],
  [20, 566.5, 575, 566.5],
  [20, 539.5, 575, 539.5],
  [161.5, 567, 161.5, 513],
  [21, 513, 573, 513],
  // Cargo header + body floor.
  [20, 501, 575, 501],
  [20, 486, 575, 486],
  // Container table (header row + value row).
  [19.8, 444, 170, 444],
  [20, 444.3, 20, 430.8],
  [19.8, 431, 170, 431],
  [170, 444, 270, 444],
  [170, 431, 270, 431],
  [270, 444, 348, 444],
  [270, 431, 348, 431],
  [348, 444, 423, 444],
  [348, 431, 423, 431],
  [423, 444, 498, 444],
  [423, 431, 498, 431],
  [498, 444, 571.3, 444],
  [498, 431, 571.3, 431],
  [571, 444.3, 571, 430.8],
  [20, 431.3, 20, 417.8],
  [19.8, 418, 170, 418],
  [170, 418, 270, 418],
  [270, 418, 348, 418],
  [348, 418, 423, 418],
  [423, 418, 498, 418],
  [498, 418, 571.3, 418],
  [571, 431.3, 571, 417.8],
  // Freight table + issue / signature band.
  [20, 146, 575, 146],
  [151.5, 146, 151.5, 26],
  [240.5, 146, 240.5, 101],
  [311.5, 146, 311.5, 101],
  [400.5, 146, 400.5, 101],
  [485.5, 146, 485.5, 101],
  [20, 100.5, 575, 100.5],
  [20, 75.5, 299, 75.5],
  [299.5, 100, 299.5, 26],
  [21, 26.5, 300, 26.5],
  [151, 49.5, 299, 49.5],
];

/**
 * Restore FORMAT_128 BILL OF LADING FOR OCEAN TRANSPORT OR MULTIMODAL section
 * boxes after logo / Delivery Agent / BL / party / cargo wipes nick them.
 * Geometry from pin rpm_ref_1257 only — never invent outer page Vs.
 */
export function strokeHblDraftFormat128SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_128_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_128_INK,
    });
  }
}
