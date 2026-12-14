/**
 * Client JSON / official-sample PDF for catalogue Generate.
 *
 * Shared backend packs (one HAWB_FORM / HBL_FORM for many codes) make every
 * format look identical. Official Fresa sample PDFs are distinct per format —
 * prefer those whenever available.
 *
 * Disable all client fallback:
 *   VITE_REPORTS_CLIENT_LAYOUT_FALLBACK=false
 */
export function isClientLayoutFallbackEnabled(): boolean {
  const raw = String(import.meta.env.VITE_REPORTS_CLIENT_LAYOUT_FALLBACK ?? '')
    .trim()
    .toLowerCase();
  if (raw === '0' || raw === 'false' || raw === 'no') return false;
  return true;
}

/**
 * When to use client layout / official-sample PDF:
 * - Measured native faces → yes (even if pack is ready) so logo/company letterhead
 *   slots paint; shared Puppeteer packs blank the header and look identical
 * - Dedicated dynamic catalog faces → yes (even if pack is ready); shared packs
 *   (e.g. sea.arrival_notice) clip titles/labels and collapse distinct formats
 * - Pack ready + no measured/dedicated face → no (pack-only)
 * - Pack not ready + fallback enabled → yes
 */
export function allowClientLayoutGenerate(opts: {
  packReady: boolean;
  templateActive: boolean;
  entityBound?: boolean;
  /**
   * @deprecated Phase 3 — official Fresa samples are reference-browse only.
   * Kept for call-site compatibility; ignored for Generate eligibility.
   */
  hasOfficialSample?: boolean;
  /** Official measured face — client generate applies org chrome at pin slots. */
  measuredNative?: boolean;
  /** Dedicated pdf-lib face — must not fall through to shared Puppeteer pack. */
  dedicatedClientFace?: boolean;
}): boolean {
  if (!isClientLayoutFallbackEnabled()) return false;
  // Phase 3: do not treat Fresa sample availability as a Generate path.
  void opts.hasOfficialSample;
  if (opts.measuredNative || opts.dedicatedClientFace) return true;
  if (opts.packReady) return false;
  void opts.templateActive;
  void opts.entityBound;
  return true;
}
