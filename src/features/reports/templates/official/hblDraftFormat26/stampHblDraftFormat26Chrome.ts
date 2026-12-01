import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_653 section grid (measured extract). */
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const COL_DIVIDER_X = 299.5;
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_26 MTD Bill of Lading section boxes after branding / logo /
 * signature / footer wipes nick them (Format-25 / HKG pattern).
 */
export function strokeHblDraftFormat26SectionGrid(page: PDFPage): void {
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
  v(PAGE_LEFT, 37.75, 822.25);
  v(PAGE_RIGHT, 37.75, 822.25);
  h(822, PAGE_LEFT, PAGE_RIGHT);
  h(38, PAGE_LEFT, PAGE_RIGHT);
  h(38.5, PAGE_LEFT, PAGE_RIGHT);

  // Party bands (left of divider).
  h(797.5, PAGE_LEFT, 299);
  h(713.5, PAGE_LEFT, 300);
  h(640.5, PAGE_LEFT, 300);
  h(566.5, PAGE_LEFT, 300);
  h(536.5, PAGE_LEFT, 300);
  h(507.5, PAGE_LEFT, 297);

  // B/L Number chip (top-right).
  h(798.5, 390, 541);
  h(785.5, 390, 541);
  v(390.5, 786, 799);
  v(540.5, 786, 799);

  // Cargo header / body.
  h(480.5, PAGE_LEFT, PAGE_RIGHT);
  h(457.5, PAGE_LEFT, PAGE_RIGHT);

  // Footer freight / issue / Delivery Agent.
  h(171.5, PAGE_LEFT, PAGE_RIGHT);
  h(131.5, 257, PAGE_RIGHT);
  h(89.5, PAGE_LEFT, 358);

  // Center party|legal divider through vessel row.
  v(COL_DIVIDER_X, 480, 822);
  // Delivery Agent | Freight amount.
  v(256.5, 89, 171);
  // Freight | Original BL.
  v(358.5, 39, 171);
  // Original BL | Place and date.
  v(434.5, 132, 171);
}
