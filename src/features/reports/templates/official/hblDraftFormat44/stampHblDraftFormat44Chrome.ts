import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_771 section grid (measured extract / pdfjs paths). */
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_44 Combined Transport HBL section boxes after branding / logo /
 * Agent / signature / invented-footer wipes nick them.
 *
 * Pin has no continuous outer V 20/575 — do not invent a full page frame.
 * Cargo body uses filled cell rects (not stroked column Vs) — restroke stroked
 * rules only.
 */
export function strokeHblDraftFormat44SectionGrid(page: PDFPage): void {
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

  // Title / Shipper floor + BL chip floor.
  h(809.5, 20, 575);
  h(793.5, 300, 575);

  // Consignee top (left) + Notify / Agent band.
  h(724.5, 20, 300);
  h(651.5, 20, 575);

  // Party | letterhead / agent divider through Shipper → routing.
  v(299.5, 578, 810);

  // Routing + cargo header.
  h(577.5, 20, 575);
  h(538.5, 20, 575);
  h(502.5, 20, 575);
  h(478.5, 20, 575);
  v(368.5, 503, 578);

  // Totals / freight / signature band.
  h(128, 20, 575);
  h(105, 20, 575);
  h(90.5, 20, 575);
  h(62, 328, 528);
  h(20, 111, 300);
  v(300.5, 20, 90);
}
