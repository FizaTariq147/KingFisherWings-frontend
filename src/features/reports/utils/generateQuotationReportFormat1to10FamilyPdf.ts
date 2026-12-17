/**
 * Back-compat shim — Formats 1–10 are part of the 1–15 family with distinct faces.
 */
export {
  generateQuotationReportFormat1to10FamilyPdf,
  isQuotationReportFormat1to10Code,
  resolveQuotationReportFormat1to10Number,
  resolveQuotationReportFormat1to10Variant,
  type QuotationFormat1to10Variant,
} from './generateQuotationReportFormat1to15FamilyPdf';
