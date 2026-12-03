/**
 * Pin rpm_ref_1291 mid-right "Received by the Carrier…" legal is ONE cell (right of
 * V 298.5, between H 191.5 and the place/date band H 68.5): size 7, baselines
 * ~178.8 → 85 @x≥304, ~9.4pt leading. The pin glyphs are kept as-is.
 *
 * This constant is the clip box used to recognise (and never skip / wipe) those glyphs.
 */
export const FORMAT_135_LEGAL_CLIP = {
  x: 304,
  /** First baseline (pin "Received by the Carrier…"). */
  topY: 180,
  /** Last baseline (pin "exchange for the Goods or delivery order."). */
  bottomY: 85,
  maxX: 574,
  size: 8,
};

/**
 * Lowest y any org letterhead wipe may reach DOWN to. Routing labels sit @567.5 and
 * the routing top rule H 576.5, so letterhead stays above this floor.
 */
export const FORMAT_135_LEGAL_CEILING = 580;

/** True for pin glyphs inside the Received legal cell (kept — never skipped / wiped). */
export function isFormat135LegalGlyph(x: number, y: number, size: number): boolean {
  return (
    x >= FORMAT_135_LEGAL_CLIP.x &&
    size <= FORMAT_135_LEGAL_CLIP.size &&
    y >= FORMAT_135_LEGAL_CLIP.bottomY - 1 &&
    y <= FORMAT_135_LEGAL_CLIP.topY
  );
}
