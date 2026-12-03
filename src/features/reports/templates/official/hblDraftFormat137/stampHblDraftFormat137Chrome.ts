import { rgb, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1317 strokes are pure black (0,0,0) at 0.5pt. */
export const FORMAT_137_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1317 logo image (img_p0_1 @31×767 93.21×45): the Fresa sail, top-left ABOVE the
 * Shipper cell (H 757.5). The org company / hub / TEL+EMAIL stack lives in the FOR DELIVERY
 * PLEASE APPLY TO cell (right of V 300.5), NOT under the logo.
 */
export const FORMAT_137_LOGO_BOX = {
  x: 31,
  y: 767,
  width: 93,
  height: 45,
};

/**
 * Org chrome baselines in the FOR DELIVERY cell (company, hub, TEL+EMAIL). Stay ABOVE the
 * routing top H 520.5 — letterhead wipe bottom >= 525, left >= 301 (V 300.5).
 */
export const FORMAT_137_LETTERHEAD_BASELINES = [574.5, 565, 556] as const;
export const FORMAT_137_LETTERHEAD_FLOOR = 525;

type Line = readonly [number, number, number, number];

/**
 * The pin's 26 page-1 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format137-1317/_pin-geom-p1.json.
 */
export const FORMAT_137_PIN_LINES: ReadonlyArray<Line> = [
  [24, 520.5, 573, 520.5],
  [300.5, 758, 300.5, 441],
  [24, 674.5, 573, 674.5],
  [24, 596.5, 573, 596.5],
  [24, 493.5, 573, 493.5],
  [24, 466.5, 573, 466.5],
  [303, 731.5, 573, 731.5],
  [163.5, 521, 163.5, 441],
  [446.5, 757, 446.5, 732],
  [24, 757.5, 573, 757.5],
  [307, 625.5, 574, 625.5],
  [23, 441, 573, 441],
  [23, 429, 573, 429],
  [33, 174.5, 573, 174.5],
  [255.5, 174, 255.5, 81],
  [33, 160.5, 572, 160.5],
  [33, 80.5, 573, 80.5],
  [360, 62.5, 573, 62.5],
  [154.5, 174, 154.5, 81],
  [360.5, 174, 360.5, 81],
  [464.5, 174, 464.5, 81],
  [360.5, 80, 360.5, 63],
  [464.5, 80, 464.5, 63],
  [378, 36.5, 469, 36.5],
  [486, 36.5, 571, 36.5],
  [32, 203.5, 569, 203.5],
];

/** Pin "For notification purpose" @209,219.7 size 10 is red RGB(209,8,4); face runs carry no colour. */
export const FORMAT_137_NOTICE_RGB = { r: 209 / 255, g: 8 / 255, b: 4 / 255 } as const;

export function isFormat137NoticeGlyph(x: number, y: number, text: string): boolean {
  return (
    /^For notification purpose$/i.test(String(text || '').trim()) &&
    x >= 200 &&
    x <= 220 &&
    y >= 215 &&
    y <= 225
  );
}

/**
 * Restore the FORMAT_137 section grid after logo / letterhead / signature / B/L wipes nick it.
 * Geometry from the pin only (the pin has NO outer page box).
 */
export function strokeHblDraftFormat137SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_137_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_137_INK,
    });
  }
}
