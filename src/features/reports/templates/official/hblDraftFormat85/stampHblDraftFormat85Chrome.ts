import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_85 section boxes after branding / logo / FOR DELIVERY / legal /
 * Doc/BL wipes nick them. Geometry from pin rpm_ref_1020 constructPath Hs.
 */
export function strokeHblDraftFormat85SectionGrid(page: PDFPage): void {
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

  // Party / document chip floors.
  h(732.5, 21, 286);
  h(732.5, 308, 438);
  h(732.5, 446, 574);
  h(697.5, 308, 573);
  h(658.5, 21, 286);
  h(620.5, 308, 573);
  h(583.5, 21, 286);
  h(581.5, 308, 573);
  h(540.5, 21, 286);
  h(540.5, 308, 573);
  h(498.5, 21, 286);
  h(498.5, 308, 573);
  h(467.5, 21, 573);

  // Freight / legal / issue.
  h(232.5, 21, 319);
  h(232.5, 324, 572);
  h(210.5, 21, 319);
  h(210.5, 324, 572);
  h(195.5, 21, 319);
  h(119.5, 324, 436);
  h(119.5, 440, 570);
  h(86.5, 324, 572);
  h(58.5, 21, 319);
  h(48.5, 324, 572);
  h(40.5, 21, 319);

  // Freight column Vs (pin).
  v(21.5, 41, 211);
  v(196.5, 41, 211);
  v(257.5, 41, 211);
  v(318.5, 41, 211);
}
