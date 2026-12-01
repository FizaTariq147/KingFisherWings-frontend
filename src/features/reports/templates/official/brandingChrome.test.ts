import { describe, expect, it } from 'vitest';
import {
  ensureReportBrandingChrome,
  getReportBrandingSlots,
} from './brandingSlots';

describe('report branding chrome', () => {
  it('aliases booking / ASN / delivery-order codes to measured slots', () => {
    const booking = getReportBrandingSlots(
      'BOOKING_CONFIRMATION_REPORT_FORMAT_1_BOOKING_CONFIRMATION',
    );
    expect(booking?.logo).toBeTruthy();
    expect(booking?.company).toBeTruthy();
    expect(booking?.footer?.printedByValue || booking?.footer?.printedByLabel).toBeTruthy();

    const asn = getReportBrandingSlots('ADVANCE_SHIPPING_NOTE_LOCATION_SUMMARY');
    expect(asn?.logo).toBeTruthy();

    const loadPlan = getReportBrandingSlots('CONTAINER_LOAD_PLAN_REPORT_20FORMAT');
    expect(loadPlan?.logo || loadPlan?.company).toBeTruthy();
  });

  it('synthesizes logo+company+footer for non-HBL faces without slots', () => {
    const chrome = ensureReportBrandingChrome(undefined, {
      code: 'SOME_UNKNOWN_INVOICE_FACE',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.width).toBeGreaterThanOrEqual(54);
    expect(chrome.logo!.height).toBeGreaterThanOrEqual(28);
    expect(chrome.company).toBeTruthy();
    expect(chrome.company!.align).toBe('right');
    expect(chrome.footer.printedByValue).toBeTruthy();
    expect(chrome.footer.printedDateValue).toBeTruthy();
    expect(chrome.footer.pageLabel).toBeTruthy();
  });

  it('never invents a top-left logo for ocean HBL', () => {
    const chrome = ensureReportBrandingChrome(undefined, {
      code: 'FG_HBL_FORMAT_20',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeNull();
  });

  it('keeps FORMAT_20 page-only footer (no invented Printed By)', () => {
    const raw = getReportBrandingSlots('FG_HBL_FORMAT_20');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'FG_HBL_FORMAT_20',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeNull();
    expect(chrome.company?.y).toBeCloseTo(599.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeTruthy();
    expect(chrome.addressLines.every((l) => l.y >= 546)).toBe(true);
  });

  it('clears invented logo for FG_HBL_FORMAT_1 (pin has none)', () => {
    const raw = getReportBrandingSlots('FG_HBL_FORMAT_1');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'FG_HBL_FORMAT_1',
      widthPt: 595,
      heightPt: 845,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeNull();
    expect(chrome.company).toBeTruthy();
    expect(chrome.company!.y).toBeGreaterThanOrEqual(588);
    expect(chrome.company!.y).toBeLessThan(640);
  });

  it('keeps FORMAT_25 logo + Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_25');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_25',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.company?.y).toBeCloseTo(551.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
  });

  it('keeps FORMAT_26 logo + issuer; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_26');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_26',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.y + (chrome.logo!.height || 0)).toBeLessThanOrEqual(785);
    expect(chrome.company?.y).toBeCloseTo(713.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 645)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(105.4, 0);
  });

  it('keeps FORMAT_27 logo + issuer (not delivery agent); no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_27');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_27',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeGreaterThanOrEqual(301);
    expect(chrome.company?.x).toBeGreaterThanOrEqual(400);
    expect(chrome.company?.y).toBeCloseTo(749.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 645)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y > 600)).toBe(true);
  });

  it('keeps FORMAT_36 logo + issuer above logo; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_36');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_36',
      widthPt: 594,
      heightPt: 841.9,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(301.3, 0);
    expect(chrome.logo!.y).toBeCloseTo(623.4, 0);
    expect(chrome.company?.y).toBeCloseTo(712.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 610)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(131.3, 0);
  });

  it('keeps FORMAT_40 logo + issuer under logo; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_40');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_40',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(374, 0);
    expect(chrome.logo!.y).toBeCloseTo(712, 0);
    expect(chrome.company?.y).toBeCloseTo(690.7, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 632)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(82.5, 0);
  });

  it('keeps FORMAT_41 logo + Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_41');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_41',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(357, 0);
    expect(chrome.logo!.y).toBeCloseTo(723, 0);
    expect(chrome.company?.y).toBeCloseTo(638.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 615)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 650)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(43.3, 0);
  });

  it('keeps FORMAT_42 issuer logo + Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_42');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_42',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(121, 0);
    expect(chrome.logo!.y).toBeCloseTo(771, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(814.4, 0);
    expect((chrome.issuerCompany?.x || 0) + (chrome.issuerCompany?.width || 0)).toBeLessThanOrEqual(
      chrome.logo!.x,
    );
    expect(chrome.issuerAddressLines?.length ?? 0).toBe(0);
    expect(chrome.company?.y).toBeCloseTo(706.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 680)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 720)).toBe(true);
    expect(chrome.signatureBy).toBeNull();
  });
});
