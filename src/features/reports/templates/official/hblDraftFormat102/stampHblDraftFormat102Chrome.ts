import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_102 MULTIMODAL TRANSPORT DOCUMENT section boxes after branding /
 * Delivery Agent / legal / signature / MTD-Ref / cargo wipes nick them.
 * Geometry from pin rpm_ref_1092 constructPath only.
 * Pin has NO outer V 20 / V 575 — do not invent them.
 */
export function strokeHblDraftFormat102SectionGrid(page: PDFPage): void {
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

  // Outer Hs only (pin has no outer Vs).
  h(804.5, 20, 575);
  h(20, 20, 575);

  // MTD Number / Shipment Reference chips.
  h(803, 425.8, 571.3);
  h(788, 425.8, 571.3);
  h(773, 425.8, 571.3);
  v(426, 772.8, 803.3);
  v(571, 772.8, 803.3);

  // Party floors + mid divider.
  h(730.5, 20, 300);
  h(654.5, 20, 300);
  h(576.5, 20, 575);
  v(299.5, 492, 804);

  // Routing + Delivery Agent.
  h(548.5, 20, 299);
  h(519.5, 20, 575);
  h(492, 20, 575);
  v(160.5, 493, 576);

  // Cargo header.
  h(467, 20, 575);
  v(120.5, 467, 492);
  v(220.5, 467, 492);
  v(435.5, 467, 492);
  v(510.5, 467, 492);

  // Freight / issue / signature.
  h(140, 20, 575);
  h(109.5, 20, 575);
  v(159.5, 109, 140);
  v(298.5, 20, 140);
  v(437.5, 110, 140);
}
