import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_56 BILL OF LADING NOT NEGOTIABLE section boxes after branding /
 * logo / Delivery Agent / signature / invented-footer / legal wipes nick them.
 * Geometry from pin rpm_ref_838.
 */
export function strokeHblDraftFormat56SectionGrid(page: PDFPage): void {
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

  // Outer / party|logo split.
  h(624, 19.8, 575.3);
  h(20, 19.8, 575.3);
  v(20, 19.8, 624.3);
  v(575, 19.8, 624.3);
  v(20.5, 623, 792);
  v(300.5, 486, 792);

  // Title / BL chips.
  h(791.5, 20, 300);
  h(792, 412.8, 573.3);
  h(768.5, 413, 573);
  h(745, 412.8, 573.3);
  v(413, 744.8, 792.3);
  v(573, 744.8, 792.3);

  // Party bands.
  h(707.5, 20, 300);

  // Routing.
  h(541.5, 20, 575);
  h(513.5, 20, 575);
  h(485.5, 20, 575);
  v(160.5, 486, 542);
  v(432.5, 486, 514);

  // Cargo header columns.
  v(106, 221, 485);
  v(161, 221, 485);
  v(432, 221, 485);
  v(500, 221, 485);

  // Bottom note / delivery / issue.
  h(220, 20, 575);
  h(188.5, 299, 574);
  h(104.5, 20, 298);
  h(86, 399, 569);
  v(298.5, 20, 220);
}
