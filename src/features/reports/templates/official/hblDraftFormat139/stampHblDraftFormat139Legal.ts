/**
 * Pin rpm_ref_1324 mid-right "Taken in charge in apparently good condition…" /
 * "One of the MTD(s) must be surrendered…" legal is ONE cell (right of V 299.5, between the
 * FMC row and the routing top H 576.5): size 6, baselines 637.6 → 579.1 @x≥302. The pin glyphs
 * are kept as-is.
 *
 * This constant is the clip box used to recognise (and never skip / wipe) those glyphs.
 */
export const FORMAT_139_LEGAL_CLIP = {
  x: 301,
  /** First baseline (pin "Taken in charge…"). */
  topY: 640,
  /** Last baseline (pin "one of which being accomplished the other(s)"). */
  bottomY: 575,
  maxX: 574,
  size: 6.5,
};

/**
 * Lowest y any org letterhead wipe may reach DOWN to. The MTO / FMC rows sit @662 / @649 and
 * the legal's first baseline @637.6, so letterhead stays above this ceiling.
 */
export const FORMAT_139_LEGAL_CEILING = 645;

/** True for pin glyphs inside the Taken-in-charge legal cell (kept — never skipped / wiped). */
export function isFormat139LegalGlyph(x: number, y: number, size: number): boolean {
  return (
    x >= FORMAT_139_LEGAL_CLIP.x &&
    size <= FORMAT_139_LEGAL_CLIP.size &&
    y >= FORMAT_139_LEGAL_CLIP.bottomY &&
    y <= FORMAT_139_LEGAL_CLIP.topY
  );
}