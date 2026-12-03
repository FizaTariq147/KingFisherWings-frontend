/**
 * Keep pin glyphs: left NOTE / LAW AND JURISDICTION / Excess Value body, and the right-column
 * RECEIVED / WITNESS legal (size ~6). Never wiped or restamped.
 */
export const FORMAT_145_LEGAL_CLIP = {
  left: 20,
  right: 575,
  top: 185,
  bottom: 20,
};

export function isFormat145LegalGlyph(x: number, y: number, size: number): boolean {
  // Right-column RECEIVED… / WITNESS terms (size ~6, below H 184.5).
  if (x >= 300 && y >= 95 && y <= 185 && size <= 6.5) return true;
  // Left NOTE / LAW body (size 6) and Excess Value line (size 8 @83.5).
  if (x < 298 && y >= 95 && y <= 185 && size <= 6.5) return true;
  if (x < 298 && y >= 80 && y <= 90 && size >= 7) return true;
  return false;
}
