import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_745 section grid (measured extract / pdfjs paths). */
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const COL_DIVIDER_X = 298.5;
const SECTION_TH = 0.55;
const HEAVY_TH = 1;

/**
 * Restore FORMAT_42 Jasper HBL section boxes after branding / logo / agent /
 * invented-footer wipes nick them (Format-41 / 40 pattern).
 *
 * Pin has no continuous outer V 20/575 — do not invent a full page frame.
 * Cargo column Vs + freight grid are on the pin; restroke after wipes.
 */
export function strokeHblDraftFormat42SectionGrid(page: PDFPage): void {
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

  // Party / title / agent bands.
  h(770.5, PAGE_LEFT, PAGE_RIGHT);
  h(729.5, 299, PAGE_RIGHT);
  h(717.5, PAGE_LEFT, 298);
  h(662.5, PAGE_LEFT, PAGE_RIGHT);
  h(635.5, 299, PAGE_RIGHT);
  h(600.5, 299, PAGE_RIGHT);

  // Party | letterhead / agent divider (title chip + body).
  v(COL_DIVIDER_X, 771, 822);
  v(COL_DIVIDER_X, 496, 770);
  v(435.5, 771, 822);

  // Routing grid.
  h(564.5, PAGE_LEFT, PAGE_RIGHT);
  h(530.5, PAGE_LEFT, PAGE_RIGHT);
  h(495.5, PAGE_LEFT, PAGE_RIGHT);
  v(159.5, 496, 564);

  // Cargo header + particulars.
  h(483.5, PAGE_LEFT, PAGE_RIGHT);
  h(460.5, PAGE_LEFT, PAGE_RIGHT, HEAVY_TH);
  h(265.5, PAGE_LEFT, PAGE_RIGHT, HEAVY_TH);
  v(161.5, 461, 484);
  v(161.5, 265, 460, HEAVY_TH);
  v(435.5, 461, 484);
  v(435.5, 265, 460, HEAVY_TH);
  v(509.5, 461, 484);
  v(509.5, 265, 460, HEAVY_TH);

  // Freight + Carrier's Receipt / legal.
  h(228.5, PAGE_LEFT, PAGE_RIGHT, HEAVY_TH);
  h(182.5, PAGE_LEFT, PAGE_RIGHT, HEAVY_TH);
  h(127.5, 122, 299, HEAVY_TH);
  h(83.5, PAGE_LEFT, 300, HEAVY_TH);
  h(20.5, PAGE_LEFT, 300, HEAVY_TH);
  v(121.5, 183, 228, HEAVY_TH);
  v(121.5, 20, 182, HEAVY_TH);
  v(231.5, 183, 228, HEAVY_TH);
  v(317.5, 183, 228, HEAVY_TH);
  v(399.5, 183, 228, HEAVY_TH);
  v(487.5, 183, 228, HEAVY_TH);
  v(299.5, 21, 183, HEAVY_TH);
}
