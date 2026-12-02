import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_90 BILL OF LADING section boxes after branding / logo /
 * Delivery Agent / legal / signature / MTD wipes nick them.
 * Geometry from pin rpm_ref_1035 constructPath only — do not invent cargo body Vs
 * (pin has none between H 492.5 and H 140).
 */
export function strokeHblDraftFormat90SectionGrid(page: PDFPage): void {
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

  // Title + MTD / Shipment Reference chips.
  h(804.5, 20, 575);
  h(800, 425.8, 571.3);
  h(785, 425.8, 571.3);
  h(770, 425.8, 571.3);
  v(426, 769.8, 800.3);
  v(571, 769.8, 800.3);

  // Party floors (left) + logo floor (right) + party|logo divider.
  h(730.5, 20, 300);
  h(654.5, 20, 300);
  h(619.5, 300, 575);
  v(299.5, 492, 804);

  // Routing / legal / Mode.
  h(576.5, 20, 575);
  h(548.5, 20, 575);
  h(519.5, 20, 575);
  h(492.5, 20, 575);
  v(160.5, 493, 576);
  v(443.5, 492, 519);

  // Freight / Delivery Agent / signature.
  h(140, 20, 575);
  h(108.5, 19, 574);
  v(159.5, 109, 140);
  v(437.5, 110, 140);
  v(298.5, 21, 140);
}
