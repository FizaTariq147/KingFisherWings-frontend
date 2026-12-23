/**
 * Catalogue Proforma Invoice Report Format-1…17 (commercial-extra JSON shells).
 * Formats 2–17 share the same face as Format-1 — only Format-1 is listed.
 */

const PROFORMA_REPORT_FORMAT_RE =
  /^PROFORMA_INVOICE_REPORT_FORMAT_(\d+)(?:_|$)/i;

export function isProformaInvoiceReportFormatCode(code: string): boolean {
  return PROFORMA_REPORT_FORMAT_RE.test(code.trim());
}

export function parseProformaInvoiceReportFormatNumber(
  code: string,
): number | undefined {
  const m = code.trim().match(PROFORMA_REPORT_FORMAT_RE);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Format-1 and Format-2 are rows 25–26 of the official Invoice Formats section.
 * Formats 3–17 reuse that face and stay off the catalogue.
 */
export function shouldExposeProformaInvoiceReportFormatInCatalogue(
  code: string,
): boolean {
  const n = parseProformaInvoiceReportFormatNumber(code);
  if (n == null) return true;
  return n === 1 || n === 2;
}
