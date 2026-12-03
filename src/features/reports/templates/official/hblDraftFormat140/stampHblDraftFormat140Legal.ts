/**
 * Pin rpm_ref_1326 mid-right "RECEIVED by the CARRIER…" legal (size 6, x 301, baselines
 * 152.8 → 77.3) and the JURISDICTION AND LAW CLAUSE (size 9 / 7, x 303, baselines 60.4 → 30.8).
 * Both are static carrier legal and kept as-is. This constant is the clip box used to recognise
 * (and never skip / wipe) those glyphs.
 */
export const FORMAT_140_LEGAL_CLIP = {
  x: 300,
  topY: 155,
  bottomY: 20,
  maxX: 575,
  size: 9,
};

/** True for pin glyphs inside the right-column legal / jurisdiction cell (kept). */
export function isFormat140LegalGlyph(x: number, y: number, size: number): boolean {
  return (
    x >= FORMAT_140_LEGAL_CLIP.x &&
    size <= FORMAT_140_LEGAL_CLIP.size &&
    y >= FORMAT_140_LEGAL_CLIP.bottomY &&
    y <= FORMAT_140_LEGAL_CLIP.topY
  );
}
