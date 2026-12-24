import { describe, expect, it } from 'vitest';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';
import { isJobHousesRecordListCode } from './generateJobHousesRecordListPdf';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import { catalogueFaceFor } from '../catalogue/generateCatalogueFacePdf';

const FORMAT_1 = 'JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1';

describe('Job House Record List Report Format-1', () => {
  it('is listed once: the document Fresa publishes under this name is an air waybill of its own', () => {
    const codes = listAllRegisteredFormatCatalogEntries().map((row) => row.code.toUpperCase());
    expect(codes.filter((c) => c === FORMAT_1)).toHaveLength(1);
    expect(codes).toContain('JOB_HOUSE_RECORD_LIST_REPORT_FORMAT');
    expect(codes).toContain('JOB_HOUSES_RECORD_LIST_REPORT_FORMAT');
  });

  it('prints its own layout, not the house record list', () => {
    expect(catalogueFaceFor(FORMAT_1)).toBe(FORMAT_1);
    expect(isJobHousesRecordListCode(FORMAT_1)).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FORMAT_1)).toBe(true);
  });
});
