import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_63 Bill of Lading section boxes after branding / logo /
 * Delivery Agent / legal / invented-footer wipes nick them.
 * Geometry from pin rpm_ref_895 page 1.
 */
export function strokeHblDraftFormat63SectionGrid(page: PDFPage): void {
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

  // Outer.
  h(793, 59.8, 575.3);
  h(35, 59.8, 575.3);
  v(60, 34.8, 793.3);
  v(575, 34.8, 793.3);

  // Party / letterhead / cargo.
  h(771.5, 321, 575);
  h(720.5, 60, 320);
  h(647.5, 60, 320);
  h(614.5, 321, 575);
  h(575.5, 60, 320);
  h(541.5, 60, 320);
  h(507.5, 60, 575);
  v(320.5, 475, 793);

  // Cargo header / body / charges / legal.
  h(474.5, 60, 575);
  h(451.5, 60, 575);
  h(157.5, 60, 575);
  h(143.5, 60, 310);
  h(96.5, 311, 575);
  h(81.5, 60, 575);
  v(190.5, 35, 156);
  v(250.5, 35, 156);
  v(310.5, 35, 156);
}
