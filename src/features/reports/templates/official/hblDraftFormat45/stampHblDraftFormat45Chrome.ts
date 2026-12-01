import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_776 section grid (measured extract / pdfjs paths). */
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_45 NON NEGOTIABLE HBL section boxes after branding / logo /
 * delivery-agent / invented-footer wipes nick them.
 *
 * Pin has no continuous outer V 20/575 — do not invent a full page frame.
 * Cargo body uses column Vs — restroke the main stroked rules only.
 */
export function strokeHblDraftFormat45SectionGrid(page: PDFPage): void {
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

  // Outer / party top + BL chip floor.
  h(817.5, 20, 575);
  h(796, 399.8, 575);

  // Consignee top (left) + Notify / Delivery-agent band.
  h(735.5, 20, 300);
  h(652.5, 20, 575);

  // Party | letterhead / agent divider through Shipper → routing.
  v(299.5, 462, 817);
  // BL chip left.
  v(400, 795.8, 817);

  // Routing + cargo header.
  h(564.5, 20, 575);
  h(530.5, 20, 299);
  h(496.5, 20, 299);
  h(461.5, 20, 575);
  h(437.5, 20, 575);
  h(411.5, 20, 575);
  v(159.5, 462, 564);

  // Freight / witness / signature band.
  h(225.5, 20, 575);
  h(194.5, 20, 400);
  h(179.5, 20, 400);
  h(175.5, 400, 575);
  h(148.5, 400, 575);
  h(122.5, 400, 575);
  h(93.5, 20, 575);
  v(230.5, 21, 225);
  v(274.5, 94, 225);
  v(400.5, 94, 225);
  v(300.5, 21, 94);
  v(364.5, 21, 94);
  h(20.5, 230, 365);
}
