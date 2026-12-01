import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_61 BILL OF LADING section boxes after branding / logo /
 * Delivery Agent / invented-footer / legal wipes nick them.
 * Geometry from pin rpm_ref_887 page 1.
 */
export function strokeHblDraftFormat61SectionGrid(page: PDFPage): void {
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
  h(807, 19.8, 575.3);
  h(20, 19.8, 575.3);
  v(20, 19.8, 807.3);
  v(575, 19.8, 807.3);

  // Party / title / chips.
  h(791, 20, 299);
  h(740.5, 20, 300);
  h(678.5, 20, 300);
  h(615.5, 20, 575);
  v(299.5, 521, 807);

  // BL / Ref chip box.
  h(768, 394.8, 575.3);
  h(757.5, 395, 575);
  h(748, 394.8, 575.3);
  v(395, 747.8, 768.3);
  v(575, 747.8, 768.3);

  // Routing.
  h(584.5, 20, 299);
  h(552.5, 20, 575);
  h(520.5, 20, 575);
  v(161.5, 521, 616);

  // Footer / law / place-date.
  h(140, 20, 575);
  h(97.5, 20, 575);
  v(298.5, 20, 140);
}
