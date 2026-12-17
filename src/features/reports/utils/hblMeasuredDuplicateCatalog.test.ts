import { describe, expect, it } from 'vitest';
import {
  isHblMeasuredDuplicateCatalogCode,
  shouldExposeHblMeasuredFaceInCatalogue,
} from './hblMeasuredDuplicateCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';
import { listHblFormats } from '../constants/hblFormatCatalog';

describe('hblMeasuredDuplicateCatalog', () => {
  it('hides FG HBL FORMAT10 RPM REF 472 from catalogue', () => {
    expect(isHblMeasuredDuplicateCatalogCode('FG_HBL_FORMAT10_RPM_REF_472')).toBe(true);
    expect(shouldExposeHblMeasuredFaceInCatalogue('FG_HBL_FORMAT10_RPM_REF_472')).toBe(false);
    expect(shouldExposeHblMeasuredFaceInCatalogue('fg_hbl_format10_rpm_ref_472')).toBe(false);
  });

  it('keeps canonical Jasper 10 / Magiclogisys / Format 1 exposed', () => {
    expect(shouldExposeHblMeasuredFaceInCatalogue('FG_HBL_FORMAT_10')).toBe(true);
    expect(shouldExposeHblMeasuredFaceInCatalogue('FG_HBL_MAGICLOGISYS')).toBe(true);
    expect(shouldExposeHblMeasuredFaceInCatalogue('FG_HBL_FORMAT_1')).toBe(true);
    expect(shouldExposeHblMeasuredFaceInCatalogue('FG_HBL_HKG')).toBe(true);
  });

  it('does not list FG_HBL_FORMAT10_RPM_REF_472 in registered catalogue entries', () => {
    const codes = new Set(
      listAllRegisteredFormatCatalogEntries().map((row) => row.code.toUpperCase()),
    );
    expect(codes.has('FG_HBL_FORMAT10_RPM_REF_472')).toBe(false);
    expect(codes.has('FG_HBL_FORMAT_10')).toBe(true);
  });

  it('does not list FG_HBL_FORMAT10_RPM_REF_472 in listHblFormats', () => {
    const codes = new Set(listHblFormats().map((row) => row.code.toUpperCase()));
    expect(codes.has('FG_HBL_FORMAT10_RPM_REF_472')).toBe(false);
  });
});
