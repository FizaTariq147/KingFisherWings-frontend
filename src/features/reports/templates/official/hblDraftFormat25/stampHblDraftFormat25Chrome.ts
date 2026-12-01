import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_643 section grid (measured extract + outer verticals extract omitted). */
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const COL_DIVIDER_X = 299.5;
const ISSUE_DIVIDER_X = 300.5;
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_25 House BL section boxes after branding / Delivery Agent /
 * footer wipes nick them (same pattern as strokeFgHblFormat20SectionGrid).
 *
 * Measured face lines omit outer left/right verticals — restroke so Place and
 * Date of Issue / freight / party cells close against the page box.
 */
export function strokeHblDraftFormat25SectionGrid(page: PDFPage): void {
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

  // Outer page box (pin endpoints at 20/575; extract had only H segments).
  v(PAGE_LEFT, 28.5, 821.5);
  v(PAGE_RIGHT, 28.5, 821.5);
  h(821.5, PAGE_LEFT, PAGE_RIGHT);
  h(28.5, PAGE_LEFT, PAGE_RIGHT);

  // Header / party / booking.
  h(749.5, PAGE_LEFT, PAGE_RIGHT);
  h(725.5, 299, PAGE_RIGHT);
  h(699.5, 299, PAGE_RIGHT);
  h(675.5, PAGE_LEFT, PAGE_RIGHT);
  h(650.5, 300, PAGE_RIGHT);
  // Pre-carriage / vessel / POD band.
  h(597.5, PAGE_LEFT, PAGE_RIGHT);
  h(571.5, PAGE_LEFT, PAGE_RIGHT);
  h(544.5, PAGE_LEFT, 300);
  // Particulars header.
  h(518, PAGE_LEFT, PAGE_RIGHT);
  h(506, PAGE_LEFT, PAGE_RIGHT);
  h(491, PAGE_LEFT, PAGE_RIGHT);
  // Cargo / freight transition.
  h(254, PAGE_LEFT, PAGE_RIGHT);
  h(246.5, 300, PAGE_RIGHT);
  h(238.5, PAGE_LEFT, PAGE_RIGHT);
  // Declared-value / legal / freight table.
  h(187.5, PAGE_LEFT, PAGE_RIGHT);
  h(166.5, PAGE_LEFT, PAGE_RIGHT);
  // Issue grid (right of legal).
  h(146.5, 300, PAGE_RIGHT);
  h(125.5, 300, PAGE_RIGHT);
  h(113.5, 300, PAGE_RIGHT);
  h(102.5, 300, PAGE_RIGHT);
  h(90.5, PAGE_LEFT, PAGE_RIGHT);
  // DATE / SHIPPED ON BOARD row.
  h(55.5, PAGE_LEFT, 301);

  // Party | right-column divider through routing.
  v(COL_DIVIDER_X, 518, 822);
  // Legal | Place/Date/Freight issue column.
  v(ISSUE_DIVIDER_X, 29, 254);
  // Pre-carriage | Place of Receipt.
  v(161.5, 518, 597);
  // Freight table columns.
  v(339.5, 167, 246);
  v(400.5, 167, 254);
  v(476.5, 167, 246);
  // DATE | SHIPPED ON BOARD.
  v(151.5, 29, 55);
}
