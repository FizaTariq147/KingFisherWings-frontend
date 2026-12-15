import { describe, expect, it } from 'vitest';
import {
  isSeaDocsExtraDuplicateCode,
  shouldExposeSeaDocsExtraFaceInCatalogue,
} from './seaDocsExtraDuplicateCatalog';
import { listSeaDocsExtraFormats } from '../constants/seaDocsExtraFormatCatalog';

const HIDDEN_DO = [
  'DELIVERY_ORDER_REPORT_FORMAT_2',
  'DELIVERY_ORDER_REPORT_FORMAT_4',
  'DELIVERY_ORDER_REPORT_FORMAT_5',
  'DELIVERY_ORDER_REPORT_FORMAT_6',
  'DELIVERY_ORDER_REPORT_FORMAT_7',
  'DELIVERY_ORDER_REPORT_FORMAT_11',
  'DELIVERY_ORDER_REPORT_FORMAT_12',
] as const;

describe('seaDocsExtraDuplicateCatalog', () => {
  it('hides stray Delivery Order shells in sea_docs extra', () => {
    for (const code of HIDDEN_DO) {
      expect(isSeaDocsExtraDuplicateCode(code)).toBe(true);
      expect(shouldExposeSeaDocsExtraFaceInCatalogue(code)).toBe(false);
    }
    expect(shouldExposeSeaDocsExtraFaceInCatalogue('JOB_HOUSES_RECORD_LIST_REPORT_FORMAT')).toBe(
      true,
    );
    expect(isSeaDocsExtraDuplicateCode('DELIVERY_ORDER_REPORT_FORMAT_17')).toBe(false);
  });

  it('lists only Job Houses among former sea_extra DO stray set', () => {
    const codes = new Set(listSeaDocsExtraFormats().map((r) => r.code.toUpperCase()));
    for (const code of HIDDEN_DO) {
      expect(codes.has(code)).toBe(false);
    }
    expect(codes.has('JOB_HOUSES_RECORD_LIST_REPORT_FORMAT')).toBe(true);

    const listedFromSet = [...HIDDEN_DO, 'JOB_HOUSES_RECORD_LIST_REPORT_FORMAT'].filter((c) =>
      codes.has(c),
    );
    expect(listedFromSet).toEqual(['JOB_HOUSES_RECORD_LIST_REPORT_FORMAT']);
  });
});