import { describe, expect, it } from 'vitest';
import {
  isDeliveryOrderMeasuredDuplicateCode,
  shouldExposeDeliveryOrderMeasuredFaceInCatalogue,
} from './deliveryOrderMeasuredDuplicateCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';

describe('deliveryOrderMeasuredDuplicateCatalog', () => {
  it('hides RPM REF twins and POD sample alias', () => {
    expect(isDeliveryOrderMeasuredDuplicateCode('FG_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_538')).toBe(
      true,
    );
    expect(isDeliveryOrderMeasuredDuplicateCode('FG_DELIVERY_ORDER_AIR_RPM_REF_377')).toBe(true);
    expect(isDeliveryOrderMeasuredDuplicateCode('DELIVERY_CONFIRMATION_RPM_REF_153')).toBe(true);
    expect(isDeliveryOrderMeasuredDuplicateCode('PROOF_OF_DELIVERY_RPM_SAMPLE')).toBe(true);
    expect(isDeliveryOrderMeasuredDuplicateCode('D_O_FCL_VIETNAM_RPM_REF_411')).toBe(true);
    expect(
      shouldExposeDeliveryOrderMeasuredFaceInCatalogue('FG_DELIVERY_ORDER_SEA_FORMAT_1'),
    ).toBe(true);
    expect(
      shouldExposeDeliveryOrderMeasuredFaceInCatalogue('DELIVERY_ORDER_AIR_JASPER_REPORT_FORMAT'),
    ).toBe(true);
    expect(
      shouldExposeDeliveryOrderMeasuredFaceInCatalogue('PROOF_OF_DELIVERY_REPORT_FORMAT'),
    ).toBe(true);
    expect(
      shouldExposeDeliveryOrderMeasuredFaceInCatalogue('DELIVERY_ORDER_REPORT_FORMAT_FCL_VIETNAM'),
    ).toBe(true);
  });

  it('does not list Delivery Order RPM REF duplicates on the dashboard catalogue', () => {
    const codes = new Set(
      listAllRegisteredFormatCatalogEntries().map((row) => row.code.toUpperCase()),
    );
    expect(codes.has('FG_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_538')).toBe(false);
    expect(codes.has('FG_DELIVERY_ORDER_SEA_FORMAT3_RPM_REF_560')).toBe(false);
    expect(codes.has('FG_DELIVERY_ORDER_AIR_RPM_REF_377')).toBe(false);
    expect(codes.has('FG_DELIVERY_ORDER_FORMAT13_RPM_REF_886')).toBe(false);
    expect(codes.has('DELIVERY_CONFIRMATION_OSA_RPM_REF_733')).toBe(false);
    expect(codes.has('PROOF_OF_DELIVERY_RPM_REF_275')).toBe(false);
    expect(codes.has('PROOF_OF_DELIVERY_RPM_SAMPLE')).toBe(false);
    expect(codes.has('D_O_FCL_VIETNAM_RPM_REF_411')).toBe(false);
    expect(codes.has('D_O_LCL_VIETNAM_WITHOUT_STAMP_RPM_REF_427')).toBe(false);

    expect(codes.has('FG_DELIVERY_ORDER_SEA_FORMAT_10')).toBe(false);
    expect(codes.has('FG_DELIVERY_ORDER_SEA_FORMAT_1')).toBe(true);
    expect(codes.has('FG_DELIVERY_ORDER_SEA_FORMAT_3')).toBe(true);
    expect(codes.has('DELIVERY_ORDER_AIR_JASPER_REPORT_FORMAT')).toBe(true);
    expect(codes.has('DELIVERY_ORDER_REPORT_FORMAT_13')).toBe(true);
    expect(codes.has('DELIVERY_CONFIRMATION_REPORT_FORMAT')).toBe(true);
    expect(codes.has('PROOF_OF_DELIVERY_REPORT_FORMAT')).toBe(true);
    expect(codes.has('DELIVERY_ORDER_REPORT_FORMAT_FCL_VIETNAM')).toBe(true);
    expect(codes.has('DELIVERY_ORDER_REPORT_FORMAT_LCL_VIETNAM_WITHOUT_STAMP')).toBe(true);
  });
});
