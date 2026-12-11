import { describe, expect, it } from 'vitest';
import {
  parseCargoManifestReportFormatNumber,
  shouldExposeCargoManifestReportFormatInCatalogue,
} from './cargoManifestReportFormatCatalog';
import { listSeaDocsExtraFormats } from '../constants/seaDocsExtraFormatCatalog';
import { listOtherReportsFormats } from '../constants/otherReportsFormatCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';

describe('cargoManifestReportFormatCatalog', () => {
  it('parses base as Format-1 and numbered Format-2…21', () => {
    expect(parseCargoManifestReportFormatNumber('CARGO_MANIFEST_REPORT_FORMAT')).toBe(1);
    expect(parseCargoManifestReportFormatNumber('CARGO_MANIFEST_REPORT_FORMAT_2')).toBe(2);
    expect(parseCargoManifestReportFormatNumber('CARGO_MANIFEST_REPORT_FORMAT_21')).toBe(21);
    expect(parseCargoManifestReportFormatNumber('IMPORT_CARGO_MANIFEST_REPORT_FORMAT')).toBe(
      undefined,
    );
  });

  it('exposes only the base Cargo Manifest in catalogue (2–21 removed)', () => {
    expect(shouldExposeCargoManifestReportFormatInCatalogue('CARGO_MANIFEST_REPORT_FORMAT')).toBe(
      true,
    );
    expect(
      shouldExposeCargoManifestReportFormatInCatalogue('CARGO_MANIFEST_REPORT_FORMAT_2'),
    ).toBe(false);
    expect(
      shouldExposeCargoManifestReportFormatInCatalogue('CARGO_MANIFEST_REPORT_FORMAT_21'),
    ).toBe(false);
    expect(
      shouldExposeCargoManifestReportFormatInCatalogue('IMPORT_CARGO_MANIFEST_REPORT_FORMAT'),
    ).toBe(true);

    const seaListed = listSeaDocsExtraFormats().filter((r) =>
      /^CARGO_MANIFEST_REPORT_FORMAT(_\d+)?$/i.test(r.code),
    );
    expect(seaListed.map((r) => r.code)).toEqual([]);

    const otherListed = listOtherReportsFormats().filter((r) =>
      /^CARGO_MANIFEST_REPORT_FORMAT(_\d+)?$/i.test(r.code),
    );
    expect(otherListed.map((r) => r.code)).toEqual(['CARGO_MANIFEST_REPORT_FORMAT']);

    const dashboard = listAllRegisteredFormatCatalogEntries().filter((r) =>
      /^CARGO_MANIFEST_REPORT_FORMAT(_\d+)?$/i.test(r.code),
    );
    expect(dashboard.map((r) => r.code)).toEqual(['CARGO_MANIFEST_REPORT_FORMAT']);
  });
});
