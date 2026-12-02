import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_95 MULTIMODAL TRANSPORT DOCUMENT section boxes after branding /
 * logo / Delivery Agent / legal / signature / BL wipes nick them.
 * Geometry from pin rpm_ref_1076 constructPath only.
 */
export function strokeHblDraftFormat95SectionGrid(page: PDFPage): void {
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
  h(34, 20, 575);
  v(20, 34, 804.5);
  v(575, 34, 804.5);

  // Bill of Lading / Shipment Reference chips.
  h(800, 425.8, 571.3);
  h(785, 425.8, 571.3);
  h(770, 425.8, 571.3);
  v(426, 770, 800);
  v(571, 770, 800);

  // Party floors + mid divider.
  h(730.5, 20, 299);
  h(654.5, 20, 299);
  v(299.5, 492, 804);

  // Routing + Delivery Agent.
  h(576.5, 20, 575);
  h(548.5, 20, 299);
  h(519.5, 20, 575);
  h(492.5, 20, 575);
  v(160.5, 493, 576);

  // Cargo header.
  h(467.5, 20, 575);
  v(121, 468, 492);
  v(214, 468, 492);
  v(435, 468, 492);
  v(510, 468, 492);

  // Freight / issue / signature.
  h(154, 20, 575);
  h(122.5, 19, 574);
  v(159.5, 123, 154);
  v(298.5, 35, 154);
  v(437.5, 124, 154);
}
