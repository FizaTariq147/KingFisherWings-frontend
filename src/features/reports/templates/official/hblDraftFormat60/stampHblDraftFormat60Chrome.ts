import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_60 Combined Transport HBL section boxes after branding / logo /
 * Delivery Agent / signature / invented-footer / legal wipes nick them.
 * Geometry from pin rpm_ref_881 (same Combined Transport grid as Format-46).
 */
export function strokeHblDraftFormat60SectionGrid(page: PDFPage): void {
  const color = INK;
  const h = (y: number, x1: number, x2: number, th = SECTION_TH) =>
    page.drawLine({
      start: { x: x1, y },
      end: { x: x2, y },
      thickness: th,
      color,
    });
  const v = (x: number, y1: number, y2: number, th = SECTION_TH) =>
    page.drawLine({
      start: { x, y: Math.min(y1, y2) },
      end: { x, y: Math.max(y1, y2) },
      thickness: th,
      color,
    });

  // Outer + title band.
  h(811, 59.8, 565.3);
  h(794, 59.8, 565.3);
  v(60, 49.8, 794.3);
  v(565, 49.8, 794.3);
  h(50, 59.8, 565.3);

  // BL chip / Reference band + party | letterhead divider.
  h(769.5, 314, 565);
  v(313.5, 482, 794);
  v(440.5, 770, 794);

  // Consignee / Notify / FILE / Delivery Agent bands.
  h(721.5, 60, 313);
  h(673.5, 314, 565);
  h(648.5, 60, 313);
  h(600.5, 314, 565);
  h(576.5, 60, 313);
  h(545.5, 60, 313);
  h(514.5, 60, 565);

  // Cargo header / body / legal / issue row.
  h(481.5, 60, 565);
  h(206.5, 60, 565);
  h(127.5, 60, 565);
  h(102.5, 60, 565);
  v(184.5, 482, 576);
  v(199.5, 103, 127);
  v(330.5, 50, 127);
}
