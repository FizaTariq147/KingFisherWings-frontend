import { describe, expect, it } from 'vitest';
import {
  isHblCatalogFormatCode,
  isHblDraftReportFormat1to89Code,
  isSeaFreightCatalogCode,
  prefersDedicatedClientPdfOverPack,
} from './generateCatalogLayoutPdf';
import { CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_CODE } from './generateCargoArrivalNoticeSeaWithoutChargesPdf';
import { CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1_CODE } from './generateCargoArrivalNoticeReportFormat1Pdf';
import { SEA_ARRIVAL_NOTICE_LCL_VIETNAM_CODE } from './generateSeaArrivalNoticeLclVietnamPdf';
import { FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233_CODE } from './generateFgCargoArrivalNoticePdf';

describe('prefersDedicatedClientPdfOverPack', () => {
  it('routes entire SEA FREIGHT (sea_docs) column to client PDF for job hydrate', () => {
    expect(isSeaFreightCatalogCode('HBL_DRAFT_REPORT_FORMAT_21')).toBe(true);
    expect(isSeaFreightCatalogCode('HBL_DRAFT_REPORT_FORMAT_147')).toBe(true);
    expect(isSeaFreightCatalogCode('CARGO_ARRIVAL_NOTICE_SEA_FORMAT_2')).toBe(true);
    expect(isSeaFreightCatalogCode('DELIVERY_ORDER_FORMAT_1')).toBe(true);
    expect(isSeaFreightCatalogCode('FG_HBL_ORIGINAL_FORMAT_87')).toBe(true);
    expect(isSeaFreightCatalogCode('STUFFING_REPORT_FORMAT')).toBe(true);
    expect(isSeaFreightCatalogCode('INVOICE_REPORT_FORMAT_1')).toBe(false);
    expect(isSeaFreightCatalogCode('HAWB_DRAFT_REPORT_FORMAT_2')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack('CARGO_MANIFEST_REPORT_FORMAT')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('ARRIVAL_NOTICE_REPORT_FORMAT_1')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('SHIPPING_INSTRUCTION_REPORT_FORMAT')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('INVOICE_REPORT_FORMAT_22')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('LEFTOVER_INVOICE_FORMAT1_JASPER')).toBe(true);
  });

  it('routes HBL Draft Format 1–89 to client PDF for job hydrate (not sea.hbl pack)', () => {
    expect(isHblDraftReportFormat1to89Code('HBL_DRAFT_REPORT_FORMAT_2')).toBe(true);
    expect(isHblDraftReportFormat1to89Code('HBL_DRAFT_REPORT_FORMAT_21')).toBe(true);
    expect(isHblDraftReportFormat1to89Code('HBL_DRAFT_REPORT_FORMAT_50')).toBe(true);
    expect(isHblDraftReportFormat1to89Code('HBL_DRAFT_REPORT_FORMAT_89')).toBe(true);
    expect(isHblDraftReportFormat1to89Code('HBL_DRAFT_REPORT_FORMAT_147')).toBe(false);
    expect(isHblDraftReportFormat1to89Code('HBL_DRAFT_REPORT_FORMAT_JASPER')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack('HBL_DRAFT_REPORT_FORMAT_21')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('HBL_DRAFT_REPORT_FORMAT_40')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('HBL_DRAFT_REPORT_FORMAT_87')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('HBL_DRAFT_REPORT_FORMAT_147')).toBe(true); // dedicated 147 family
  });

  it('routes every HBL catalogue / FG / leftover face to client PDF for job bind', () => {
    expect(isHblCatalogFormatCode('HBL_DRAFT_REPORT_FORMAT_1')).toBe(true);
    expect(isHblCatalogFormatCode('HBL_DRAFT_REPORT_FORMAT_99')).toBe(true);
    expect(isHblCatalogFormatCode('HBL_DRAFT_REPORT_FORMAT_147')).toBe(true);
    expect(isHblCatalogFormatCode('HBL_DRAFT_REPORT_FORMAT_JASPER')).toBe(true);
    expect(isHblCatalogFormatCode('FG_HBL_FORMAT_14')).toBe(true);
    expect(isHblCatalogFormatCode('FG_HBL_ORIGINAL_FORMAT_87')).toBe(true);
    expect(isHblCatalogFormatCode('LEFTOVER_HBL_DRAFT_JASPER_1')).toBe(true);
    expect(isHblCatalogFormatCode('INVOICE_REPORT_FORMAT_1')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack('HBL_DRAFT_REPORT_FORMAT_99')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('FG_HBL_ORIGINAL_FORMAT_87')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('LEFTOVER_HBL_DRAFT_JASPER_1')).toBe(true);
    expect(isSeaFreightCatalogCode('LEFTOVER_HBL_DRAFT_JASPER_1')).toBe(true);
  });

  it('routes SEA Without Charges away from shared arrival_notice pack', () => {
    expect(
      prefersDedicatedClientPdfOverPack(CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_CODE),
    ).toBe(true);
    expect(
      prefersDedicatedClientPdfOverPack(
        'CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_RPM_REF_251',
      ),
    ).toBe(true);
  });

  it('routes Cargo Arrival Notice Report Format-1 away from html2canvas shell', () => {
    expect(
      prefersDedicatedClientPdfOverPack(CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1_CODE),
    ).toBe(true);
  });

  it('routes SEA Arrival Notice LCL Vietnam away from measured pin', () => {
    expect(prefersDedicatedClientPdfOverPack(SEA_ARRIVAL_NOTICE_LCL_VIETNAM_CODE)).toBe(
      true,
    );
    expect(
      prefersDedicatedClientPdfOverPack('SEA_ARRIVAL_NOTICE_LCL_VIETNAM_RPM_REF_422'),
    ).toBe(true);
  });

  it('routes FG Cargo Arrival Notice rpm_ref_233 away from measured pin', () => {
    expect(
      prefersDedicatedClientPdfOverPack(FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233_CODE),
    ).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('FG_CARGO_ARRIVAL_NOTICE')).toBe(true);
  });

  it('does not claim generic UI-layout-only codes', () => {
    expect(prefersDedicatedClientPdfOverPack('SOME_UNKNOWN_REPORT_FORMAT')).toBe(false);
  });
});
