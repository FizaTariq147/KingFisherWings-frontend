import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_83 MULTI-MODAL TRANSPORT DOCUMENT section boxes after branding /
 * Delivery Agent / legal / signature / MTD wipes nick them.
 * Geometry from pin rpm_ref_1001 constructPath only — cargo body Vs are on the pin.
 */
export function strokeHblDraftFormat83SectionGrid(page: PDFPage): void {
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

  // Outer.
  h(822, 19.8, 575.3);
  h(32, 19.8, 575.3);
  v(20, 31.8, 822.3);
  v(575, 31.8, 822.3);

  // Title + MTD / Shipment Reference chips.
  h(804.5, 20, 575);
  h(800, 425.8, 571.3);
  h(789, 425.8, 571.3);
  h(778, 425.8, 571.3);
  v(426, 778, 800);
  v(571, 778, 800);

  // Party floors + mid-right legal cells.
  h(730.5, 20, 299);
  h(654.5, 20, 299);
  h(646.5, 300, 575);
  h(603.5, 300, 575);
  v(299.5, 467, 804);

  // Delivery Agent / routing.
  h(576.5, 20, 575);
  h(540.5, 20, 299);
  h(503.5, 20, 575);
  h(466.5, 20, 575);
  v(161.5, 467, 576);
  v(440.5, 467, 503);

  // Cargo header.
  h(441.5, 20, 575);
  v(121, 442, 466);
  v(214, 442, 466);
  v(435, 442, 466);
  v(510, 442, 466);

  // Freight / issue / signature.
  h(152, 20, 575);
  h(120.5, 19, 574);
  v(159.5, 121, 152);
  v(298.5, 33, 152);
  v(437.5, 122, 152);
}
