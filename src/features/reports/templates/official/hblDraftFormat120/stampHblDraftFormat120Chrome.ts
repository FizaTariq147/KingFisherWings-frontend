import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_120 BILL OF LADING section boxes after branding / logo /
 * Destination Agent / legal / BL / cargo wipes nick them.
 * Geometry from pin rpm_ref_1211 constructPath only.
 * Pin has NO full outer Vs (only short band Vs at 20/575) — do not invent them.
 */
export function strokeHblDraftFormat120SectionGrid(page: PDFPage): void {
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

  // Top / booking / party floors (pin H only — no invented full outer Vs).
  h(853.5, 20, 575);
  h(823.5, 300, 575);
  h(784.5, 21, 575);
  h(736.5, 300, 575);
  h(714.5, 20, 575);
  h(646.5, 21, 300);

  // Mid party|agent divider + booking chip V.
  v(299.5, 562, 853);
  v(300.5, 31, 237);

  // Routing.
  h(617.5, 20, 575);
  h(589.5, 20, 575);
  h(561.5, 20, 575);
  v(159.5, 561, 646);
  v(437.5, 562, 589);

  // Cargo header top H (pin HAS it) + cargo cols.
  h(548.5, 20, 575);
  h(534.5, 20, 575);
  v(115.5, 284, 534);
  v(214.5, 284, 534);
  v(421.5, 284, 534);
  v(501.5, 284, 534);
  v(20.5, 284, 534);
  v(575.5, 284, 534);

  // Export-admin / freight / accepting legal / issue.
  h(284, 19.8, 575.3);
  h(261, 19.8, 575.3);
  h(237, 20, 575);
  h(215.5, 20, 299);
  h(203, 20, 299);
  h(126.5, 352, 566);
  h(105.5, 322, 566);
  h(44.5, 20, 575);
  h(29, 20, 575);
  v(159.5, 30, 215);
  v(229.5, 29, 214);
}
