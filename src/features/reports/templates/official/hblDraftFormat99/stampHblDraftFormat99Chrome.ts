import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_99 BILL OF LADING section boxes after branding / logo /
 * Delivery Agent / legal / BL / cargo wipes nick them.
 * Geometry from pin rpm_ref_1081 constructPath only.
 * Pin HAS outer V 20 / V 575 — restroke them.
 */
export function strokeHblDraftFormat99SectionGrid(page: PDFPage): void {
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

  // Outer page box (pin has these — do not invent extras beyond pin).
  v(20, 20, 775);
  v(575, 20, 775);
  h(774.5, 20, 575);
  h(20, 20, 575);

  // BL No. chip.
  h(770, 440.8, 571.3);
  h(755, 440.8, 571.3);
  v(441, 755, 770);
  v(571, 755, 770);

  // Party floors + mid divider.
  h(700.5, 20, 299);
  h(624.5, 20, 299);
  h(552.5, 20, 575);
  v(299.5, 462, 774);

  // Routing.
  h(518.5, 20, 299);
  h(489.5, 20, 575);
  h(462.5, 20, 575);
  v(160.5, 463, 552);

  // Cargo header.
  h(437.5, 20, 575);
  v(160, 438, 462);
  v(247, 438, 462);
  v(435, 438, 462);
  v(510, 438, 462);

  // Container breakdown table.
  h(327, 21.8, 573.3);
  h(314, 21.8, 573.3);
  h(293, 21.8, 573.3);
  v(22, 293, 327);
  v(132, 293, 327);
  v(254, 293, 327);
  v(354, 293, 327);
  v(429, 293, 327);
  v(504, 293, 327);
  v(573, 293, 327);

  // Freight / issue / legal.
  h(140, 20, 575);
  h(108.5, 19, 574);
  v(121.5, 109, 140);
  v(197.5, 109, 140);
  v(298.5, 21, 140);
  v(437.5, 110, 140);
}
