import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_89 MULTI-MODAL TRANSPORT DOCUMENT section boxes after branding /
 * logo / To Obtain Delivery / legal / signature / MTD wipes nick them.
 * Geometry from pin rpm_ref_1027 constructPath only.
 */
export function strokeHblDraftFormat89SectionGrid(page: PDFPage): void {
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
  h(31, 19.8, 575.3);
  v(20, 30.8, 822.3);
  v(575, 30.8, 822.3);

  // Title + Reg / MTD / FMC chips.
  h(804.5, 20, 575);
  h(791.5, 297, 575);
  h(778.5, 297, 575);
  h(767.5, 297, 575);
  v(297.5, 474, 805);

  // Party floors + mid-right legal / logo cell.
  h(730.5, 20, 297);
  h(654.5, 20, 575);

  // To Obtain Delivery / routing.
  h(576.5, 20, 575);
  h(542.5, 20, 297);
  h(508.5, 20, 575);
  h(473.5, 20, 575);
  v(110.5, 543, 576);
  v(201.5, 543, 576);
  v(160.5, 509, 542);
  v(176.5, 474, 508);
  v(414.5, 474, 508);

  // Freight / issue / signature.
  h(161.5, 20, 575);
  h(123.5, 20, 575);
  h(43, 20, 575);
  v(155.5, 124, 161);
  v(289.5, 124, 161);
  v(428.5, 124, 161);
  v(365.5, 43, 123);
}
