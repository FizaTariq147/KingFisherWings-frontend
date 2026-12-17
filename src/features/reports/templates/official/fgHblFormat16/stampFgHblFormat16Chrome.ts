import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin fg_hbl_format16_rpm_ref_556 section + freight footer grid.
 * Branding / cargo / signature wipes nick rules — restroke after bound chrome.
 */
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const COL_DIVIDER_X = 299.5;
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
 * nicks the floor H under the right two cells.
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

  h(FREIGHT_TOP_Y, PAGE_LEFT, PAGE_RIGHT);
  h(FREIGHT_FLOOR_Y, FLOOR_LEFT, FLOOR_RIGHT);
  v(AMOUNT_PAYABLE_V, 109, FREIGHT_TOP_Y);
  v(PAYABLE_ORIGINAL_V, FREIGHT_FLOOR_Y, FREIGHT_TOP_Y);
  v(ORIGINAL_PLACE_V, FREIGHT_FLOOR_Y, FREIGHT_TOP_Y);
  v(PAGE_RIGHT, FREIGHT_FLOOR_Y, FREIGHT_TOP_Y);
}

/**
 * Full FORMAT_16 section grid (party / routing / cargo / outer) — restores borders
 * nicked by value-band wipes.
 */
export function strokeFgHblFormat16SectionGrid(page: PDFPage): void {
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
  h(805, PAGE_LEFT, PAGE_RIGHT);
  h(20, PAGE_LEFT, PAGE_RIGHT);
  v(PAGE_LEFT, 20, 805);
  v(PAGE_RIGHT, 20, 805);

  // Party | issuer divider.
  v(COL_DIVIDER_X, 476, 804);

  // Left party stack.
  h(788, PAGE_LEFT, 299);
  h(714.5, PAGE_LEFT, 300);
  h(638.5, PAGE_LEFT, 300);

  // Routing.
  h(561.5, PAGE_LEFT, 299);
  h(532.5, PAGE_LEFT, PAGE_RIGHT);
  h(503.5, PAGE_LEFT, 299);
  v(161.5, 504, 561);

  // Cargo header / body.
  h(476.5, PAGE_LEFT, PAGE_RIGHT);
  h(451.5, PAGE_LEFT, PAGE_RIGHT);
  v(435, 452, 476);
  v(510, 452, 476);

  // MTD chip box (right).
  h(802, 426.8, 572.3);
  h(787, 426.8, 572.3);
  h(772, 426.8, 572.3);
  v(427, 772, 802);
  v(572, 772, 802);

  // Signature divider through footer.
  v(298.5, 21, 140);

  strokeFgHblFormat16FreightFooterGrid(page);
}
