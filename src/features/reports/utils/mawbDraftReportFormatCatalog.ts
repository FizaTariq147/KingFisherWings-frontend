/**
 * Catalogue MAWB Draft Report Format / Format-2…16.
 * Numbered Format-2…16 reuse the same draft face — only the base Format-1 is listed.
 */

const MAWB_DRAFT_BASE = /^MAWB_DRAFT_REPORT_FORMAT$/i;
const MAWB_DRAFT_NUMBERED = /^MAWB_DRAFT_REPORT_FORMAT_(\d+)$/i;

export function isMawbDraftReportFormatCode(code: string): boolean {
  const needle = code.trim();
  return MAWB_DRAFT_BASE.test(needle) || MAWB_DRAFT_NUMBERED.test(needle);
}

/** Base `MAWB_DRAFT_REPORT_FORMAT` → 1; `…_FORMAT_N` → N. */
export function parseMawbDraftReportFormatNumber(code: string): number | undefined {
  const needle = code.trim();
  if (MAWB_DRAFT_BASE.test(needle)) return 1;
  const m = needle.match(MAWB_DRAFT_NUMBERED);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Formats 2–16 (Other Reports S.No ~95–109) look the same as Format-1.
 * Only Format-1 (`MAWB_DRAFT_REPORT_FORMAT`) stays in the catalogue / dashboard.
 */
export function shouldExposeMawbDraftReportFormatInCatalogue(code: string): boolean {
  const n = parseMawbDraftReportFormatNumber(code);
  if (n == null) return true;
  return n === 1;
}
