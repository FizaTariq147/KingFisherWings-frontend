import { describe, expect, it } from 'vitest';
import {
  JOB_HOUSE_RECORD_LIST_ALIAS_TARGET,
  isJobHouseRecordListDuplicateCatalogCode,
  resolveJobHouseRecordListCanonicalCode,
  shouldExposeJobHouseRecordListFaceInCatalogue,
} from './jobHouseRecordListDuplicateCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';
import { listOtherReportsFormats } from '../constants/otherReportsFormatCatalog';
import { isJobHousesRecordListCode } from './generateJobHousesRecordListPdf';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';

describe('jobHouseRecordListDuplicateCatalog', () => {
  it('hides Job House Record List Report Format-1 from the catalogue', () => {
    expect(isJobHouseRecordListDuplicateCatalogCode('JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1')).toBe(
      true,
    );
    expect(shouldExposeJobHouseRecordListFaceInCatalogue('JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1')).toBe(
      false,
    );
    expect(shouldExposeJobHouseRecordListFaceInCatalogue('JOB_HOUSE_RECORD_LIST_REPORT_FORMAT')).toBe(
      true,
    );
    expect(shouldExposeJobHouseRecordListFaceInCatalogue('JOB_HOUSES_RECORD_LIST_REPORT_FORMAT')).toBe(
      true,
    );

    const dashboard = new Set(
      listAllRegisteredFormatCatalogEntries().map((row) => row.code.toUpperCase()),
    );
    expect(dashboard.has('JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1')).toBe(false);

    const other = new Set(listOtherReportsFormats().map((row) => row.code.toUpperCase()));
    expect(other.has('JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1')).toBe(false);
  });

  it('maps Format-1 to the dedicated Job Houses list generator', () => {
    expect(resolveJobHouseRecordListCanonicalCode('JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1')).toBe(
      JOB_HOUSE_RECORD_LIST_ALIAS_TARGET,
    );
    expect(isJobHousesRecordListCode('JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1')).toBe(true);
  });
});
