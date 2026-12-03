/** Keep pin legal / declaration glyphs on page 1 (never wiped). */
export function isFormat147LegalGlyph(x: number, y: number, size: number): boolean {
  // Taken in charge / Witness / Cargo Insurance band.
  if (y >= 75 && y <= 150 && size >= 6.5 && size <= 7.5 && x < 400) return true;
  // Declaration of interest / Declared value labels.
  if (y >= 40 && y <= 60 && size >= 6.5) return true;
  return false;
}
