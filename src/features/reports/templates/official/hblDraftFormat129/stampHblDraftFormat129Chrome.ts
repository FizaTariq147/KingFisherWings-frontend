import { degrees, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

/** Pin rpm_ref_1259 strokes are pure black (0,0,0) at 0.5pt. */
export const FORMAT_129_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1259 logo mark under the B/L chip (IMG cm @375×732 124.29×60).
 * Org issuer name + contact sit under it (pin FRESA DEMO @380.8,723.5).
 */
export const FORMAT_129_LOGO_BOX = {
  x: 375,
  y: 732,
  width: 124.3,
  height: 60,
};

/**
 * Nominal pin content box (595×842×1). The pin has NO continuous outer Vs and no
 * page-top / bottom frame — this only documents extents for wipes; it is never
 * stroked.
 */
export const FORMAT_129_OUTER = {
  left: 20,
  right: 575,
  top: 809.5,
  bottom: 20,
};

/**
 * The pin's only vector strokes (16 segments, 0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format129-1259/_pin-geom-p1.json.
 * Everything else on the pin (form_background IMG @39×46.38 525×742.62) is the
 * decorative DRAFT watermark, which is repainted as text, never as a PNG underlay.
 */
export const FORMAT_129_PIN_LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  // Title floor + B/L chip floor.
  [20, 809.5, 575, 809.5],
  [300, 793.5, 575, 793.5],
  // Party | logo+agent divider (Shipper → routing).
  [299.5, 810, 299.5, 578],
  // Consignee top (left column only) + Notify / Agent band floor.
  [20, 724.5, 300, 724.5],
  [20, 651.5, 575, 651.5],
  // Routing band: floor, row split, cargo header floor, vessel | originals divider.
  [20, 577.5, 575, 577.5],
  [20, 538.5, 575, 538.5],
  [368.5, 578, 368.5, 503],
  [20, 502.5, 575, 502.5],
  // Cargo header floor.
  [20, 478.5, 575, 478.5],
  // Totals / legal | signature band.
  [20, 269, 575, 269],
  [20, 258, 575, 258],
  [295, 246.5, 575, 246.5],
  [295.5, 258, 295.5, 20],
  // "By" signature underline + page floor.
  [313, 173, 505, 173],
  [20, 20, 575, 20],
];

/**
 * Restore the FORMAT_129 Combined Transport BILL OF LADING section grid after
 * logo / issuer / BL / party / legal wipes nick it. Geometry from the pin only —
 * never invent outer page Vs.
 */
export function strokeHblDraftFormat129SectionGrid(page: PDFPage): void {
  for (const [x1, y1, x2, y2] of FORMAT_129_PIN_LINES) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_129_INK,
    });
  }
}

/**
 * Pin diagonal "DRAFT" watermark (lives inside the decorative form_background
 * image). Repainted as light-grey vector text BEFORE any face text so it never
 * covers live values.
 */
export function paintHblDraftFormat129DraftWatermark(
  page: PDFPage,
  font: PDFFont | null | undefined,
): void {
  if (!font) return;
  const text = 'DRAFT';
  const size = 106;
  const angle = 39;
  const rad = (angle * Math.PI) / 180;
  const width = font.widthOfTextAtSize(text, size);
  const capHeight = size * 0.72;
  // Pin watermark centre ≈ (282, 378).
  const cx = 282;
  const cy = 378;
  const x = cx - ((width / 2) * Math.cos(rad) - (capHeight / 2) * Math.sin(rad));
  const y = cy - ((width / 2) * Math.sin(rad) + (capHeight / 2) * Math.cos(rad));
  page.drawText(text, {
    x,
    y,
    size,
    font,
    color: rgb(0.86, 0.86, 0.86),
    rotate: degrees(angle),
  });
}
