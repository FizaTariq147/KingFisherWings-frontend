import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_69 MULTIMODAL / PORT TO PORT section boxes after branding /
 * logo / Delivery Agent / signature / invented-footer wipes nick them.
 * Geometry from pin rpm_ref_931 (595×842) constructPath strokes.
 */
export function strokeHblDraftFormat69SectionGrid(page: PDFPage): void {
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

  // Outer page box (pin often uses filled rects — restroke so wipes cannot open edges).
  h(790.5, 20, 575);
  h(20, 20, 575);
  v(20, 20, 790.5);
  v(575, 20, 790.5);

  // Party | logo divider (pin V 298.5 through party+routing only).
  v(298.5, 507, 790);

  // Left party floors (Consignor / Consignee / Notify) — left of divider only.
  h(716.5, 20, 299);
  h(640.5, 20, 299);

  // Routing band.
  h(562.5, 20, 575);
  h(534.5, 20, 575);
  h(507, 20, 575);
  v(161.5, 507, 562);

  // Cargo header.
  h(483, 20, 575);
  v(155, 483, 507);
  v(245, 483, 507);
  v(435, 483, 507);
  v(510, 483, 507);

  // Bottom packages / freight / Delivery Agent / signature.
  h(235.5, 20, 575);
  h(220.5, 300, 575);
  h(191.5, 20, 575);
  h(113.5, 20, 575);
  h(82.5, 300, 575);
  h(67.5, 20, 299);
  h(44.5, 21, 300);
  v(162.5, 192, 235);
  v(300.5, 30, 235);
  v(437.5, 192, 221);
  v(162.5, 42, 113);
  v(441.5, 83, 113);
}
