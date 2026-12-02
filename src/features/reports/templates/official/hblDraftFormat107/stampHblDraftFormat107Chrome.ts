import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_107 BILL OF LADING section boxes after branding / logo /
 * legal / BL / cargo wipes nick them.
 * Geometry from pin rpm_ref_1137 constructPath only.
 * Pin has NO outer V 20 / V 575 — do not invent them.
 */
export function strokeHblDraftFormat107SectionGrid(page: PDFPage): void {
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

  // BL Number chip + Shipper top.
  h(821, 451.8, 574.3);
  h(820.5, 20, 300);
  h(796, 451.8, 574.3);
  v(452, 795.8, 821.3);
  v(574, 795.8, 821.3);

  // Party floors + mid party|legal divider.
  h(736.5, 20, 300);
  h(652.5, 20, 299);
  h(569.5, 20, 575);
  v(300.5, 570, 820);

  // Routing.
  h(541.5, 20, 575);
  h(513.5, 20, 575);
  h(501.5, 20, 575);
  v(179.5, 513, 542);
  v(300.5, 514, 570);
  v(455.5, 514, 570);

  // Freight / issue / law.
  h(184.5, 20, 575);
  h(129.5, 20, 383);
  h(90.5, 20, 383);
  h(74.5, 384, 575);
  h(62.5, 20, 383);
  h(42.5, 384, 575);
  v(200.5, 62, 91);
  v(383.5, 42, 184);
}
