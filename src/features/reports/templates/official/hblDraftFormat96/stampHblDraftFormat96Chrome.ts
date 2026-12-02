import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_96 COMBINED TRANSPORT PORT TO PORT section boxes after branding /
 * logo / For delivery / legal / signature / BL / cargo wipes nick them.
 * Geometry from pin rpm_ref_1077 constructPath only.
 */
export function strokeHblDraftFormat96SectionGrid(page: PDFPage): void {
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

  // Pin has NO outer V 20 / V 575 — only section Hs/Vs (inventing outer Vs
  // doubles the page border). Restore nicked section rules only.
  h(804.5, 20, 575);
  h(782.5, 300, 575);

  // Party floors + mid divider.
  h(730.5, 20, 299);
  h(654.5, 20, 299);
  v(299.5, 492, 804);

  // Routing + For delivery.
  h(576.5, 20, 575);
  h(548.5, 20, 299);
  h(519.5, 20, 299);
  h(492.5, 20, 575);
  v(160.5, 493, 576);

  // Cargo header + body Vs.
  h(467.5, 20, 575);
  v(121, 468, 492);
  v(214, 468, 492);
  v(435, 468, 492);
  v(515, 468, 492);
  v(121.5, 271, 467);
  v(214.5, 271, 467);
  v(435.5, 271, 467);
  v(515.5, 271, 467);

  // Freight / packages / dispute / issue.
  h(270.5, 20, 575);
  h(241.5, 20, 575);
  h(225.5, 20, 575);
  h(190.5, 20, 575);
  h(165.5, 286, 574);
  h(139.5, 287, 575);
  h(116.5, 20, 575);
  h(92.5, 20, 214);
  v(121.5, 191, 271);
  v(214.5, 93, 271);
  v(286.5, 117, 191);
  v(399.5, 117, 271);
}
