import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_703 section grid (measured extract + omitted outers/dividers). */
const PAGE_LEFT = 15.2;
const PAGE_RIGHT = 583.3;
const COL_DIVIDER_X = 299.3;
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_36 Jasper HBL section boxes after branding / logo / contact /
 * signature / footer wipes nick them (Format-27 / 26 pattern).
 *
 * Measured face omits party Vs through Consignor and short cargo Vs get
 * wipe-nicked (esp. Gross|Measurement @506.2).
 */
export function strokeHblDraftFormat36SectionGrid(page: PDFPage): void {
  const color = INK;
  const th = SECTION_TH;
  const h = (y: number, x1: number, x2: number) =>
    page.drawLine({
      start: { x: x1, y },
      end: { x: x2, y },
      thickness: th,
      color,
    });
  const v = (x: number, y1: number, y2: number) =>
    page.drawLine({
      start: { x, y: Math.min(y1, y2) },
      end: { x, y: Math.max(y1, y2) },
      thickness: th,
      color,
    });

  // Outer page box (extract left V stopped at Consignee; top H incomplete).
  v(PAGE_LEFT, 27.3, 781.3);
  v(PAGE_RIGHT, 27.3, 781.3);
  h(781.3, PAGE_LEFT, PAGE_RIGHT);
  h(27.3, PAGE_LEFT, PAGE_RIGHT);

  // B/L + Shipment Ref chips (top-right).
  h(781.3, 299.6, 583.6);
  h(758.1, 300.7, 581.9);
  h(735.4, 300.7, 581.9);

  // Party bands (left of divider).
  h(684.1, PAGE_LEFT, COL_DIVIDER_X);
  h(593.1, PAGE_LEFT, COL_DIVIDER_X);
  h(504.7, PAGE_LEFT, COL_DIVIDER_X);

  // Letterhead / legal floor (right of divider).
  h(604.5, COL_DIVIDER_X, PAGE_RIGHT);

  // Party | letterhead divider through Consignor → routing.
  v(COL_DIVIDER_X, 418.2, 781.3);

  // Routing grid.
  h(462.1, 16.6, 297.9);
  v(119, 419.9, 503.2);
  v(222.2, 419.9, 503.2);
  h(484.8, COL_DIVIDER_X, PAGE_RIGHT);
  h(467.8, COL_DIVIDER_X, PAGE_RIGHT);
  v(419.5, 419.9, 466.4);

  // Cargo header / body / floor (restore wipe-nicked Gross|Measurement).
  h(418.5, PAGE_LEFT, PAGE_RIGHT);
  h(400.9, PAGE_LEFT, PAGE_RIGHT);
  h(201.9, PAGE_LEFT, PAGE_RIGHT);
  v(124.6, 201.6, 418.2);
  v(191.5, 201.6, 418.2);
  v(429.7, 201.6, 418.2);
  v(506.2, 201.6, 418.2);

  // Footer Freight / Payable / Original MTD / Place-date / Delivery Agent.
  h(148, 16.6, 581.3);
  v(56.6, 149.5, 198.8);
  v(213.7, 149.5, 198.8);
  v(336.1, 31, 198.8);
  v(437, 31, 198.8);
}
