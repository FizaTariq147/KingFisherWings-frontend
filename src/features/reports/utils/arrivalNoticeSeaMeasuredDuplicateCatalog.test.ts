import { describe, expect, it } from 'vitest';
import {
  isArrivalNoticeSeaMeasuredDuplicateCode,
  shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue,
} from './arrivalNoticeSeaMeasuredDuplicateCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';

describe('arrivalNoticeSeaMeasuredDuplicateCatalog', () => {
  it('hides repetitive SEA RPM REF measured faces including FCL/LCL Vietnam', () => {
    expect(
      isArrivalNoticeSeaMeasuredDuplicateCode(
        'CARGO_ARRIVAL_NOTICE_SEA_FORMAT1_RPM_REF_446',
      ),
    ).toBe(true);
    expect(
      isArrivalNoticeSeaMeasuredDuplicateCode(
        'CARGO_ARRIVAL_NOTICE_SEA_FORMAT2_RPM_REF_592',
      ),
    ).toBe(true);
    expect(
      isArrivalNoticeSeaMeasuredDuplicateCode('CARGO_ARRIVAL_NOTICE_SEA_RPM_REF_27'),
    ).toBe(true);
    expect(
      isArrivalNoticeSeaMeasuredDuplicateCode(
        'SEA_ARRIVAL_NOTICE_FCL_VIETNAM_RPM_REF_420',
      ),
    ).toBe(true);
    expect(
      isArrivalNoticeSeaMeasuredDuplicateCode(
        'SEA_ARRIVAL_NOTICE_LCL_VIETNAM_RPM_REF_422',
      ),
    ).toBe(true);
    expect(
      shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue(
        'CARGO_ARRIVAL_NOTICE_SEA_FORMAT1_RPM_REF_446',
      ),
    ).toBe(false);
    expect(
      shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue(
        'SEA_ARRIVAL_NOTICE_FCL_VIETNAM_RPM_REF_420',
      ),
    ).toBe(false);
    expect(
      shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue(
        'SEA_ARRIVAL_NOTICE_LCL_VIETNAM_RPM_REF_422',
      ),
    ).toBe(false);
    expect(
      shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue(
        'CARGO_ARRIVAL_NOTICE_SEA_FORMAT_1',
      ),
    ).toBe(true);
  });

  it('does not list the RPM REF duplicate codes on the dashboard catalogue', () => {
    const codes = new Set(
      listAllRegisteredFormatCatalogEntries().map((row) => row.code.toUpperCase()),
    );
    expect(codes.has('CARGO_ARRIVAL_NOTICE_SEA_FORMAT1_RPM_REF_446')).toBe(false);
    expect(codes.has('CARGO_ARRIVAL_NOTICE_SEA_FORMAT2_RPM_REF_592')).toBe(false);
    expect(codes.has('CARGO_ARRIVAL_NOTICE_SEA_RPM_REF_27')).toBe(false);
    expect(codes.has('SEA_ARRIVAL_NOTICE_FCL_VIETNAM_RPM_REF_420')).toBe(false);
    expect(codes.has('SEA_ARRIVAL_NOTICE_LCL_VIETNAM_RPM_REF_422')).toBe(false);
    expect(codes.has('CARGO_ARRIVAL_NOTICE_SEA_FORMAT_1')).toBe(true);
    expect(codes.has('CARGO_ARRIVAL_NOTICE_SEA_FORMAT_2')).toBe(true);
    expect(codes.has('ARRIVAL_NOTICE_REPORT_FORMAT_10_SEA_ARRIVAL_NOTICE_FCL_VIETNAM')).toBe(
      true,
    );
    expect(codes.has('SEA_ARRIVAL_NOTICE_LCL_VIETNAM')).toBe(true);
  });
});
