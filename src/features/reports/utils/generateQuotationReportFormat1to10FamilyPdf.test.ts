import { describe, expect, it } from 'vitest';
import {
  generateQuotationReportFormat1to10FamilyPdf,
  isQuotationReportFormat1to10Code,
  resolveQuotationReportFormat1to10Variant,
} from './generateQuotationReportFormat1to10FamilyPdf';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';

describe('generateQuotationReportFormat1to10FamilyPdf (shim)', () => {
  it('still gates Formats 1–10 and prefers dedicated pack', () => {
    expect(isQuotationReportFormat1to10Code('QUOTATION_REPORT_FORMAT_1')).toBe(true);
    expect(isQuotationReportFormat1to10Code('QUOTATION_REPORT_FORMAT_11')).toBe(false);
    expect(resolveQuotationReportFormat1to10Variant('QUOTATION_REPORT_FORMAT_3')).toBe('air');
    expect(resolveQuotationReportFormat1to10Variant('QUOTATION_REPORT_FORMAT_8')).toBe('margin');
    expect(prefersDedicatedClientPdfOverPack('QUOTATION_REPORT_FORMAT_5')).toBe(true);
  });

  it('returns null for Format-11+ via 1–10 shim', async () => {
    expect(await generateQuotationReportFormat1to10FamilyPdf('QUOTATION_REPORT_FORMAT_11', {})).toBeNull();
  });
});
