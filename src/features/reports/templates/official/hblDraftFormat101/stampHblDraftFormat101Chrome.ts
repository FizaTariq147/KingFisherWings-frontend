import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_101 MULTIMODAL TRANSPORT DOCUMENT section boxes after branding /
 * logo / legal / signature / BL / cargo wipes nick them.
 * Geometry from pin rpm_ref_1086 constructPath only.
 * Pin HAS outer V 20 / V 575 — include them.
 */
export function strokeHblDraftFormat101SectionGrid(page: PDFPage): void {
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
  h(822, 19.8, 575.3);
  h(20, 19.8, 575.3);
  v(20, 19.8, 822.3);
  v(575, 19.8, 822.3);

  // MTD Number / Shipment Reference chips.
  h(817, 425.8, 571.3);
  h(802, 425.8, 571.3);
  h(787, 425.8, 571.3);
  v(426, 786.8, 817.3);
  v(571, 786.8, 817.3);

  // Title floor + party floors + mid divider.
  h(804.5, 20, 299);
  h(730.5, 20, 299);
  h(654.5, 20, 299);
  h(576.5, 20, 299);
  v(299.5, 493, 822);

  // Routing.
  h(548.5, 20, 575);
  h(519.5, 20, 299);
  h(492.5, 20, 575);
  v(160.5, 493, 576);

  // Cargo header.
  h(467.5, 20, 575);
  v(121, 468, 492);
  v(214, 468, 492);
  v(435, 468, 492);
  v(510, 468, 492);

  // Freight / issue / signature.
  h(140, 20, 575);
  h(108.5, 19, 574);
  v(159.5, 109, 140);
  v(298.5, 21, 140);
  v(437.5, 110, 140);
}
