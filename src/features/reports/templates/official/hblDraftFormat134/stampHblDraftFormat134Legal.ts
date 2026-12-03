/**
 * Pin rpm_ref_1287 mid-right RECEIVED legal is ONE cell (right of V 299.5, between the
 * letterhead / logo band and H 555.5): 9 lines @302, 8.1pt leading, size 6, baselines
 * 628.6 → 564.3, widest line 271.3pt (ends x≈573.3 — inside the page box V 575).
 *
 * The pin glyphs are kept as-is (Arimo is metric-compatible with the pin's Arial, so
 * nothing spills). This constant is the clip box: the org letterhead stack and logo
 * wipes stay ABOVE `topY + size` so they can never destroy the legal.
 */
export const FORMAT_134_LEGAL_CLIP = {
  x: 301,
  /** First baseline (pin "RECEIVED By the Carrier…"). */
  topY: 628.6,
  /** Last baseline (pin "Lading must be surrendered…"). */
  bottomY: 564.3,
  /** Right edge — stay inside the outer page V 575. */
  maxX: 574,
  size: 6,
};

/** Highest y any org letterhead wipe may reach DOWN to (cap height above the legal). */
export const FORMAT_134_LEGAL_CEILING =
  FORMAT_134_LEGAL_CLIP.topY + FORMAT_134_LEGAL_CLIP.size + 1;

/** True for pin glyphs inside the RECEIVED legal cell (kept — never skipped / wiped). */
export function isFormat134LegalGlyph(x: number, y: number, size: number): boolean {
  return (
    x >= FORMAT_134_LEGAL_CLIP.x &&
    size <= 6.5 &&
    y >= FORMAT_134_LEGAL_CLIP.bottomY - 1 &&
    y <= FORMAT_134_LEGAL_CLIP.topY + 1
  );
}
