import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1293 strokes are pure black (0,0,0) at 0.5pt. */
export const FORMAT_136_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1293 logo image (img_p0_1 @385×721 101.5×49): the Fresa sail. The
 * letterhead face glyphs (company / MUMBAI--1111 / INDIA / Phone+Email) are drawn BELOW
 * the image (baselines 711.4 → 681.8), not over it, so the org logo takes the FULL pin box.
 */
export const FORMAT_136_LOGO_BOX = {
  x: 385,
  y: 721,
  width: 101.5,
  height: 49,
};

/**
 * Org letterhead baselines (company, hub, TEL, EMAIL). Stay ABOVE the Registration No. row
 * (@658.3) / Taken-in-charge legal (first baseline 647.6): wipe bottom >= 668.
 */
export const FORMAT_136_LETTERHEAD_BASELINES = [711.4, 700, 690, 680] as const;
export const FORMAT_136_LETTERHEAD_FLOOR = 668;

type Line = readonly [number, number, number, number];

/**
 * The pin's 31 page-1 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format136-1293/_pin-geom-p1.json.
 */
export const FORMAT_136_PIN_LINES: ReadonlyArray<Line> = [
  [19.8, 822, 575.3, 822],
  [20, 822.3, 20, 19.8],
  [19.8, 20, 575.3, 20],
  [575, 822.3, 575, 19.8],
  [20, 804.5, 575, 804.5],
  [20, 548.5, 299, 548.5],
  [20, 730.5, 300, 730.5],
  [163.5, 576, 163.5, 493],
  [299.5, 804, 299.5, 492],
  [20, 576.5, 575, 576.5],
  [425.8, 800, 571.3, 800],
  [426, 800.3, 426, 784.8],
  [425.8, 785, 571.3, 785],
  [571, 800.3, 571, 784.8],
  [426, 785.3, 426, 769.8],
  [425.8, 770, 571.3, 770],
  [571, 785.3, 571, 769.8],
  [20, 654.5, 575, 654.5],
  [20, 519.5, 575, 519.5],
  [20, 491.5, 575, 491.5],
  [120.5, 492, 120.5, 467],
  [220.5, 492, 220.5, 467],
  [435.5, 492, 435.5, 467],
  [510.5, 492, 510.5, 467],
  [20, 492, 575, 492],
  [20, 467, 575, 467],
  [20, 120.5, 575, 120.5],
  [437.5, 151, 437.5, 121],
  [159.5, 151, 159.5, 120],
  [298.5, 151, 298.5, 31],
  [20, 151, 575, 151],
];

/** Page 2 (blank terms back) = the outer box only — nothing else is on the pin. */
export const FORMAT_136_PIN_LINES_P2: ReadonlyArray<Line> = [
  [19.8, 822, 575.3, 822],
  [20, 822.3, 20, 19.8],
  [19.8, 20, 575.3, 20],
  [575, 822.3, 575, 19.8],
];

/**
 * Restore the FORMAT_136 section grid after logo / letterhead / signature / chip wipes nick
 * it. Geometry from the pin only. `pageIndex` 1 strokes the outer box only.
 */
export function strokeHblDraftFormat136SectionGrid(page: PDFPage, pageIndex = 0): void {
  const lines = pageIndex === 0 ? FORMAT_136_PIN_LINES : FORMAT_136_PIN_LINES_P2;
  for (const [x1, y1, x2, y2] of lines) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_136_INK,
    });
  }
}
