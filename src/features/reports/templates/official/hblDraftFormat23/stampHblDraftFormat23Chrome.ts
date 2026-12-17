import { rgb, type PDFPage } from 'pdf-lib';

const INK = rgb(0.05, 0.05, 0.08);
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const COL_DIVIDER_X = 299.5;
const SECTION_TH = 0.55;

/**
 * Restore FORMAT_23 page-1 section rules after value wipes nick them.
 * Pin has a full outer box — restroke so party / routing / cargo cells close.
 */
export function strokeHblDraftFormat23SectionGrid(page: PDFPage): void {
  const color = INK;
  const th = SECTION_TH;
  const h = (y: number, x1: number, x2: number) =>
    page.drawLine({
      start: { x: x1, y },
      end: { x: x2, y },
      thickness: th,
      color,
    });
  const v = (x: number, y1: number, y2: number) =>
    page.drawLine({
      start: { x, y: Math.min(y1, y2) },
      end: { x, y: Math.max(y1, y2) },
      thickness: th,
      color,
    });

  // Outer page box.
  h(822, PAGE_LEFT, PAGE_RIGHT);
  h(21, PAGE_LEFT, PAGE_RIGHT);
  h(20.5, PAGE_LEFT, PAGE_RIGHT);
  v(PAGE_LEFT, 21, 822);
  v(PAGE_RIGHT, 21, 822);

  // Title / party.
  h(800.5, PAGE_LEFT, PAGE_RIGHT);
  v(COL_DIVIDER_X, 498, 800);
  h(719.5, PAGE_LEFT, 300);
  h(636.5, PAGE_LEFT, 299);
  h(555.5, PAGE_LEFT, PAGE_RIGHT);
  h(526.5, PAGE_LEFT, PAGE_RIGHT);
  h(497.5, PAGE_LEFT, 573);

  // Routing columns.
  v(159.5, 498, 555);
  v(439.5, 498, 527);

  // Cargo header / body.
  h(476.5, PAGE_LEFT, PAGE_RIGHT);
  v(100, 477, 498);
  v(190, 477, 497);
  v(430, 477, 497);
  v(501, 477, 497);

  // Container particulars (dynamic rows sit under these labels).
  h(390.5, PAGE_LEFT, PAGE_RIGHT);
  v(175, 161, 390.5);
  v(280, 161, 390.5);
  v(350, 161, 390.5);
  v(420, 161, 390.5);

  // Freight / particulars footer.
  h(160.5, PAGE_LEFT, PAGE_RIGHT);
  h(141, PAGE_LEFT, PAGE_RIGHT);
  h(119.5, PAGE_LEFT, PAGE_RIGHT);
  h(99.5, PAGE_LEFT, PAGE_RIGHT);
  v(120.5, 100, 141);
  v(321.5, 100, 141);
  v(430.5, 100, 141);
  v(355.5, 21, 100);
}
