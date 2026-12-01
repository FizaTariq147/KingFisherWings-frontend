import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_66 DRAFT BILL OF LADING section boxes after branding /
 * Delivery Agent / legal / invented-footer wipes nick them.
 * Geometry from pin rpm_ref_916 (595×862).
 */
export function strokeHblDraftFormat66SectionGrid(page: PDFPage): void {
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

  // Outer page box (pin taller than A4).
  h(801, 20, 575);
  h(24, 20, 575);
  v(20, 24, 801);
  v(575, 24, 801);

  // Title / Document Number / B/L chip band.
  h(769.5, 297, 575);
  v(297, 735, 801);
  v(435.5, 769, 801);

  // Party / Delivery Agent bands.
  h(735.5, 20, 575);
  h(669.5, 20, 575);
  h(635.5, 20, 575);
  v(297, 505, 735);

  // Routing numbered fields.
  h(605.5, 20, 575);
  h(578.5, 20, 575);
  h(551.5, 20, 575);
  h(525, 20, 575);
  h(504.8, 20, 575);
  v(160.5, 525, 605);
  v(348, 525, 578);

  // Cargo / freight / legal.
  h(261, 20, 575);
  h(240, 20, 297);
  h(226.5, 297, 575);
  h(150.5, 297, 575);
  h(126, 20, 575);
  h(97, 297, 575);
  h(69, 20, 575);
  h(40.5, 20, 297);
  v(142.5, 40, 126);
  v(227.5, 40, 126);
  v(297, 69, 261);
  v(466, 69, 97);
}
