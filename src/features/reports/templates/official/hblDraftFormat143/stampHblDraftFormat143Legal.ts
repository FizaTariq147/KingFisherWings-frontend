/**
 * Pin rpm_ref_1341 RECEIVED legal: ten size-5 baselines @x 22 (92.7 … 32.4) in the bottom-left
 * cell (left of V 298.5, between H 99.5 and H 21), plus "(Terms of Bill of Lading continued on
 * the back hereof)" @22,23.7. Static carrier legal — KEPT as pin glyphs (every run is under the
 * 120-glyph extractor cap, so the face draws it verbatim). This box is only used to recognise
 * those glyphs so they are never treated as a demo value.
 */
export const FORMAT_143_LEGAL_CLIP = {
  x: 20,
  maxX: 298,
  topY: 95,
  bottomY: 22,
  size: 5,
};

/** True for pin glyphs inside the RECEIVED legal block (kept). */
export function isFormat143LegalGlyph(x: number, y: number, size: number): boolean {
  return (
    x >= FORMAT_143_LEGAL_CLIP.x &&
    x < FORMAT_143_LEGAL_CLIP.maxX &&
    size <= FORMAT_143_LEGAL_CLIP.size &&
    y >= FORMAT_143_LEGAL_CLIP.bottomY &&
    y <= FORMAT_143_LEGAL_CLIP.topY
  );
}
