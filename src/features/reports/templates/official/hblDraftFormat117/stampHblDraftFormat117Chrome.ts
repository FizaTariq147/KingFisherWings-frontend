import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_117 HOUSE BILL OF LADING section boxes after branding / logo /
 * Delivery Agent / legal / BL / cargo wipes nick them.
 * Geometry from pin rpm_ref_1202 constructPath only.
 * Pin HAS outer V 20 / V 575 — restore them.
 */
export function strokeHblDraftFormat117SectionGrid(page: PDFPage): void {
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

  // Outer frame (pin HAS outer Vs).
  h(822, 19.8, 575.3);
  h(20, 19.8, 575.3);
  v(20, 19.8, 822.3);
  v(575, 19.8, 822.3);

  // House Bill of Lading number chip.
  h(806, 459.8, 571.3);
  h(794, 459.8, 571.3);
  v(460, 793.8, 806.3);
  v(571, 793.8, 806.3);

  // Party floors + mid divider.
  h(751.5, 20, 299);
  h(678.5, 20, 299);
  h(599.5, 20, 299);
  v(299.5, 501, 822);

  // Routing band.
  h(571.5, 20, 575);
  h(559.5, 20, 575);
  h(528.5, 20, 575);
  h(515.5, 21, 574);
  h(501, 20, 575);
  v(161.5, 501, 571);
  v(433.5, 501, 571);
  v(299.5, 501, 571);

  // Cargo header top + particulars.
  h(492.5, 20, 575);
  h(481, 20, 575);
  v(214.5, 317, 481);
  v(435.5, 317, 481);
  v(510.5, 317, 481);

  // Container breakdown.
  h(317, 20, 575);
  h(304, 20, 575);
  h(291, 20, 575);

  // Delivery Agent / Freight / witness / issue.
  h(196, 20, 575);
  h(181.5, 20, 575);
  h(123.5, 20, 300);
  h(45.5, 20, 575);
  h(33.5, 20, 575);
  v(299.5, 20, 196);
  v(161.5, 20, 46);
}
