import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_67 MULTIMODAL TRANSPORT DOCUMENT section boxes after branding /
 * logo / Delivery Agent / legal / signature / invented-footer wipes nick them.
 * Geometry from pin rpm_ref_915 (595×842).
 */
export function strokeHblDraftFormat67SectionGrid(page: PDFPage): void {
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

  // Outer page box.
  h(805, 20, 575);
  h(20, 20, 575);
  v(20, 20, 805);
  v(575, 20, 805);

  // MTD / Shipment Reference chip band (right of title).
  h(800, 426, 571);
  h(785, 426, 571);
  h(770, 426, 571);
  v(426, 770, 800);
  v(571, 770, 800);

  // Party | logo/legal/agent divider.
  v(299.5, 492, 804);

  // Left party floors (Consignor / Consignee / Notify) — right-only segments omitted.
  h(730.5, 20, 300);
  h(653.5, 20, 298);

  // Routing + Delivery Agent band.
  h(576.5, 20, 575);
  h(548.5, 20, 299);
  h(518.5, 20, 299);
  h(492.5, 20, 575);
  v(160.5, 493, 576);

  // Cargo header + column Vs.
  h(467.5, 20, 575);
  v(121, 468, 492);
  v(214, 468, 492);
  v(435, 468, 492);
  v(510, 468, 492);

  // Freight / issue / signature.
  h(140, 21, 576);
  h(108.5, 20, 575);
  v(160.5, 109, 140);
  v(299.5, 21, 140);
  v(438.5, 110, 140);
}
