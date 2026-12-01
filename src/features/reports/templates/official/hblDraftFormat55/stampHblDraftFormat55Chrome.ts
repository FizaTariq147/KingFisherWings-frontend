import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_55 MULTIMODAL / BILL OF LADING section boxes after branding /
 * logo / For Delivery / signature / invented-footer wipes nick them.
 * Geometry from pin rpm_ref_824.
 */
export function strokeHblDraftFormat55SectionGrid(page: PDFPage): void {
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
  h(792, 19.8, 575.3);
  h(50, 19.8, 575.3);
  v(20, 49.8, 792.3);
  v(575, 49.8, 792.3);
  v(80.5, 50, 792);

  // MTD / Shipment Reference chips.
  h(775.5, 458, 575);
  h(757.5, 331, 575);
  v(457.5, 757, 792);
  v(330.5, 500, 792);

  // Party / logo cell.
  h(720.5, 80, 330);
  h(685.5, 331, 575);
  h(647.5, 80, 330);

  // Routing.
  h(575.5, 80, 330);
  h(550.5, 80, 330);
  h(525.5, 80, 575);
  h(500.5, 80, 575);
  v(204.5, 501, 575);
  v(453.5, 501, 526);

  // Charges / delivery / issue (pin rpm_ref_824 rows).
  h(269.5, 81, 331);
  h(244.5, 81, 331);
  h(219.5, 81, 331);
  h(194.5, 81, 331);
  h(169.5, 81, 331);
  h(144.5, 81, 575);
  h(119.5, 331, 575);
  h(94.5, 331, 575);
  v(214.5, 145, 270);
  v(331.5, 50, 270);
  v(456.5, 95, 145);
}
