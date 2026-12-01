import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_52 BILL OF LADING / MULTI-MODAL section boxes after branding /
 * logo / Destination Agent / signature / invented-footer wipes nick them.
 */
export function strokeHblDraftFormat52SectionGrid(page: PDFPage): void {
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
  h(792, 19.8, 575.3);
  h(20, 19.8, 575.3);
  v(20, 19.8, 792.3);
  v(575, 19.8, 792.3);

  // MTD / Reference chips.
  h(764.5, 299, 575);
  h(736.5, 299, 575);
  v(299.5, 500, 792);
  v(427.5, 737, 792);

  // Party bands.
  h(719.5, 20, 300);
  h(646.5, 20, 300);
  h(622.5, 300, 575);

  // Routing.
  h(574.5, 20, 300);
  h(549.5, 20, 575);
  h(524.5, 20, 575);
  h(499.5, 20, 575);
  v(168.5, 500, 574);
  v(445.5, 499, 549);

  // Cargo header.
  h(478.5, 20, 575);
  v(121, 479, 499);
  v(230, 479, 499);
  v(420, 479, 499);
  v(500, 479, 499);

  // Charges / issue / particulars.
  h(185, 20, 575);
  h(157.5, 20, 575);
  h(90.5, 20, 575);
  v(122.5, 92, 185);
  v(176.5, 91, 158);
  v(229.5, 91, 184);
  v(372.5, 158, 185);
  v(300.5, 20, 91);
}
