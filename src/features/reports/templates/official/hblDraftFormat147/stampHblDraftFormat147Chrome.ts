import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1359 strokes are pure black at 0.5pt. */
export const FORMAT_147_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1359 logo IMAGE (@310×700 252.71×122) mid-right above DRAFT / OCEAN BILL OF
 * LADING / BOOKING chips. FRESA DEMO is image-only — no under-logo letterhead. Raw logo = null.
 */
export const FORMAT_147_LOGO_BOX = {
  x: 310,
  y: 700,
  width: 253,
  height: 122,
};

type Line = readonly [number, number, number, number];

/** Page-1 pin strokes (33) — reports/qa/fresa-multi-format/hbl-format147-1359/_pin-geom-p1.json. */
export const FORMAT_147_PIN_LINES_P1: ReadonlyArray<Line> = [
  [20, 575.5, 575, 575.5],
  [20, 608.5, 300, 608.5],
  [20, 554.5, 575, 554.5],
  [299.5, 822, 299.5, 523],
  [20, 679.5, 299, 679.5],
  [20, 523.5, 575, 523.5],
  [437.5, 682, 437.5, 662],
  [150.5, 608, 150.5, 524],
  [20, 821.5, 300, 821.5],
  [299, 681.5, 575, 681.5],
  [20, 750.5, 299, 750.5],
  [417.5, 575, 417.5, 555],
  [21, 494, 575, 494],
  [299, 661.5, 575, 661.5],
  [20, 213.5, 575, 213.5],
  [20, 192.5, 575, 192.5],
  [199.5, 192, 199.5, 152],
  [322.5, 192, 322.5, 152],
  [420.5, 192, 420.5, 152],
  [20, 151.5, 575, 151.5],
  [400.5, 151, 400.5, 65],
  [20, 65.5, 575, 65.5],
  [495.5, 192, 495.5, 152],
  [23.8, 47, 215.3, 47],
  [24, 47.3, 24, 21.8],
  [23.8, 22, 215.3, 22],
  [215, 47.3, 215, 21.8],
  [279.8, 45, 471.3, 45],
  [280, 45.3, 280, 19.8],
  [279.8, 20, 471.3, 20],
  [471, 45.3, 471, 19.8],
  [401, 129.5, 575, 129.5],
  [401, 107.5, 575, 107.5],
];

/** Page-2 annex table strokes (16). */
export const FORMAT_147_PIN_LINES_P2: ReadonlyArray<Line> = [
  [22, 821, 202, 821],
  [22, 811, 202, 811],
  [202, 821, 292, 821],
  [202, 811, 292, 811],
  [292, 821, 382, 821],
  [292, 811, 382, 811],
  [382, 821, 452, 821],
  [382, 811, 452, 811],
  [22, 801, 202, 801],
  [22, 791, 202, 791],
  [202, 801, 292, 801],
  [202, 791, 292, 791],
  [292, 801, 382, 801],
  [292, 791, 382, 791],
  [382, 801, 452, 801],
  [382, 791, 452, 791],
];

export function strokeHblDraftFormat147SectionGrid(page: PDFPage, pageIndex = 0): void {
  const lines = pageIndex === 0 ? FORMAT_147_PIN_LINES_P1 : FORMAT_147_PIN_LINES_P2;
  for (const [x1, y1, x2, y2] of lines) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_147_INK,
    });
  }
}
