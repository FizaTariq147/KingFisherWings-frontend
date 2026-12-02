import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_75 Bill of lading section boxes after branding / Destination /
 * legal / BL-chip wipes nick them.
 * Geometry from pin rpm_ref_962 constructPath (ignore cargo micro-Hs).
 */
export function strokeHblDraftFormat75SectionGrid(page: PDFPage): void {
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

  // Outer / title.
  h(801.5, 20, 575);
  h(20.5, 20, 575);

  // Shipper / chips / Consignee / Notify|Destination.
  h(770.5, 300, 575);
  h(727.5, 20, 299);
  h(645.5, 20, 575);
  h(574.5, 20, 299);
  v(299.5, 490, 801);
  v(437.5, 771, 801);

  // Routing.
  h(545.5, 20, 299);
  h(516.5, 20, 575);
  h(489.5, 20, 575);

  // Freight / legal / Place of issue.
  h(189, 20, 575);
  h(158.5, 20, 575);
  h(103.5, 20, 575);
  v(158.5, 159, 189);
  v(297.5, 159, 189);
  v(435.5, 159, 189);
  v(300.5, 21, 103);
}
