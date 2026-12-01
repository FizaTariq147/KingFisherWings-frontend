import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_655 section grid (measured extract + omitted outers/dividers). */
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const COL_DIVIDER_X = 300;
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_27 Jasper HBL section boxes after branding / logo / agent /
 * footer wipes nick them (Format-26 / HKG pattern).
 *
 * Measured face omits full-height outer verticals and the party|agent divider
 * through Shipper/Consignee — restroke so routing and B/L chips close cleanly.
 */
export function strokeHblDraftFormat27SectionGrid(page: PDFPage): void {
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

  // Outer page box (extract had only short container Vs + left-half top H).
  v(PAGE_LEFT, 28, 821.5);
  v(PAGE_RIGHT, 28, 821.5);
  h(821.5, PAGE_LEFT, PAGE_RIGHT);
  h(28, PAGE_LEFT, PAGE_RIGHT);

  // Party bands (left of divider).
  h(746.5, PAGE_LEFT, 300);
  h(670.5, PAGE_LEFT, 300);
  h(592.5, PAGE_LEFT, 299);

  // B/L No + Ref No chips (top-right).
  h(816, 387.8, 574.3);
  h(801, 387.8, 574.3);
  h(786, 387.8, 574.3);
  v(388, 785.8, 816.3);
  v(574, 785.8, 816.3);

  // Delivery-agent band top (right of divider).
  h(637.5, 300, PAGE_RIGHT);
  v(300.5, 566, 637);

  // Routing / particulars.
  h(565.5, PAGE_LEFT, PAGE_RIGHT);
  h(537.5, PAGE_LEFT, PAGE_RIGHT);
  h(515.5, PAGE_LEFT, PAGE_RIGHT);
  // Place of Receipt | Port of Loading (and Vessel | POD).
  v(163.5, 537.5, 565.5);
  // POD | Place of Delivery | No.of Original.
  v(COL_DIVIDER_X, 537.5, 565.5);
  v(435, 537.5, 565.5);
  // Marks column Vs (pin extract).
  v(140, 516, 537);
  v(214, 516, 537);
  v(435, 516, 537);
  v(510, 516, 537);

  // Footer Type of Service / Freight / legal.
  h(239, PAGE_LEFT, 574);
  h(209.5, PAGE_LEFT, PAGE_RIGHT);
  h(195.5, 215, PAGE_RIGHT);
  h(79.5, 216, PAGE_RIGHT);
  h(65.5, 215, PAGE_RIGHT);
  v(208.5, 210, 239);
  v(215.5, 20, 210);
  v(358.5, 210, 239);

  // Party | agent / letterhead divider through parties + routing.
  v(COL_DIVIDER_X, 515.5, 821.5);
}
