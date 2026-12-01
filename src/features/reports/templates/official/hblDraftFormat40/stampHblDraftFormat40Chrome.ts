import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_717 section grid (measured extract + omitted cargo Vs). */
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const COL_DIVIDER_X = 299.5;
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_40 Jasper HBL section boxes after branding / logo / contact /
 * signature / footer wipes nick them (Format-36 / 27 pattern).
 *
 * Measured face omits cargo column Vs between H 508.5 and H 185; phone wipe
 * @315.5 and invented Printed By @ y≈22 nick party divider / AUTHORISED floor.
 */
export function strokeHblDraftFormat40SectionGrid(page: PDFPage): void {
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

  // Outer page box.
  v(PAGE_LEFT, 20, 822);
  v(PAGE_RIGHT, 20, 822);
  h(822, PAGE_LEFT, PAGE_RIGHT);
  h(20, PAGE_LEFT, PAGE_RIGHT);

  // MTD / Bill of Lading chips (top-right).
  h(794.5, 299, PAGE_RIGHT);
  h(773.5, 299, PAGE_RIGHT);
  v(427.5, 795, 822);

  // Party bands (left of divider).
  h(749.5, PAGE_LEFT, 300);
  h(676.5, PAGE_LEFT, 300);
  h(604.5, PAGE_LEFT, 300);

  // Destination Agent floor (right of divider).
  h(629.5, 300, PAGE_RIGHT);

  // Party | letterhead / agent divider through Shipper → routing.
  v(COL_DIVIDER_X, 530, 822);

  // Routing grid.
  h(579.5, PAGE_LEFT, 300);
  h(554.5, PAGE_LEFT, PAGE_RIGHT);
  h(529.5, PAGE_LEFT, PAGE_RIGHT);
  v(168.5, 530, 604);
  v(445.5, 530, 554);

  // Cargo header / floor + omitted column Vs (Package / Kind / Gross / Measurement).
  h(508.5, PAGE_LEFT, PAGE_RIGHT);
  h(185, PAGE_LEFT, PAGE_RIGHT);
  v(140.5, 185, 508.5);
  v(228.5, 185, 508.5);
  v(437.5, 185, 508.5);
  v(520.5, 185, 508.5);

  // Footer Freight / Prepaid / Origin MTD / Place-date / Other Particulars.
  h(157.5, 19, 574);
  h(90.5, PAGE_LEFT, PAGE_RIGHT);
  v(122.5, 92, 185);
  v(208.5, 91, 185);
  v(298.5, 20, 184);
  v(437.5, 158, 185);
}
