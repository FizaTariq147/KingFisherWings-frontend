import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin fg_hbl_format16_rpm_ref_556 freight / issue footer grid.
 * signatureBy wipe (x≥310, y≈96.5→108.5) nicks the floor under
 * Number of Original MTD(s) + Place and Date of issue.
 */
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const FLOOR_LEFT = 19;
const FLOOR_RIGHT = 574;
const FREIGHT_TOP_Y = 140;
const FREIGHT_FLOOR_Y = 108.5;
const AMOUNT_PAYABLE_V = 159.5;
const PAYABLE_ORIGINAL_V = 298.5;
const ORIGINAL_PLACE_V = 437.5;
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_16 freight footer cell borders after the signature wipe
 * nicks the floor H under the right two cells (Format-29 PlaceDatePagesGrid pattern).
 */
export function strokeFgHblFormat16FreightFooterGrid(page: PDFPage): void {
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

  // Freight row top + floor (floor is what the signature wipe erases on the right).
  h(FREIGHT_TOP_Y, PAGE_LEFT, PAGE_RIGHT);
  h(FREIGHT_FLOOR_Y, FLOOR_LEFT, FLOOR_RIGHT);

  // Column dividers meeting the floor (pin: 159.5/298.5/437.5).
  v(AMOUNT_PAYABLE_V, 109, FREIGHT_TOP_Y);
  v(PAYABLE_ORIGINAL_V, FREIGHT_FLOOR_Y, FREIGHT_TOP_Y);
  v(ORIGINAL_PLACE_V, FREIGHT_FLOOR_Y, FREIGHT_TOP_Y);

  // Outer right edge of Place and Date cell (meets floor + top).
  v(PAGE_RIGHT, FREIGHT_FLOOR_Y, FREIGHT_TOP_Y);
}
