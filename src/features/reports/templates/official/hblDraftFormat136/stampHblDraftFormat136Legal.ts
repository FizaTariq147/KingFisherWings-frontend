/**
 * Pin rpm_ref_1293 mid-right "Taken in charge in apparently good condition…" /
 * "One of the MTD (S) must be surrendered…" legal is ONE cell (right of V 299.5, between the
 * Registration row H 654.5 and the routing top H 576.5): size 6, baselines 647.6 → 585.5
 * @x≥303. The pin glyphs are kept as-is.
 *
 * This constant is the clip box used to recognise (and never skip / wipe) those glyphs.
 */
export const FORMAT_136_LEGAL_CLIP = {
  x: 303,
  /** First baseline (pin "Taken in charge…"). */
  topY: 650,
  /** Last baseline (pin "below one of which being accompolished…"). */
  bottomY: 583,
  maxX: 574,
  size: 6.5,
};

/**
 * Lowest y any org letterhead wipe may reach DOWN to. The Registration No. row sits @658.3
 * and the legal's first baseline @647.6, so letterhead stays above this ceiling.
 */
export const FORMAT_136_LEGAL_CEILING = 668;

/** True for pin glyphs inside the Taken-in-charge legal cell (kept — never skipped / wiped). */
export function isFormat136LegalGlyph(x: number, y: number, size: number): boolean {
  return (
    x >= FORMAT_136_LEGAL_CLIP.x &&
    size <= FORMAT_136_LEGAL_CLIP.size &&
    y >= FORMAT_136_LEGAL_CLIP.bottomY &&
    y <= FORMAT_136_LEGAL_CLIP.topY
  );
}
