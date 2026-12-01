import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_613 section grid (measured extract + outer verticals the extract omitted). */
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const COL_DIVIDER_X = 298.5;
const PLACE_SIGNED_DIVIDER_X = 299.5;
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_20 House BL section boxes after branding / footer / agent
 * wipes nick them (same pattern as strokeFgHblHkgSectionGrid).
 *
 * Measured face lines are incomplete on the outer verticals — restroke
 * left/right page edges so Place of Issue / Signed cells close.
 */
export function strokeFgHblFormat20SectionGrid(page: PDFPage): void {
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

  // Outer verticals (pin box; extract only had horizontal endpoints at 20/575).
  v(PAGE_LEFT, 112.5, 770.5);
  v(PAGE_RIGHT, 112.5, 770.5);

  // Header / party / booking.
  h(770.5, PAGE_LEFT, PAGE_RIGHT);
  h(736.5, 299, PAGE_RIGHT);
  h(697.5, PAGE_LEFT, 298);
  h(622.5, PAGE_LEFT, PAGE_RIGHT);
  // Notify bottom / Destination Agent + routing top.
  h(544.5, PAGE_LEFT, PAGE_RIGHT);
  // Routing mid-grid.
  h(515.5, PAGE_LEFT, PAGE_RIGHT);
  h(487.5, 21, 576);
  h(458.5, PAGE_LEFT, PAGE_RIGHT);
  // Particulars header band.
  h(446.5, PAGE_LEFT, PAGE_RIGHT);
  h(427.5, PAGE_LEFT, PAGE_RIGHT);
  h(341.5, 170, 425);
  // Cargo / charges transition.
  h(238, PAGE_LEFT, 574);
  h(225, PAGE_LEFT, 574);
  // Type of Service / Place of Issue / Signed top.
  h(197.5, PAGE_LEFT, PAGE_RIGHT);
  // Date of Issue top (closes Place of Issue) — left of signature divider.
  h(169.5, PAGE_LEFT, 299);
  // Freight Terms top (closes Date of Issue).
  h(141.5, PAGE_LEFT, 300);
  // Signature "By" rule.
  h(120.5, 329, PAGE_RIGHT);
  // Charges / signature floor (closes Type/Place/Date/Freight/Signed).
  h(112.5, PAGE_LEFT, PAGE_RIGHT);

  // Party | right-column divider (Shipper stack through routing).
  v(COL_DIVIDER_X, 458, 770);
  // Booking | BL No. chip.
  v(434.5, 737, 771);
  // Routing Place-of-Receipt column.
  v(159.5, 460, 544);
  // Charges Name | Terms chip.
  v(200.5, 198, 225);
  // Type of Service | Place of Issue.
  v(159.5, 113, 197);
  // Place of Issue / Date / Freight | Signed for carrier.
  v(PLACE_SIGNED_DIVIDER_X, 113, 225);
  // Particulars Gross Weight column.
  v(503, 427, 446);
}
