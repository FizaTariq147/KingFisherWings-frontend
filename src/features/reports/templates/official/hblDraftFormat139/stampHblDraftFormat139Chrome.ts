import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1324 strokes are pure black (0,0,0) at 0.5pt. */
export const FORMAT_139_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1324 logo image (@300×715.86 50×24.14): small Fresa sail under the BL / Ref chips,
 * LEFT of the letterhead glyphs (company @398.8,742.4 …), so the org logo takes the pin box.
 */
export const FORMAT_139_LOGO_BOX = {
  x: 300,
  y: 716,
  width: 50,
  height: 24,
};

/**
 * Org letterhead baselines (company, hub, TEL, EMAIL) right of the logo at x 360. The MTO / FMC
 * rows (@662 / @649) and the legal (first baseline 637.6) sit below: wipe bottom >= 690.
 */
export const FORMAT_139_LETTERHEAD_BASELINES = [742, 730, 718, 706] as const;
export const FORMAT_139_LETTERHEAD_FLOOR = 690;

type Line = readonly [number, number, number, number];

/**
 * The pin's 30 page-1 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format139-1324/_pin-geom-p1.json.
 */
export const FORMAT_139_PIN_LINES: ReadonlyArray<Line> = [
  [19.8, 822, 575.3, 822],
  [20, 822.3, 20, 20.8],
  [19.8, 21, 575.3, 21],
  [575, 822.3, 575, 20.8],
  [20, 522.5, 299, 522.5],
  [20, 716.5, 300, 716.5],
  [20, 549.5, 300, 549.5],
  [20, 491.5, 575, 491.5],
  [299.5, 822, 299.5, 457],
  [419.8, 799, 571.3, 799],
  [420, 799.3, 420, 783.8],
  [419.8, 784, 571.3, 784],
  [571, 799.3, 571, 783.8],
  [20, 632.5, 299, 632.5],
  [159.5, 549, 159.5, 492],
  [21, 799.5, 299, 799.5],
  [419.8, 783, 571.3, 783],
  [420, 783.3, 420, 759.8],
  [419.8, 760, 571.3, 760],
  [571, 783.3, 571, 759.8],
  [19, 456.5, 575, 456.5],
  [299, 576.5, 575, 576.5],
  [441.5, 493, 441.5, 457],
  [20, 434.5, 575, 434.5],
  [20, 126.5, 575, 126.5],
  [301.5, 127, 301.5, 20],
  [20, 86.5, 575, 86.5],
  [20, 106.5, 575, 106.5],
  [430.5, 127, 430.5, 86],
  [120.5, 127, 120.5, 86],
];

/**
 * Restore the FORMAT_139 section grid after logo / letterhead / signature / chip wipes nick
 * it. Geometry from the pin only.
 */
export function strokeHblDraftFormat139SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_139_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_139_INK,
    });
  }
}