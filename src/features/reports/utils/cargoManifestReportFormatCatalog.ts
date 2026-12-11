/**
 * Catalogue Cargo Manifest Report Format / Format-2…21.
 * Numbered Format-2…21 are removed from the catalogue; only the base
 * `CARGO_MANIFEST_REPORT_FORMAT` (and unrelated codes like Import Cargo Manifest)
 * stay listed.
 */

const CARGO_MANIFEST_BASE = /^CARGO_MANIFEST_REPORT_FORMAT$/i;
const CARGO_MANIFEST_NUMBERED = /^CARGO_MANIFEST_REPORT_FORMAT_(\d+)$/i;

export function isCargoManifestReportFormatCode(code: string): boolean {
  const needle = code.trim();
  return CARGO_MANIFEST_BASE.test(needle) || CARGO_MANIFEST_NUMBERED.test(needle);
}

/** Base `CARGO_MANIFEST_REPORT_FORMAT` → 1; `…_FORMAT_N` → N. */
export function parseCargoManifestReportFormatNumber(code: string): number | undefined {
  const needle = code.trim();
  if (CARGO_MANIFEST_BASE.test(needle)) return 1;
  const m = needle.match(CARGO_MANIFEST_NUMBERED);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Formats 2–21 are removed from the catalogue / dashboard.
 * Only the base `CARGO_MANIFEST_REPORT_FORMAT` remains.
 */
export function shouldExposeCargoManifestReportFormatInCatalogue(code: string): boolean {
  const n = parseCargoManifestReportFormatNumber(code);
  if (n == null) return true;
  return n === 1;
}
