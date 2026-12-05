import { describe, expect, it } from 'vitest';
import {
  parseMawbDraftReportFormatNumber,
  shouldExposeMawbDraftReportFormatInCatalogue,
} from './mawbDraftReportFormatCatalog';
import { listSeaDocsExtraFormats } from '../constants/seaDocsExtraFormatCatalog';
import { listOtherReportsFormats } from '../constants/otherReportsFormatCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';

describe('mawbDraftReportFormatCatalog', () => {
  it('parses base as Format-1 and numbered Format-2…16', () => {
    expect(parseMawbDraftReportFormatNumber('MAWB_DRAFT_REPORT_FORMAT')).toBe(1);
    expect(parseMawbDraftReportFormatNumber('MAWB_DRAFT_REPORT_FORMAT_2')).toBe(2);
    expect(parseMawbDraftReportFormatNumber('MAWB_DRAFT_REPORT_FORMAT_16')).toBe(16);
    expect(parseMawbDraftReportFormatNumber('HAWB_DRAFT_REPORT_FORMAT_2')).toBeUndefined();
  });

  it('exposes only Format-1 in catalogue (2–16 are duplicate faces)', () => {
    expect(shouldExposeMawbDraftReportFormatInCatalogue('MAWB_DRAFT_REPORT_FORMAT')).toBe(
      true,
    );
    expect(shouldExposeMawbDraftReportFormatInCatalogue('MAWB_DRAFT_REPORT_FORMAT_2')).toBe(
      false,
    );
    expect(shouldExposeMawbDraftReportFormatInCatalogue('MAWB_DRAFT_REPORT_FORMAT_16')).toBe(
      false,
    );

    const seaListed = listSeaDocsExtraFormats().filter((r) =>
      /^MAWB_DRAFT_REPORT_FORMAT/i.test(r.code),
    );
    expect(seaListed.map((r) => r.code)).toEqual([]);

    const otherListed = listOtherReportsFormats().filter((r) =>
      /^MAWB_DRAFT_REPORT_FORMAT/i.test(r.code),
    );
    expect(otherListed.map((r) => r.code)).toEqual(['MAWB_DRAFT_REPORT_FORMAT']);

    const dashboard = listAllRegisteredFormatCatalogEntries().filter((r) =>
      /^MAWB_DRAFT_REPORT_FORMAT/i.test(r.code),
    );
    expect(dashboard.map((r) => r.code)).toEqual(['MAWB_DRAFT_REPORT_FORMAT']);
  });
});
