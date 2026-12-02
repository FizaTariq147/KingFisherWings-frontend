import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_87 section boxes after branding / logo / Delivery Agent /
 * legal / Doc/BL wipes nick them. Geometry from pin rpm_ref_1025 constructPath
 * Hs/Vs (no invented cargo body Vs beyond pin).
 */
export function strokeHblDraftFormat87SectionGrid(page: PDFPage): void {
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

  // Outer / title / Doc-BL chips.
  h(804.5, 20, 575);
  h(775.5, 299, 575);
  h(727.5, 20, 298);
  h(700.5, 299, 575);
  h(674.5, 299, 575);
  h(637.5, 20, 297);
  h(623.5, 299, 575);
  h(550.5, 20, 575);
  h(516.5, 20, 298);
  h(482.5, 21, 299);
  h(447.5, 20, 575);
  h(426.5, 20, 575);

  // Freight / witness / issue.
  h(144.5, 20, 575);
  h(104.5, 300, 575);
  h(66.5, 300, 575);
  h(39.5, 20, 300);
  h(20.5, 20, 575);

  // Party | right-column divider + routing / cargo Vs (pin).
  v(298.5, 448, 805);
  v(160.5, 448, 551);
  v(200.5, 145, 426);
  v(130.5, 145, 426);
  v(433.5, 145, 426);
  v(508.5, 145, 415);
  v(253.5, 21, 145);
  v(300.5, 21, 145);
}
