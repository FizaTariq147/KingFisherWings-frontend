import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_114 section boxes after branding / logo / Delivery Agent /
 * BL / cargo wipes nick them.
 * Geometry from pin rpm_ref_1181 constructPath only.
 * Pin HAS outer V 20 / V 580 — include them.
 */
export function strokeHblDraftFormat114SectionGrid(page: PDFPage): void {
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

  // Outer frame.
  h(822, 19.8, 580.3);
  h(821.5, 20, 580);
  h(20, 19.8, 580.3);
  v(20, 19.8, 822.3);
  v(580, 19.8, 822.3);

  // Party floors (left of V 297.5).
  h(747.5, 20, 297);
  h(674.5, 20, 297);
  h(597.5, 20, 297);
  h(563.5, 20, 297);
  v(297.5, 496, 821);

  // Routing.
  h(529.5, 20, 580);
  v(160.5, 496, 529);
  v(160.5, 564, 597);

  // Cargo header + particulars band.
  h(495.5, 20, 580);
  h(483.5, 20, 580);

  // Container breakdown rows.
  h(409, 22.8, 572.3);
  h(396, 22.8, 572.3);
  h(383, 22.8, 572.3);
  v(153, 383, 409);
  v(253, 383, 409);
  v(353, 383, 409);
  v(428, 383, 409);
  v(503, 383, 409);

  // Delivery Agent / freight / signature.
  h(245, 21, 581);
  h(178, 20, 580);
  h(138.5, 20, 580);
  h(86.5, 20, 580);
  v(300.5, 20, 178);
}
