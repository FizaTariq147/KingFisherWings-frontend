import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1287 strokes are pure black (0,0,0) at 0.5pt. */
export const FORMAT_134_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1287 logo image (cm @302×649.17 271×130.83). The Fresa sail + "FRESA
 * DEMO" live INSIDE that image; the Head Office address text is drawn on top of its
 * lower, transparent margin (y 646→696). Org logo takes the TOP of the pin box
 * (same left / right / top, so the mark stays in the pin position and width) and
 * leaves the lower band free for the org name + address stack — otherwise a square
 * org logo, centered in the full 131pt box, would sit under the letterhead text.
 */
export const FORMAT_134_PIN_LOGO_IMAGE = {
  x: 302,
  y: 649.17,
  width: 271,
  height: 130.83,
};

export const FORMAT_134_LOGO_BOX = {
  x: 302,
  y: 698,
  width: 271,
  height: 82,
};

/**
 * Pin letterhead stack (Head Office / Singapore / Tel.No face glyphs, size 10,
 * centred on x≈437, baselines 686.3 / 672.9 / 659.5 / 646.1). Replaced by the org
 * name + hub / TEL / EMAIL.
 */
export const FORMAT_134_LETTERHEAD_BASELINES = [686.3, 672.9, 659.5, 646.1] as const;

/**
 * Pin title "COMBINED TRANSPORT BILL OF LADING" @178.1,808.2 size 12 is RED (#de0804).
 * The measured face carries no per-run colour, so the face loop paints this one run
 * with the pin colour (the glyph itself is the pin glyph — never skipped / restamped).
 */
export const FORMAT_134_TITLE_RGB = { r: 222 / 255, g: 8 / 255, b: 4 / 255 };

export function isFormat134TitleGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  return (
    size >= 11 &&
    y >= 804 &&
    x >= 170 &&
    x <= 190 &&
    /^COMBINED TRANSPORT BILL OF LADING$/i.test(String(text || '').trim())
  );
}

/**
 * The pin's 26 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format134-1287/_face134.json.
 */
export const FORMAT_134_PIN_LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  // Outer page box.
  [19.8, 822, 575.3, 822],
  [20, 822.3, 20, 20.8],
  [19.8, 21, 575.3, 21],
  [575, 822.3, 575, 20.8],
  // Title floor.
  [20, 800.5, 575, 800.5],
  // Shipper | Consignee floor, Consignee | Notify floor, Notify | routing floor.
  [20, 719.5, 300, 719.5],
  [20, 635.5, 299, 635.5],
  [20, 555.5, 575, 555.5],
  // Party | logo+legal divider.
  [299.5, 800, 299.5, 487],
  // Routing bands.
  [20, 532.5, 299, 532.5],
  [20, 509.5, 575, 509.5],
  [159.5, 555, 159.5, 487],
  [439.5, 509, 439.5, 487],
  // Cargo header.
  [20, 487.5, 575, 487.5],
  [20, 463.5, 575, 463.5],
  [100, 487, 100, 463],
  [190, 487, 190, 463],
  [430, 487, 430, 463],
  [501, 487, 501, 463],
  // Legal | issue band.
  [20, 174.5, 575, 174.5],
  [298, 163.5, 575, 163.5],
  [297.5, 174, 297.5, 57],
  [20, 57, 575, 57],
  [20, 32, 575, 32],
  // Place-of-issue underline + By underline.
  [368, 98.5, 497, 98.5],
  [318, 64.5, 458, 64.5],
];

/**
 * Restore the FORMAT_134 COMBINED TRANSPORT BILL OF LADING section grid after
 * logo / letterhead / value wipes nick it. Geometry from the pin only.
 */
export function strokeHblDraftFormat134SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_134_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_134_INK,
    });
  }
}
