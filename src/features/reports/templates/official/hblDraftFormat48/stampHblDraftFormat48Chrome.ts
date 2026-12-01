import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_48 Combined Transport HBL section boxes after branding / logo /
 * Delivery Agent / signature / invented-footer wipes nick them.
 */
export function strokeHblDraftFormat48SectionGrid(page: PDFPage): void {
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

  // Outer page box (pin outer bottom H 32 / V 20–575).
  h(804.5, 20, 575);
  h(32, 19.8, 575.3);
  v(20, 31.8, 805);
  v(575, 31.8, 805);

  // Title / Booking+BL chips.
  h(790.5, 300, 575);
  v(447.5, 791, 805);

  // Party bands + divider.
  h(730.5, 20, 300);
  h(650.5, 20, 575);
  v(300.5, 464, 805);

  // Routing / mid-right tariff.
  h(576.5, 20, 575);
  h(548.5, 116, 299);
  h(520.5, 116, 300);
  h(491.5, 116, 300);
  h(463.5, 20, 575);
  v(115.5, 464, 576);

  // Cargo header / body.
  h(444.5, 20, 575);
  h(432.5, 20, 575);
  h(417.5, 20, 575);
  h(351.5, 20, 575);
  h(338.5, 20, 575);

  // Freight / Delivery Agent / signature.
  h(192, 20, 575);
  h(178, 444.8, 575.3);
  h(164.5, 200, 575);
  h(101.5, 20, 575);
  v(200.5, 102, 192);
  v(302.5, 102, 192);
  v(445, 165, 191);
}
