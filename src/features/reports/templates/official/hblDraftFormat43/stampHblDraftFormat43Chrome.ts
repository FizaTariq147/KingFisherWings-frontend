import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_754 section grid (measured extract / pdfjs paths). */
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_43 Jasper HBL (SGSIN) section boxes after branding / logo /
 * Delivery Agent / invented-footer wipes nick them.
 *
 * Pin has no continuous outer V 20/575 — do not invent a full page frame.
 */
export function strokeHblDraftFormat43SectionGrid(page: PDFPage): void {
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

  // Shipper / Consignee / Notify floors (left of party|title divider).
  h(820.5, 20, 300);
  h(736.5, 20, 300);
  h(652.5, 20, 299);

  // Bill/Lading Number chip.
  h(821.0, 451.8, 574.3);
  h(796.0, 451.8, 574.3);
  v(452.0, 795.8, 821.3);
  v(574.0, 795.8, 821.3);

  // Party | title / legal divider.
  v(300.5, 570, 820);
  v(300.5, 514, 570);

  // Routing + cargo header.
  h(569.5, 20, 575);
  h(541.5, 20, 575);
  h(513.5, 20, 575);
  h(501.5, 20, 575);
  v(179.5, 513, 542);
  v(455.5, 514, 570);

  // Freight / surrender / Delivery Agent band.
  h(184.5, 20, 575);
  h(129.5, 20, 383);
  h(90.5, 20, 383);
  h(62.5, 20, 383);
  h(42.5, 384, 575);
  v(383.5, 42, 184);
  v(200.5, 62, 91);
}
