import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_721 section grid (measured extract). */
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const COL_DIVIDER_X = 299.5;
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_41 Jasper HBL section boxes after branding / logo / agent /
 * signature / invented-footer wipes nick them (Format-40 / 25 pattern).
 *
 * Pin has no cargo column Vs — do not invent them. Freight footer Vs live
 * between H 169 and H 92.5 only.
 */
export function strokeHblDraftFormat41SectionGrid(page: PDFPage): void {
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
  v(PAGE_LEFT, 31, 805);
  v(PAGE_RIGHT, 31, 805);
  h(805, PAGE_LEFT, PAGE_RIGHT);
  h(31, PAGE_LEFT, PAGE_RIGHT);

  // Party bands (left of divider) + Delivery Agent / title floor.
  h(732.5, PAGE_LEFT, 300);
  h(657.5, PAGE_LEFT, PAGE_RIGHT);

  // Party | letterhead / agent divider through Shipper → cargo header.
  v(COL_DIVIDER_X, 495, 805);

  // Routing grid.
  h(579.5, PAGE_LEFT, 299);
  h(579.5, 300, PAGE_RIGHT);
  h(550.5, PAGE_LEFT, 423);
  h(521.5, PAGE_LEFT, PAGE_RIGHT);
  h(494.5, PAGE_LEFT, PAGE_RIGHT);
  v(422.5, 522, 580);

  // Freight / legal / signature floor.
  h(169, PAGE_LEFT, PAGE_RIGHT);
  h(145.5, PAGE_LEFT, 298);
  h(132.5, PAGE_LEFT, 298);
  h(119.5, PAGE_LEFT, 298);
  h(105.5, PAGE_LEFT, 298);
  h(92.5, PAGE_LEFT, PAGE_RIGHT);
  v(158.5, 93, 169);
  v(228.5, 93, 169);
  v(298.5, 30, 169);

  // Date / by underlines in left signature band.
  h(47.5, 46, 100);
  h(47.5, 119, 290);
}
