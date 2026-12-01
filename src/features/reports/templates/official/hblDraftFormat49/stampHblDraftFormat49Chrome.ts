import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_49 HOUSE BILL OF LADING section boxes after branding / logo /
 * issuer / Delivery Agent / signature / invented-footer wipes nick them.
 */
export function strokeHblDraftFormat49SectionGrid(page: PDFPage): void {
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
  h(20, 19.8, 575.3);
  v(20, 19.8, 805);
  v(575, 19.8, 805);

  // BL / Customs / Shipper Ref chips.
  h(771.5, 300, 575);
  h(738.5, 432, 575);
  h(705.5, 432, 575);
  v(299.5, 492, 804);
  v(431.5, 705, 805);

  // Party bands.
  h(730.5, 20, 300);
  h(654.5, 20, 300);
  h(576.5, 20, 300);

  // Routing.
  h(548.5, 20, 300);
  h(520.5, 20, 300);
  h(492.5, 20, 575);

  // Cargo / legal / freight.
  h(477.5, 20, 575);
  h(253, 20, 575);
  h(171.5, 20, 575);
  h(124.5, 20, 575);
  h(103.5, 20, 400);
  v(114.5, 125, 172);
  v(186.5, 125, 172);
  v(283.5, 125, 172);
  v(399.5, 20, 172);
}
