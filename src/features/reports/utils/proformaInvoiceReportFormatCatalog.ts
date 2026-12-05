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
 * Formats 2–17 (Accounts Invoice S.No ~95–110) reuse Format-1.
 * Only Format-1 stays in the catalogue / dashboard.
 */
export function shouldExposeProformaInvoiceReportFormatInCatalogue(
  code: string,
): boolean {
  const n = parseProformaInvoiceReportFormatNumber(code);
  if (n == null) return true;
  return n === 1;
}
