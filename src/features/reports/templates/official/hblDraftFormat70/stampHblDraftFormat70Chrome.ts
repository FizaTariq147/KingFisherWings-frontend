import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_70 MULTIMODAL section boxes after branding / Delivery Agent /
 * signature / legal / invented-footer wipes nick them.
 * Geometry from pin rpm_ref_933 constructPath only — do not invent cargo Vs.
 */
export function strokeHblDraftFormat70SectionGrid(page: PDFPage): void {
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
  h(33, 19.8, 575.3);
  v(20, 32.8, 822.3);
  v(575, 32.8, 822.3);

  // Title / Shipper floor (left) + BL chips (right).
  h(804.5, 20, 300);
  h(800, 425.8, 571.3);
  h(785, 425.8, 571.3);
  h(770, 425.8, 571.3);
  v(426, 769.8, 800.3);
  v(571, 769.8, 800.3);

  // Party floors (left of divider only).
  h(730.5, 20, 300);
  h(658.5, 20, 300);
  h(576.5, 20, 300);

  // Main party|legal divider through title/routing.
  v(300.5, 493, 805);

  // Routing.
  h(548.5, 20, 299);
  h(519.5, 20, 575);
  h(492.5, 20, 575);
  v(160.5, 493, 576);
  v(434.5, 493, 519);

  // Freight / Delivery Agent / signature.
  h(135, 20, 575);
  h(108.5, 20, 575);
  v(298.5, 34, 135);
}
