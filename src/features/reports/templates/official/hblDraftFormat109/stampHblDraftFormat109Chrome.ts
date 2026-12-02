import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_109 BILL OF LADING section boxes after branding / logo /
 * Forwarding Agent / legal / BL / cargo wipes nick them.
 * Geometry from pin rpm_ref_1156 constructPath only.
 * Pin has NO outer V 20 / V 575 — do not invent them.
 */
export function strokeHblDraftFormat109SectionGrid(page: PDFPage): void {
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

  // Top / doc / party floors.
  h(771.5, 20, 575);
  h(737.5, 300, 575);
  h(703.5, 20, 298);
  h(703.5, 297, 575);
  h(656.5, 299, 575);
  h(629.5, 20, 299);
  h(629.5, 299, 575);
  h(572.5, 20, 299);

  // Routing.
  h(546.5, 21, 575);
  h(519.5, 20, 297);
  h(519.5, 297, 575);
  // Cargo header top (MARKS / PACKAGES / DESCRIPTION / WEIGHT / MEASUREMENT).
  h(492.5, 20, 575);
  // Cargo header / value divider.
  h(472.5, 20, 575);

  // Mid party|agent divider + BL chip V.
  v(299.5, 493, 769);
  v(435.5, 738, 769);
  v(158.5, 493, 572);
  v(434.5, 493, 519);

  // Cargo columns.
  v(158.5, 262, 493);
  v(231.5, 261, 493);
  v(444.5, 261, 492);
  v(514.5, 261, 492);

  // Legal / freight / signature.
  h(261, 20, 575);
  h(228, 20, 575);
  h(208, 20, 575);
  h(195.5, 160, 292);
  h(185.5, 20, 292);
  h(120.5, 347, 572);
  h(96, 299, 573);
  h(71, 299, 573);
  h(46, 494.8, 574);
  h(36.5, 20, 292);
  v(159.5, 22, 196);
  v(226.5, 22, 196);
  v(292.5, 22, 196);
  v(295.5, 22, 208);
  v(495, 20, 46.3);
}
