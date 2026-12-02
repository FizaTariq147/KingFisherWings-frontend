import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_86 section boxes after branding / logo / Party-to-contact /
 * legal / BL / signature wipes nick them. Geometry from pin rpm_ref_1022
 * constructPath Hs/Vs (no invented cargo body Vs).
 */
export function strokeHblDraftFormat86SectionGrid(page: PDFPage): void {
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

  // Party / legal / agent floors.
  h(805.5, 60, 320);
  h(733.5, 60, 320);
  h(660.5, 60, 320);
  h(594.5, 321, 575);
  h(586.5, 60, 320);
  h(554.5, 60, 320);
  h(521.5, 60, 575);
  h(488.5, 60, 575);

  // Freight / issue / laden.
  h(256.5, 49, 575);
  h(226.5, 49, 575);
  h(195.5, 60, 575);
  h(134.5, 60, 575);
  h(110.5, 131, 575);
  h(85.5, 60, 393);
  h(49.5, 60, 393);

  // Party | right-column divider + key Vs.
  v(320.5, 488, 805);
  v(189.5, 508, 586);
  v(394.5, 29, 134);
}
