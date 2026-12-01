import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_59 MULTIMODAL TRANSPORT DOCUMENT section boxes after branding /
 * logo / Delivery Agent / signature / invented-footer / legal wipes nick them.
 * Geometry from pin rpm_ref_872 page 1.
 */
export function strokeHblDraftFormat59SectionGrid(page: PDFPage): void {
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
  h(805, 19.8, 575.3);
  h(31, 19.8, 575.3);
  v(20, 30.8, 805.3);
  v(575, 30.8, 805.3);

  // Title / party / chips.
  h(788, 20, 299);
  h(787, 423.8, 569.3);
  h(772, 423.8, 569.3);
  h(769, 423.8, 569.3);
  h(754, 423.8, 569.3);
  v(299.5, 476, 804);
  v(424, 771.8, 787.3);
  v(424, 753.8, 769.3);
  v(569, 771.8, 787.3);
  v(569, 753.8, 769.3);

  // Party bands.
  h(714.5, 20, 299);
  h(638.5, 20, 300);
  h(561.5, 20, 299);

  // Routing.
  h(532.5, 20, 575);
  h(503.5, 20, 299);
  h(503.5, 300, 575);
  h(476.5, 20, 575);
  h(451.5, 20, 575);
  v(161.5, 504, 561);

  // Freight / particulars / signature.
  h(140, 20, 575);
  h(108.5, 19, 574);
  v(159.5, 109, 140);
  v(298.5, 20, 140);
  v(437.5, 110, 140);
}
