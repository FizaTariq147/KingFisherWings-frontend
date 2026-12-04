/**
 * Pin rpm_ref_1365 mid-right "Taken in charge…" legal (size 7, x≥305, baselines ~625.5→513)
 * between logo floor H 633.5 and routing, plus bottom fine-print / APPLICABLE note.
 * Static carrier legal — never wiped.
 */
export function isFormat149LegalGlyph(x: number, y: number, size: number): boolean {
  // Mid-right Taken-in-charge / Freight legal band.
  if (x >= 300 && y >= 510 && y <= 630 && size >= 6.5 && size <= 7.5) return true;
  // Bottom weight note + APPLICABLE footnote.
  if (y >= 20 && y <= 55 && size >= 7.5 && size <= 8.5) return true;
  return false;
}
