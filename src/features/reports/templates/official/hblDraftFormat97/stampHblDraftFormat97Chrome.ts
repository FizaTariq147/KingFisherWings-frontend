import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_97 BILL OF LADING section boxes after branding / logo /
 * Agents / legal / Excess Value / BL / cargo wipes nick them.
 * Geometry from pin rpm_ref_1079 constructPath only.
 * Pin HAS outer V 20 / V 575 — restroke them (unlike Format-96).
 */
export function strokeHblDraftFormat97SectionGrid(page: PDFPage): void {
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

  // Outer page box (pin has these — do not invent extras beyond pin).
  v(20, 20, 805);
  v(575, 20, 805);
  h(804.5, 20, 575);
  h(20, 20, 575);

  // Bill/Lading Number + Shipper's Reference chips.
  h(774.5, 451, 576);
  h(744.5, 450, 575);
  v(450.5, 744, 804);

  // Party floors + mid divider.
  h(730.5, 20, 299);
  h(654.5, 20, 299);
  h(629.5, 300, 575);
  v(299.5, 492, 804);

  // Routing.
  h(548.5, 20, 575);
  h(519.5, 20, 575);
  h(492.5, 20, 575);
  v(160.5, 493, 549);
  v(437.5, 493, 520);

  // Cargo header + body Vs.
  h(467.5, 20, 575);
  v(160, 468, 492);
  v(437, 468, 492);
  v(510, 468, 492);
  v(160.5, 203, 467);
  v(437.5, 203, 467);
  v(510.5, 203, 467);

  // Freight / Excess / legal / issue.
  h(202.5, 20, 299);
  h(202.5, 304, 575);
  h(187.5, 20, 299);
  h(94.5, 304, 575);
  h(92, 304, 575);
  h(82.5, 20, 299);
  h(78.5, 20, 299);
  h(67, 304, 575);
  h(63.5, 304, 575);
  v(299.5, 20, 203);
  v(304.5, 95, 203);
  v(304, 67, 92);
  v(304.5, 20, 64);
}
