/**
 * Keep pin glyphs: FIATA footer clauses (Taken in charge…), declaration labels, and the
 * vertical FIATA copyright runs. Never wiped or restamped.
 */
export function isFormat146LegalGlyph(x: number, y: number, size: number): boolean {
  // Standard conditions / Taken in charge band (size ~7, above H 159).
  if (y >= 165 && y <= 220 && size >= 6 && size <= 8) return true;
  // Declaration of interest / Declared value labels (~272–299).
  if (y >= 265 && y <= 305 && size >= 7) return true;
  // Vertical FIATA copyright (size ~0 extractable runs along left margin).
  if (x < 35 && y >= 20 && y <= 220) return true;
  return false;
}
