import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_54 BILL OF LADING / MULTIMODAL section boxes after branding /
 * logo / For Delivery / signature / invented-footer / legal wipes nick them.
 * Geometry from pin rpm_ref_821.
 */
export function strokeHblDraftFormat54SectionGrid(page: PDFPage): void {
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
  h(792, 19.8, 575.3);
  h(20, 19.8, 575.3);
  v(20, 19.8, 792.3);
  v(575, 19.8, 792.3);

  // Country / BL / F-Agent chips.
  h(756.5, 299, 575);
  h(719.5, 299, 575);
  v(299.5, 500, 792);
  v(427.5, 720, 792);

  // Party / logo / For Delivery.
  h(719.5, 20, 300);
  h(646.5, 20, 575);

  // Routing.
  h(574.5, 20, 300);
  h(536.5, 20, 575);
  h(499.5, 20, 575);
  v(168.5, 500, 574);
  v(445.5, 499, 536);

  // Charges / jurisdiction / issue.
  h(220, 20, 575);
  v(299.5, 20, 220);
}
