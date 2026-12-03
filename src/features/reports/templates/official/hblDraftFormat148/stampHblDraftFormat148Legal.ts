/**
 * Pin rpm_ref_1361 mid-right RECEIVED legal (size 5, x≥301, baselines ~676.7→623.1) between
 * Consignee and Agent at Destination, plus the dense bottom fine-print band (size ~4.5,
 * x≈22, baselines ~112→25). Both are static carrier legal and must never be wiped.
 */
export function isFormat148LegalGlyph(x: number, y: number, size: number): boolean {
  // Mid-right RECEIVED / WITNESS band.
  if (x >= 300 && y >= 620 && y <= 682 && size >= 4.5 && size <= 6) return true;
  // Full-width bottom fine print (Libyan decree / Neither Carrier…).
  if (y >= 20 && y <= 115 && size <= 5) return true;
  return false;
}
