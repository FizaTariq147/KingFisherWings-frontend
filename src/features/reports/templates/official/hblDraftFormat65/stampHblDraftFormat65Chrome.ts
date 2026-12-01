import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_65 MULTI-MODAL HBL section boxes after branding / logo /
 * Delivery Agent / signature / invented-footer / legal wipes nick them.
 * Geometry from pin rpm_ref_913.
 */
export function strokeHblDraftFormat65SectionGrid(page: PDFPage): void {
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

  // Outer page box.
  h(811, 12, 585);
  h(10, 12, 585);
  v(12, 10, 811);
  v(585, 10, 811);

  // Title floor + MTO / HBL chip band.
  h(765.5, 12, 585);
  h(748.5, 300, 585);
  h(742.5, 12, 300);

  // Party bands + divider + logo floor.
  h(670.5, 12, 300);
  h(660, 300, 585);
  v(299.5, 502, 811);

  // Mid-right legal cells + Delivery Agent floor.
  h(626, 300, 585);
  h(599, 300, 585);
  h(588.5, 12, 585);

  // Routing grid.
  h(558.5, 12, 300);
  h(531, 12, 585);
  h(502.5, 12, 585);
  v(158.5, 502, 588);
  v(446.5, 502, 531);

  // Freight / issue / signature band.
  h(126.5, 12, 585);
  h(97, 12, 585);
  v(158.5, 97, 126);
  v(292.5, 97, 126);
  v(432.5, 97, 126);
}
