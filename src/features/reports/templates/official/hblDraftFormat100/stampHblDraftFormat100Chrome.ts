import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_100 BILL OF LADING section boxes after branding / logo /
 * Destination Agent / legal / BL / cargo wipes nick them.
 * Geometry from pin rpm_ref_1085 constructPath only.
 * Pin has NO outer V 35 / V 575 — do not invent them.
 */
export function strokeHblDraftFormat100SectionGrid(page: PDFPage): void {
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

  // Top / booking / party floors (pin H only — no invented outer Vs).
  h(760.5, 35, 575);
  h(733.5, 308, 575);
  h(706.5, 307, 574);
  h(677.5, 35, 575);
  h(628.5, 307, 574);
  h(599.5, 35, 575);
  h(586.5, 35, 307);
  h(523.5, 35, 307);

  // Mid party|agent divider + booking chip V.
  v(307.5, 444, 761);
  v(446.5, 678, 760);

  // Routing.
  h(496.5, 35, 575);
  h(469.5, 35, 575);
  h(442.5, 35, 575);
  v(176.5, 444, 524);
  v(440.5, 444, 469);

  // Cargo header.
  h(425.5, 35, 575);
  v(156.5, 404, 425);
  v(433.5, 404, 425);
  v(503.5, 404, 425);
  v(307.5, 426, 443);

  // Freight / legal / issue.
  h(202.5, 35, 575);
  h(175.5, 35, 575);
  h(160.5, 237, 574);
  h(81.5, 35, 575);
  h(45.5, 35, 575);
  h(20.5, 35, 575);
  v(237.5, 21, 175);
  v(352.5, 176, 202);
}
