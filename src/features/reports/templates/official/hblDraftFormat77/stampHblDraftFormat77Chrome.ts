import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_77 MULTIMODAL TRANSPORT DOCUMENT section boxes after branding /
 * logo / Delivery Agent / legal / signature / invented-footer wipes nick them.
 * Geometry from pin rpm_ref_1225 constructPath only — do not invent cargo body Vs
 * (pin has none between H 467.5 and H 140).
 */
export function strokeHblDraftFormat77SectionGrid(page: PDFPage): void {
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
  h(805, 19.8, 575.3);
  h(20, 19.8, 575.3);
  v(20, 19.8, 805.3);
  v(575, 19.8, 805.3);

  // Title band + left shipper floor.
  h(804.5, 20, 575);
  h(730.5, 20, 327);

  // Consignee / Notify / routing floors (full width where pin strokes them).
  h(653.5, 20, 575);
  h(576.5, 20, 575);
  h(536.5, 20, 575);
  h(492.5, 20, 575);
  h(467.5, 20, 575);

  // Party | logo/legal divider.
  v(327.5, 492, 804);

  // Routing columns.
  v(143.5, 493, 576);
  v(230.5, 493, 537);
  v(420.5, 492, 537);

  // Freight / Delivery Agent / signature.
  h(140, 21, 576);
  h(100.5, 21, 576);
  v(133.5, 101, 140);
  v(341.5, 101, 140);
  v(426.5, 21, 140);
}
