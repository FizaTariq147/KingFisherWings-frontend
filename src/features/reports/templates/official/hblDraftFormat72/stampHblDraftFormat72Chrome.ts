import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_72 BILL OF LADING section boxes after branding / Delivery /
 * legal / booking-chip wipes nick them.
 * Geometry from pin rpm_ref_943 constructPath (ignore barcode micro-Vs).
 */
export function strokeHblDraftFormat72SectionGrid(page: PDFPage): void {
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

  // Title / shipper / booking chips.
  h(791.5, 20, 575);
  h(752.5, 298, 575);
  h(717.5, 20, 575);
  v(298.5, 481, 791);
  v(441.5, 753, 792);

  // Consignee / Notify / For Delivery.
  h(642.5, 20, 575);
  h(564.5, 20, 575);

  // Routing.
  h(535.5, 20, 298);
  h(525.5, 298, 574);
  h(507.5, 21, 299);
  h(481, 19.8, 575.3);
  v(161.5, 481, 565);
  v(432.5, 481, 525);

  // Cargo header / body.
  h(468, 19.8, 575.3);
  h(443.5, 20, 575);
  h(269, 20, 575);
  v(140.5, 269, 468);
  v(222.5, 269, 468);
  v(423.5, 269, 468);
  v(499.5, 269, 468);

  // Liability / Declared Value / Freight / RECEIVED.
  h(254.5, 20, 575);
  h(238, 420, 574);
  h(209, 420, 574);
  h(159.5, 20, 575);
  h(144.5, 161, 302);
  h(131.5, 20, 302);
  v(161.5, 20, 145);
  v(233.5, 20, 145);
  v(302.5, 20, 145);
  v(418.5, 160, 254);

  // Signature BY / DATE.
  h(49, 330, 572);
  h(24, 340, 573);
}
