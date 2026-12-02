import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_88 section boxes after branding / logo / Party-to-contact /
 * legal / Booking-BL / signature wipes nick them. Geometry from pin
 * rpm_ref_1026 constructPath Hs/Vs (no invented cargo body Vs).
 */
export function strokeHblDraftFormat88SectionGrid(page: PDFPage): void {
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

  // Party / Booking / Party-to-contact floors.
  h(821.5, 60, 320);
  h(749.5, 60, 575);
  h(722.5, 321, 575);
  h(676.5, 60, 320);
  h(602.5, 60, 320);
  h(570.5, 60, 575);
  h(537.5, 60, 575);
  h(504.5, 60, 575);

  // Freight / issue / declaration.
  h(261.5, 61, 575);
  h(231.5, 61, 575);
  h(170.5, 59, 574);
  h(146.5, 444, 574);
  h(121.5, 444, 574);
  h(87.5, 59, 574);
  h(66.5, 59, 574);

  // Party | right-column divider + key Vs.
  v(320.5, 504, 821);
  v(189.5, 512, 602);
  v(444.5, 88, 170);
}
