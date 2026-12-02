import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_84 DRAFT HBL section boxes after branding / logo / Destination
 * Agent / legal / BL-chip wipes nick them.
 * Geometry from pin rpm_ref_1019 constructPath.
 */
export function strokeHblDraftFormat84SectionGrid(page: PDFPage): void {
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
  h(804.5, 20, 575);
  h(20, 19.8, 575.3);
  v(20, 19.8, 805);
  v(575, 19.8, 805);

  // Title / B/L chip.
  h(771.5, 300, 575);
  v(300.5, 493, 804);
  v(438.5, 772, 805);

  // Party bands.
  h(730.5, 20, 300);
  h(654.5, 20, 575);

  // Routing.
  h(576.5, 20, 575);
  h(548.5, 20, 575);
  h(520.5, 20, 575);
  h(492.5, 20, 575);
  v(159.5, 493, 576);

  // Cargo header / freight / legal / issue.
  h(472.5, 20, 575);
  h(200, 20, 575);
  h(188, 20, 575);
  h(144.5, 20, 575);
  h(85.5, 20, 575);
  v(132.5, 145, 188);
  v(250.5, 145, 188);
  v(399.5, 145, 188);
  v(250.5, 20, 85);
}
