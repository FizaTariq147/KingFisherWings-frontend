import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_116 MULTIMODAL TRANSPORT DOCUMENT section boxes after branding /
 * Delivery Agent / legal / signature / MTD-Ref / cargo wipes nick them.
 * Geometry from pin rpm_ref_1198 constructPath only.
 * Pin HAS outer V 20 / V 575 — restore them.
 */
export function strokeHblDraftFormat116SectionGrid(page: PDFPage): void {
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

  // Outer frame (pin HAS outer Vs).
  h(822, 19.8, 575.3);
  h(804.5, 20, 575);
  h(20, 19.8, 575.3);
  v(20, 19.8, 822.3);
  v(575, 19.8, 822.3);

  // MTD Number / Shipment Reference chips.
  h(800, 425.8, 571.3);
  h(785, 425.8, 571.3);
  h(770, 425.8, 571.3);
  v(426, 769.8, 800.3);
  v(571, 769.8, 800.3);

  // Party floors + mid divider.
  h(730.5, 20, 299);
  h(654.5, 20, 299);
  h(576.5, 20, 575);
  v(299.5, 492, 804);

  // Routing + Delivery Agent + Mode/Route.
  h(548.5, 20, 299);
  h(519.5, 20, 575);
  // Cargo header top (Container No.(s) / Marks / packages / Gross / Measurement).
  h(492.5, 20, 575);
  v(160.5, 493, 576);
  v(434.5, 493, 520);

  // Freight / issue / signature.
  h(134, 20, 575);
  h(102.5, 19, 574);
  v(159.5, 103, 134);
  v(298.5, 20, 134);
  v(437.5, 104, 134);
}
