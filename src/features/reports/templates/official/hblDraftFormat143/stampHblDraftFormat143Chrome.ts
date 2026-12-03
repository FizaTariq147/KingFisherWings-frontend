import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1341 strokes are pure black at 0.5pt. */
export const FORMAT_143_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1341 logo IMAGE (@324×692 223.71×108) mid-right under the BL NO row. The Fresa
 * letterhead glyphs (FRESA DEMO @359.9,679.2 size 11; MUMBAI @405.5,664.4; INDIA @424.5,652.3;
 * Phone @352.4,640.3; Email @371.9,628.2) sit BELOW the logo; the "For delivery of goods Please
 * apply to" cell (@575.5, H 584.5) under them holds the Fresa Dubai delivery agent.
 * The raw measured slots have logo = null — this box is the only logo source.
 */
export const FORMAT_143_LOGO_BOX = {
  x: 324,
  y: 692,
  width: 224,
  height: 108,
};

/**
 * Org letterhead baselines under the logo (company, hub, TEL, EMAIL) at x 340. The delivery
 * label (@575.5) and its rule (H 584.5) sit below: wipe bottom >= 585, left >= 301.
 */
export const FORMAT_143_LETTERHEAD_BASELINES = [679, 664, 652, 640] as const;
export const FORMAT_143_LETTERHEAD_FLOOR = 585;
export const FORMAT_143_LETTERHEAD_LEFT = 340;

type Line = readonly [number, number, number, number];

/**
 * The pin's 32 page-1 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format143-1341/_pin-geom-p1.json.
 */
export const FORMAT_143_PIN_LINES: ReadonlyArray<Line> = [
  [19.8, 822, 575.3, 822],
  [20, 822.3, 20, 20.8],
  [19.8, 21, 575.3, 21],
  [575, 822.3, 575, 20.8],
  [20, 522.5, 299, 522.5],
  [20, 716.5, 300, 716.5],
  [20, 549.5, 300, 549.5],
  [20, 491.5, 575, 491.5],
  [299.5, 801, 299.5, 462],
  [20, 632.5, 299, 632.5],
  [21, 800.5, 574, 800.5],
  [20, 461.5, 574, 461.5],
  [299, 584.5, 575, 584.5],
  [150.5, 549, 150.5, 523],
  [150.5, 523, 150.5, 492],
  [150.5, 493, 150.5, 462],
  [20, 441.5, 573, 441.5],
  [20, 418.5, 575, 418.5],
  [23, 396.9, 105.4, 396.9],
  [23, 387.6, 109.3, 387.6],
  [23, 378.2, 35.4, 378.2],
  [23, 340.7, 101.5, 340.7],
  [20, 214.5, 575, 214.5],
  [20, 192.5, 575, 192.5],
  [20, 169.5, 575, 169.5],
  [199.5, 192, 199.5, 169],
  [322.5, 192, 322.5, 169],
  [450.5, 192, 450.5, 169],
  [20, 99.5, 575, 99.5],
  [298.5, 170, 298.5, 100],
  [299, 136.5, 575, 136.5],
  [298.5, 100, 298.5, 20],
];

/**
 * Restore the FORMAT_143 section grid after logo / letterhead / BL / delivery-agent wipes nick
 * it. Geometry from the pin only.
 */
export function strokeHblDraftFormat143SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_143_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_143_INK,
    });
  }
}
