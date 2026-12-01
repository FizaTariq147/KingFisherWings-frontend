import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_47 MULTI-MODAL HBL section boxes after branding / logo /
 * Delivery Agent / signature / invented-footer wipes nick them.
 */
export function strokeHblDraftFormat47SectionGrid(page: PDFPage): void {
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
  h(822, 19.8, 575.3);
  h(20, 19.8, 575.3);
  v(20, 19.8, 822.3);
  v(575, 19.8, 822.3);

  // Title floor + MTD / Shipment Ref chips.
  h(804.5, 20, 575);
  h(800, 425.8, 571.3);
  h(785, 425.8, 571.3);
  h(770, 425.8, 571.3);
  v(426, 769.8, 800.3);
  v(571, 769.8, 800.3);

  // Party bands + divider.
  h(730.5, 20, 300);
  h(654.5, 20, 300);
  h(645.5, 300, 575);
  h(602.5, 300, 575);
  v(299.5, 492, 804);

  // Delivery Agent / routing.
  h(576.5, 20, 575);
  h(548.5, 20, 299);
  h(519.5, 20, 575);
  h(492.5, 20, 575);
  v(160.5, 493, 576);
  v(443.5, 492, 519);

  // Freight / issue / signature band.
  h(140, 20, 575);
  h(108.5, 19, 574);
  v(159.5, 109, 140);
  v(298.5, 21, 140);
  v(437.5, 110, 140);
}
