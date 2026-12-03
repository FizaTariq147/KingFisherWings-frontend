/**
 * Pin rpm_ref_1327 dense mid-right carrier legal (size 3.6, x 300, baselines 163.2 → 48.6).
 * Static carrier legal — kept as-is. This constant is the clip box used to recognise (and never
 * skip / wipe) those glyphs.
 */
export const FORMAT_141_LEGAL_CLIP = {
  x: 298,
  topY: 170,
  bottomY: 45,
  maxX: 575,
  size: 4,
};

/** True for pin glyphs inside the right-column dense legal cell (kept). */
export function isFormat141LegalGlyph(x: number, y: number, size: number): boolean {
  return (
    x >= FORMAT_141_LEGAL_CLIP.x &&
    size <= FORMAT_141_LEGAL_CLIP.size &&
    y >= FORMAT_141_LEGAL_CLIP.bottomY &&
    y <= FORMAT_141_LEGAL_CLIP.topY
  );
}
