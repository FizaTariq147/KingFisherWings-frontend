/**
 * Right-column carriage terms (pin size 6 @302, baselines ~202.6→114.2) and the left SHIPPERS
 * LOAD disclaimer (@24,198.4 / @24,187.7 size 8). Kept as pin glyphs — never wiped or restamped.
 */
export const FORMAT_144_LEGAL_CLIP = {
  left: 22,
  right: 575,
  top: 210,
  bottom: 100,
};

export function isFormat144LegalGlyph(x: number, y: number, size: number): boolean {
  // Right-column Received… terms (size ~6).
  if (x >= 300 && y >= 110 && y <= 210 && size <= 6.5) return true;
  // Left SHIPPERS LOAD / STOW disclaimer (size 8).
  if (x < 298 && y >= 180 && y <= 205 && size >= 7) return true;
  return false;
}
