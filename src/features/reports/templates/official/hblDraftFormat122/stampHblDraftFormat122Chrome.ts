import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { isHblDraftFormat122Code } from './hblDraftFormat122.types';

/** Pin section/header ink ≈ RGB(2,110,175). */
export const FORMAT_122_BLUE = rgb(0.0078, 0.4314, 0.6863);
const BLACK = rgb(0, 0, 0);
const WHITE = rgb(1, 1, 1);
const SECTION_TH = 0.55;

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };

/**
 * Legacy wipe boxes — kept exported for brandingSlots / callers that still
 * reference them. Page-1 no longer paints the demo PNG, so these are unused
 * in the generate loop.
 */
export const FORMAT_122_FORM_BG = {
  x: 20,
  y: 41.92,
  width: 554,
  height: 780.08,
};

export const FORMAT_122_LETTERHEAD_WIPE = {
  x: 301,
  y: 698,
  width: 274,
  height: 70,
};

export const FORMAT_122_AGENT_WIPE = {
  x: 301,
  y: 565,
  width: 270,
  height: 125,
};

/** Pin AGENT DETAILS blue chip under letterhead floor H 698 / above contact body. */
export const FORMAT_122_AGENT_DETAILS_BAR = {
  x: 300.5,
  y: 686,
  width: 274,
  height: 12,
};

/**
 * @deprecated Page-1 no longer uses form_background PNG (demo raster caused
 * persistent overlap). Kept as no-op so old imports compile.
 */
export async function paintHblDraftFormat122FormUnderlay(
  _doc: unknown,
  _page: PDFPage,
  code: string | null | undefined,
): Promise<boolean> {
  return isHblDraftFormat122Code(code);
}

/**
 * Full pin-faithful FORMAT_122 section grid (vector rebuild — no PNG underlay).
 * Outer V 20/575; party floors; letterhead; routing; cargo; DESCRIPTION black
 * sub-grid; freight. Section ink pin blue; DESCRIPTION sub-grid black.
 * Pass `{ fills: false }` for late nick-restore so blue bars do not cover labels.
 */
export function strokeHblDraftFormat122SectionGrid(
  page: PDFPage,
  opts?: { fills?: boolean },
): void {
  const withFills = opts?.fills !== false;
  const blue = FORMAT_122_BLUE;
  const h = (y: number, x1: number, x2: number, th = SECTION_TH, color = blue) =>
    page.drawLine({
      start: { x: x1, y },
      end: { x: x2, y },
      thickness: th,
      color,
    });
  const v = (x: number, y1: number, y2: number, th = SECTION_TH, color = blue) =>
    page.drawLine({
      start: { x, y: Math.min(y1, y2) },
      end: { x, y: Math.max(y1, y2) },
      thickness: th,
      color,
    });
  const fillBar = (x: number, y: number, width: number, height: number) => {
    if (!withFills) return;
    page.drawRectangle({
      x,
      y,
      width,
      height,
      color: blue,
      borderWidth: 0,
    });
  };

  // Outer frame.
  h(822, 20, 575);
  h(42, 20, 575);
  v(20, 42, 822);
  v(575, 42, 822);

  // Title bar (blue fill) under top edge.
  fillBar(20.5, 790, 554, 31.5);

  // Party | letterhead divider + chip / AGENT floors.
  v(300, 560, 790);
  h(790, 20, 575);
  h(755, 300, 575);
  h(698, 300, 575);
  // AGENT DETAILS blue chip (white label stamped separately).
  fillBar(
    FORMAT_122_AGENT_DETAILS_BAR.x,
    FORMAT_122_AGENT_DETAILS_BAR.y,
    FORMAT_122_AGENT_DETAILS_BAR.width,
    FORMAT_122_AGENT_DETAILS_BAR.height,
  );

  // Party floors (left).
  h(720, 20, 300);
  h(645, 20, 300);
  h(560, 20, 575);

  // Routing band.
  h(535, 20, 575);
  h(505, 20, 575);
  // Particulars header bar.
  fillBar(20.5, 492, 554, 13);
  h(492, 20, 575);

  // Cargo column Vs (particulars body 380→492).
  v(148, 380, 492);
  v(210, 380, 492);
  v(420, 380, 492);
  v(500, 380, 492);
  h(380, 20, 575);

  // DESCRIPTION OF GOODS band (black sub-grid from pin constructPath).
  h(332, 20, 575, 0.55, BLACK);
  fillBar(20.5, 317, 554, 15);
  h(317, 20, 575, 0.55, BLACK);
  h(300.5, 20, 575, 0.55, BLACK);
  v(300.5, 280, 317, 0.55, BLACK);
  h(280, 20, 575, 0.55, BLACK);

  // Freight / legal / signature.
  h(230, 20, 575);
  v(300, 42, 230);
  // Routing column splits (vessel | voyage | pre-carriage | receipt).
  v(148, 535, 560);
  v(280, 535, 560);
  v(420, 535, 560);
  // Port row splits.
  v(148, 505, 535);
  v(280, 505, 535);
  v(420, 505, 535);
}

function putLabel(
  page: PDFPage,
  fonts: FaceFonts,
  x: number,
  y: number,
  text: string,
  size = 6.5,
  color = FORMAT_122_BLUE,
  bold = false,
): void {
  const cleaned = String(text || '').trim();
  if (!cleaned) return;
  page.drawText(cleaned, {
    x,
    y,
    size,
    font: bold && fonts.latinBold ? fonts.latinBold : fonts.latin,
    color,
  });
}

/**
 * Repaint AGENT DETAILS blue chip + white label (survives letterhead/contact wipes
 * and late nick-restore that skips fills).
 */
export function paintHblDraftFormat122AgentDetailsBar(
  page: PDFPage,
  fonts: FaceFonts,
): void {
  const bar = FORMAT_122_AGENT_DETAILS_BAR;
  page.drawRectangle({
    x: bar.x,
    y: bar.y,
    width: bar.width,
    height: bar.height,
    color: FORMAT_122_BLUE,
    borderWidth: 0,
  });
  putLabel(page, fonts, 310, 688, 'AGENT DETAILS', 7, WHITE);
}

/**
 * Static form labels for vector page-1 (previously baked into form_background PNG).
 * Live values are stamped separately in boundChrome — do not put demo here.
 */
export function stampHblDraftFormat122StaticLabels(
  page: PDFPage,
  fonts: FaceFonts,
  faceCode: string | null | undefined,
): void {
  if (!isHblDraftFormat122Code(faceCode)) return;

  // Title bar (white on blue).
  putLabel(page, fonts, 28, 800, 'BILL OF LADING', 11, WHITE, true);
  putLabel(page, fonts, 500, 800, 'CREATED', 8, WHITE, false);

  // Party headers (small blue).
  putLabel(page, fonts, 24, 780, 'Shipper', 7);
  putLabel(page, fonts, 24, 710, 'Consignee', 7);
  putLabel(page, fonts, 24, 635, 'Notify Address', 7);

  // BL chips.
  putLabel(page, fonts, 304, 780, 'Bill / Lading Number', 6.5);
  putLabel(page, fonts, 470, 780, 'No of Original Bill of Lading', 6);

  // AGENT DETAILS label: stamped once via paintHblDraftFormat122AgentDetailsBar
  // after late nick-restore (avoids double extractable glyphs).

  // Routing headers near cell tops (H 560 / H 535) — keep clear of value wipes
  // that sit on baselines @538 / @509.5 (wipe must not nick these labels).
  putLabel(page, fonts, 24, 552, 'Vessel', 6);
  putLabel(page, fonts, 152, 552, 'Voyage', 6);
  putLabel(page, fonts, 284, 552, 'Pre-carriage by', 6);
  putLabel(page, fonts, 424, 552, 'Pier or Port of Receipt', 6);
  putLabel(page, fonts, 24, 525, 'Port of Loading', 6);
  putLabel(page, fonts, 152, 525, 'Port of Discharge', 6);
  putLabel(page, fonts, 284, 525, 'Place of Delivery', 6);
  putLabel(page, fonts, 424, 525, 'Country of Origin', 6);

  // Particulars header (white on blue bar).
  putLabel(
    page,
    fonts,
    24,
    495,
    'PARTICULARS FURNISHED BY THE SHIPPER',
    6.5,
    WHITE,
    true,
  );

  // Cargo column titles (under particulars bar / above values @452).
  putLabel(page, fonts, 24, 470, 'Container No. / Seal No.', 5.5);
  putLabel(page, fonts, 24, 462, 'Marks & Numbers', 5.5);
  putLabel(page, fonts, 152, 470, 'No. of packages', 5.5);
  putLabel(page, fonts, 214, 470, 'Kind of packages / description of goods', 5.5);
  putLabel(page, fonts, 424, 470, 'Gross Weight', 5.5);
  putLabel(page, fonts, 504, 470, 'Measurement', 5.5);

  // DESCRIPTION OF GOODS band.
  putLabel(page, fonts, 220, 320, 'DESCRIPTION OF GOODS', 7, WHITE, true);
  putLabel(page, fonts, 60, 305, 'MARKS & NUMBERS', 6, BLACK);
  putLabel(page, fonts, 340, 305, 'DESCRIPTION OF GOODS', 6, BLACK);

  // Freight / signature (left of V 300 / right legal).
  putLabel(page, fonts, 24, 218, 'Freight & Charges', 7);
  putLabel(page, fonts, 24, 130, 'Freight Payable at', 6.5);
  putLabel(page, fonts, 24, 95, 'Mode of Shipment', 6.5);
  putLabel(page, fonts, 304, 142, 'Place and date of issue :', 6.5);
  putLabel(page, fonts, 304, 95, 'Signed as Agents of the Carrier', 6.5);
  putLabel(page, fonts, 420, 55, 'Authorised Signatory', 7);
}
