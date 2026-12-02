import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_92 BILL OF LADING section boxes after branding / logo /
 * FOR DELIVERY / legal / signature / Booking-BL / cargo wipes nick them.
 * Geometry from pin rpm_ref_1039 constructPath only.
 */
export function strokeHblDraftFormat92SectionGrid(page: PDFPage): void {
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

  // Title / Booking-BL / party floors.
  h(771.5, 35, 575);
  h(740.5, 308, 575);
  h(699.5, 35, 307);
  h(626.5, 35, 575);
  h(554.5, 35, 307);
  h(529.5, 35, 575);
  h(504.5, 35, 307);
  h(478.5, 35, 575);
  h(459.5, 35, 575);
  h(437.5, 35, 575);

  // Declared value / freight / legal band.
  h(222.5, 35, 575);
  h(195.5, 35, 575);
  h(192.5, 35, 575);
  h(178.5, 35, 275);
  h(120.5, 35, 275);
  h(104.5, 35, 275);
  h(86.5, 35, 275);
  h(43.5, 311, 511);

  // Party | right-column + Booking/BL + routing + cargo Vs.
  v(307.5, 480, 772);
  v(446.5, 741, 771);
  v(176.5, 480, 554);
  v(156.5, 223, 459);
  v(256.5, 223, 459);
  v(433.5, 223, 459);
  v(503.5, 223, 459);
  v(329.5, 196, 222);
  v(453.5, 196, 222);
  v(171.5, 105, 192);
  v(223.5, 105, 192);
  v(275.5, 105, 192);
}
