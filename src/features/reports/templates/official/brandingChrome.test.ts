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

  it('keeps FORMAT_43 logo + left Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_43');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_43',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(363, 0);
    expect(chrome.logo!.y).toBeCloseTo(702, 0);
    expect(chrome.logo!.width).toBeCloseTo(149.1, 0);
    expect(chrome.company?.x).toBeCloseTo(23, 0);
    expect(chrome.company?.y).toBeCloseTo(156.1, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 131)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 162)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy).toBeNull();
  });

  it('keeps FORMAT_44 logo + issuer + Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_44');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_44',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(375, 0);
    expect(chrome.logo!.y).toBeCloseTo(732, 0);
    expect(chrome.logo!.width).toBeCloseTo(124.3, 0);
    expect(chrome.issuerCompany?.x).toBeCloseTo(380.8, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(723.5, 0);
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(628.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 580)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 638)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(66.5, 0);
  });

  it('keeps FORMAT_45 logo + Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_45');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_45',
      widthPt: 595,
      heightPt: 838,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(300, 0);
    expect(chrome.logo!.y).toBeCloseTo(661.24, 0);
    expect(chrome.logo!.width).toBeCloseTo(275, 0);
    expect(chrome.logo!.height).toBeCloseTo(132.76, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(632.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 600)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 643)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy).toBeNull();
  });

  it('keeps FORMAT_46 logo + Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_46');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_46',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(341, 0);
    expect(chrome.logo!.y).toBeCloseTo(675, 0);
    expect(chrome.logo!.width).toBeCloseTo(192.6, 0);
    expect(chrome.logo!.height).toBeCloseTo(93, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(317, 0);
    expect(chrome.company?.y).toBeCloseTo(580.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 550)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 590)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 314)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(93.5, 0);
  });

  it('keeps FORMAT_47 logo + Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_47');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_47',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(385, 0);
    expect(chrome.logo!.y).toBeCloseTo(721, 0);
    expect(chrome.logo!.width).toBeCloseTo(101.5, 0);
    expect(chrome.logo!.height).toBeCloseTo(49, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(555.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 560)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(97.5, 0);
  });

  it('keeps FORMAT_48 logo + left Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_48');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_48',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(302, 0);
    expect(chrome.logo!.y).toBeCloseTo(661.8, 0);
    expect(chrome.logo!.width).toBeCloseTo(265, 0);
    expect(chrome.logo!.height).toBeCloseTo(125.2, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(23, 0);
    expect(chrome.company?.y).toBeCloseTo(169.4, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 140)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 180)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(107.5, 0);
  });

  it('keeps FORMAT_49 logo + issuer + For Delivery agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_49');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_49',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(361, 0);
    expect(chrome.logo!.y).toBeCloseTo(631, 0);
    expect(chrome.logo!.width).toBeCloseTo(151.2, 0);
    expect(chrome.logo!.height).toBeCloseTo(73, 0);
    expect(chrome.issuerCompany?.x).toBeCloseTo(380.8, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(619.8, 0);
    expect(chrome.company?.x).toBeCloseTo(41, 0);
    expect(chrome.company?.y).toBeCloseTo(77.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 50)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 90)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(99.5, 0);
  });

  it('keeps FORMAT_50 logo + carrier + Destination Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_50');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_50',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(301, 0);
    expect(chrome.logo!.y).toBeCloseTo(698.7, 0);
    expect(chrome.logo!.width).toBeCloseTo(69, 0);
    expect(chrome.logo!.height).toBeCloseTo(33.3, 0);
    expect(chrome.issuerCompany?.x).toBeCloseTo(372, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(732.4, 0);
    expect(chrome.company?.x).toBeCloseTo(311, 0);
    expect(chrome.company?.y).toBeCloseTo(634.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 610)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 643)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(44.5, 0);
  });

  it('keeps FORMAT_51 logo + Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_51');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_51',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(352, 0);
    expect(chrome.logo!.y).toBeCloseTo(660, 0);
    expect(chrome.logo!.width).toBeCloseTo(167.8, 0);
    expect(chrome.logo!.height).toBeCloseTo(81, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(552, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 550)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(98.5, 0);
  });

  it('keeps FORMAT_52 logo + issuer + Destination Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_52');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_52',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(395, 0);
    expect(chrome.logo!.y).toBeCloseTo(695, 0);
    expect(chrome.logo!.width).toBeCloseTo(84.9, 0);
    expect(chrome.logo!.height).toBeCloseTo(41, 0);
    expect(chrome.issuerCompany?.x).toBeCloseTo(380.1, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(685.7, 0);
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(600, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 575)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 607)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(82.7, 0);
  });

  it('keeps FORMAT_53 logo + left For Delivery; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_53');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_53',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(332, 0);
    expect(chrome.logo!.y).toBeCloseTo(547.2, 0);
    expect(chrome.logo!.width).toBeCloseTo(242, 0);
    expect(chrome.logo!.height).toBeCloseTo(116.8, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(84, 0);
    expect(chrome.company?.y).toBeCloseTo(112.4, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 80)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 120)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(73.5, 0);
  });

  it('keeps FORMAT_54 logo + For Delivery; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_54');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_54',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(362, 0);
    expect(chrome.logo!.y).toBeCloseTo(647, 0);
    expect(chrome.logo!.width).toBeCloseTo(150.3, 0);
    expect(chrome.logo!.height).toBeCloseTo(71, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(623.4, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 575)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 635)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(56.5, 0);
  });

  it('keeps FORMAT_55 logo + left For Delivery; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_55');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_55',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(332, 0);
    expect(chrome.logo!.y).toBeCloseTo(547.2, 0);
    expect(chrome.logo!.width).toBeCloseTo(242, 0);
    expect(chrome.logo!.height).toBeCloseTo(116.8, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(84, 0);
    expect(chrome.company?.y).toBeCloseTo(123.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 95)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 130)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(85.5, 0);
  });

  it('keeps FORMAT_56 logo + left Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_56');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_56',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(321, 0);
    expect(chrome.logo!.y).toBeCloseTo(631, 0);
    expect(chrome.logo!.width).toBeCloseTo(232.8, 0);
    expect(chrome.logo!.height).toBeCloseTo(110, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(23, 0);
    expect(chrome.company?.y).toBeCloseTo(82.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 55)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 90)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(34.7, 0);
  });

  it('keeps FORMAT_59 logo + issuer + left Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_59');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_59',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(386, 0);
    expect(chrome.logo!.y).toBeCloseTo(705, 0);
    expect(chrome.logo!.width).toBeCloseTo(101.5, 0);
    expect(chrome.logo!.height).toBeCloseTo(49, 0);
    expect(chrome.issuerCompany?.x).toBeCloseTo(386, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(694, 0);
    expect(chrome.company?.x).toBeCloseTo(22, 0);
    expect(chrome.company?.y).toBeCloseTo(73.7, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 50)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 80)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(97.5, 0);
  });

  it('keeps FORMAT_60 logo + Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_60');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_60',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(341, 0);
    expect(chrome.logo!.y).toBeCloseTo(675, 0);
    expect(chrome.logo!.width).toBeCloseTo(192.6, 0);
    expect(chrome.logo!.height).toBeCloseTo(93, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(317, 0);
    expect(chrome.company?.y).toBeCloseTo(580.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 550)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 590)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 314)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(93.5, 0);
  });

  it('keeps FORMAT_61 logo + Delivery Agent; no invented Printed By or signature', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_61');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_61',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(303, 0);
    expect(chrome.logo!.y).toBeCloseTo(618, 0);
    expect(chrome.logo!.width).toBeCloseTo(265.1, 0);
    expect(chrome.logo!.height).toBeCloseTo(128, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(597.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 555)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 605)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_63 logo + Delivery apply-to; no invented Printed By / signature', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_63');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_63',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(322, 0);
    expect(chrome.logo!.y).toBeCloseTo(632.8, 0);
    expect(chrome.logo!.width).toBeCloseTo(251, 0);
    expect(chrome.logo!.height).toBeCloseTo(121.2, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(323, 0);
    expect(chrome.company?.y).toBeCloseTo(594.5, 0);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 555)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 600)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 321)).toBe(true);
  });

  it('keeps FORMAT_64 logo + Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_64');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_64',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(384, 0);
    expect(chrome.logo!.y).toBeCloseTo(741, 0);
    expect(chrome.logo!.width).toBeCloseTo(107.7, 0);
    expect(chrome.logo!.height).toBeCloseTo(52, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(302, 0);
    expect(chrome.company?.y).toBeCloseTo(638.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 615)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 650)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(33.3, 0);
  });

  it('keeps FORMAT_65 logo + Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_65');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_65',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(350, 0);
    expect(chrome.logo!.y).toBeCloseTo(660, 0);
    expect(chrome.logo!.width).toBeCloseTo(182.3, 0);
    expect(chrome.logo!.height).toBeCloseTo(88, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(306, 0);
    expect(chrome.company?.y).toBeCloseTo(577.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 590)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(85.5, 0);
  });

  it('keeps FORMAT_66 logo + Delivery Agent; no invented Printed By / signature', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_66');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_66',
      widthPt: 595,
      heightPt: 862,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(21, 0);
    expect(chrome.logo!.y).toBeCloseTo(802, 0);
    expect(chrome.logo!.width).toBeCloseTo(78.7, 0);
    expect(chrome.logo!.height).toBeCloseTo(38, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(299, 0);
    expect(chrome.company?.y).toBeCloseTo(716.5, 0);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBe(3);
    expect(chrome.addressLines.every((l) => l.y >= 680)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 725)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 297)).toBe(true);
    expect(chrome.addressLines.map((l) => l.y)).toEqual([707.1, 697.8, 688.4]);
  });

  it('keeps FORMAT_67 logo + Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_67');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_67',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(318, 0);
    expect(chrome.logo!.y).toBeCloseTo(656, 0);
    expect(chrome.logo!.width).toBeCloseTo(236, 0);
    expect(chrome.logo!.height).toBeCloseTo(114, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(555.5, 0);
    expect(chrome.signatureBy?.x).toBeCloseTo(440.5, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(97.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 565)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_69 logo + left Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_69');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_69',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(300, 0);
    expect(chrome.logo!.y).toBeCloseTo(613, 0);
    expect(chrome.logo!.width).toBeCloseTo(271, 0);
    expect(chrome.logo!.height).toBeCloseTo(128, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(23, 0);
    expect(chrome.company?.y).toBeCloseTo(166.4, 0);
    expect(chrome.signatureBy?.x).toBeCloseTo(441.1, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(72.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 120)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 178)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
  });

  it('keeps FORMAT_70 left Delivery Agent; no logo / Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_70');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_70',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeNull();
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(24, 0);
    expect(chrome.company?.y).toBeCloseTo(82.5, 0);
    expect(chrome.signatureBy?.x).toBeCloseTo(460.1, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(97.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 55)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 95)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
  });

  it('keeps FORMAT_72 logo + FOR DELIVERY; no invented Printed By / barcode', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_72');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_72',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(21, 0);
    expect(chrome.logo!.y).toBeCloseTo(793, 0);
    expect(chrome.logo!.width).toBeCloseTo(58, 0);
    expect(chrome.logo!.height).toBeCloseTo(28, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.barcode).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(620.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedDateValue).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 575)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 630)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_75 logo + DESTINATION AGENT; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_75');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_75',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(388, 0);
    expect(chrome.logo!.y).toBeCloseTo(714, 0);
    expect(chrome.logo!.width).toBeCloseTo(111.9, 0);
    expect(chrome.logo!.height).toBeCloseTo(54, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy?.x).toBeCloseTo(303, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(33.6, 0);
    expect(chrome.company?.x).toBeCloseTo(302, 0);
    expect(chrome.company?.y).toBeCloseTo(624.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 595)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 633)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_77 logo + left Delivery Agent; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_77');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_77',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(331, 0);
    expect(chrome.logo!.y).toBeCloseTo(656, 0);
    expect(chrome.logo!.width).toBeCloseTo(236.14, 0);
    expect(chrome.logo!.height).toBeCloseTo(114, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy?.x).toBeCloseTo(457.8, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(90.5, 0);
    expect(chrome.company?.x).toBeCloseTo(30, 0);
    expect(chrome.company?.y).toBeCloseTo(76.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 45)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 88)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
  });

  it('keeps FORMAT_83 mid-right Delivery Agent; no logo; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_83');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_83',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeNull();
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy?.x).toBeCloseTo(444.4, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(109.5, 0);
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(555.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 560)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 494.5)).toBe(true);
  });

  it('keeps FORMAT_84 logo + DESTINATION AGENT; no invented Printed By / For', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_84');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_84',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(343, 0);
    expect(chrome.logo!.y).toBeCloseTo(662, 0);
    expect(chrome.logo!.width).toBeCloseTo(184.36, 0);
    expect(chrome.logo!.height).toBeCloseTo(89, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(311, 0);
    expect(chrome.company?.y).toBeCloseTo(634.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 610)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 643)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 568.5)).toBe(true);
  });

  it('keeps FORMAT_85 logo + FOR DELIVERY; no invented Printed By / For / BL-chip address', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_85');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_85',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(408, 0);
    expect(chrome.logo!.y).toBeCloseTo(760, 0);
    expect(chrome.logo!.width).toBeCloseTo(124.29, 0);
    expect(chrome.logo!.height).toBeCloseTo(60, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(311, 0);
    expect(chrome.company?.y).toBeCloseTo(570.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 542)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 580)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 739.5)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 722.5)).toBe(true);
  });

  it('keeps FORMAT_86 logo + Party to contact; For signature; no invented Printed By / BL-chip address', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_86');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_86',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(324, 0);
    expect(chrome.logo!.y).toBeCloseTo(686, 0);
    expect(chrome.logo!.width).toBeCloseTo(248.57, 0);
    expect(chrome.logo!.height).toBeCloseTo(120, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy).toBeTruthy();
    expect(chrome.signatureBy!.x).toBeCloseTo(399, 0);
    expect(chrome.signatureBy!.y).toBeCloseTo(51.5, 0);
    expect(chrome.company?.x).toBeCloseTo(325, 0);
    expect(chrome.company?.y).toBeCloseTo(575.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 550)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 584)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 321)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 777.5)).toBe(true);
    expect(chrome.company?.y).not.toBe(812);
  });

  it('keeps FORMAT_87 logo + Delivery Agent; no invented Printed By / By org / Doc-chip address', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_87');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_87',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(362, 0);
    expect(chrome.logo!.y).toBeCloseTo(702, 0);
    expect(chrome.logo!.width).toBeCloseTo(149.14, 0);
    expect(chrome.logo!.height).toBeCloseTo(72, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(302, 0);
    expect(chrome.company?.y).toBeCloseTo(531.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 505)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 540)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 780.2)).toBe(true);
  });

  it('keeps FORMAT_88 logo + Party to contact; no invented Printed By / under-logo / BL-chip address', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_88');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_88',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(376, 0);
    expect(chrome.logo!.y).toBeCloseTo(752, 0);
    expect(chrome.logo!.width).toBeCloseTo(145, 0);
    expect(chrome.logo!.height).toBeCloseTo(70, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(325, 0);
    expect(chrome.company?.y).toBeCloseTo(702.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 680)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 710)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 321)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 741.5)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 729.5)).toBe(true);
    expect(chrome.company?.y).not.toBe(741);
  });

  it('keeps FORMAT_89 logo + To Obtain Delivery; For signature; no invented Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_89');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_89',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(369, 0);
    expect(chrome.logo!.y).toBeCloseTo(702, 0);
    expect(chrome.logo!.width).toBeCloseTo(135, 0);
    expect(chrome.logo!.height).toBeCloseTo(65, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(301, 0);
    expect(chrome.company?.y).toBeCloseTo(556.5, 0);
    expect(chrome.signatureBy?.x).toBeCloseTo(368, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(113.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 560)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_90 logo + left Delivery Agent; For signature; no invented Printed By / title-chip address', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_90');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_90',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(310, 0);
    expect(chrome.logo!.y).toBeCloseTo(648, 0);
    expect(chrome.logo!.width).toBeCloseTo(253, 0);
    expect(chrome.logo!.height).toBeCloseTo(122, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(24, 0);
    expect(chrome.company?.y).toBeCloseTo(83.5, 0);
    expect(chrome.company?.y).not.toBe(812);
    expect(chrome.signatureBy?.x).toBeCloseTo(312, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(97.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 50)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 95)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 809.1)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 791.5)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 776.5)).toBe(true);
  });

  it('keeps FORMAT_92 logo + FOR DELIVERY contact; name-only signature; no invented Printed By / Booking-chip address', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_92');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_92',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(332, 0);
    expect(chrome.logo!.y).toBeCloseTo(632, 0);
    expect(chrome.logo!.width).toBeCloseTo(215, 0);
    expect(chrome.logo!.height).toBeCloseTo(104, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(311, 0);
    expect(chrome.company?.y).toBeCloseTo(605.5, 0);
    expect(chrome.signatureBy?.x).toBeCloseTo(293, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(71.3, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 555)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 616)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 761.7)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 746.7)).toBe(true);
  });

  it('keeps FORMAT_95 logo + Delivery Agent only; FOR signature; no under-logo org / Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_95');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_95',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(371, 0);
    expect(chrome.logo!.y).toBeCloseTo(705, 0);
    expect(chrome.logo!.width).toBeCloseTo(133, 0);
    expect(chrome.logo!.height).toBeCloseTo(64, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(555.5, 0);
    expect(chrome.company?.y).not.toBeCloseTo(697.5, 0);
    expect(chrome.signatureBy?.x).toBeCloseTo(439.5, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(111.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 565)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 697.5)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 669.4)).toBe(true);
  });

  it('keeps FORMAT_96 logo + For delivery only; By name-only signature; no logo-cell org / Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_96');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_96',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(301, 0);
    expect(chrome.logo!.y).toBeCloseTo(614, 0);
    expect(chrome.logo!.width).toBeCloseTo(273, 0);
    expect(chrome.logo!.height).toBeCloseTo(132, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(555.5, 0);
    expect(chrome.company?.y).toBeLessThan(600);
    expect(chrome.signatureBy?.x).toBeCloseTo(378, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(70.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 565)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_97 logo + Agents only; By label-only (no org); no logo-cell org / Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_97');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_97',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(323, 0);
    expect(chrome.logo!.y).toBeCloseTo(632, 0);
    expect(chrome.logo!.width).toBeCloseTo(228, 0);
    expect(chrome.logo!.height).toBeCloseTo(110, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(608.5, 0);
    expect(chrome.company?.y).toBeLessThan(630);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 549)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 618)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_99 logo + Delivery Agent only; For signature; no logo-cell org / Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_99');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_99',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(303, 0);
    expect(chrome.logo!.y).toBeCloseTo(585, 0);
    expect(chrome.logo!.width).toBeCloseTo(269, 0);
    expect(chrome.logo!.height).toBeCloseTo(130, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(532.5, 0);
    expect(chrome.company?.y).toBeLessThan(580);
    expect(chrome.signatureBy?.x).toBeCloseTo(312, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(97.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 489)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 542)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_100 logo + Destination Agent only; name-only signature; no title org / Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_100');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_100',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(38, 0);
    expect(chrome.logo!.y).toBeCloseTo(776, 0);
    expect(chrome.logo!.width).toBeCloseTo(93, 0);
    expect(chrome.logo!.height).toBeCloseTo(45, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(311, 0);
    expect(chrome.company?.y).toBeCloseTo(578.5, 0);
    expect(chrome.company?.y).toBeLessThan(700);
    expect(chrome.signatureBy?.x).toBeCloseTo(38, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(55.6, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 500)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 588)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 309)).toBe(true);
  });

  it('keeps FORMAT_101 logo + FOR signature only; no title org / agent invent / Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_101');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_101',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(303, 0);
    expect(chrome.logo!.y).toBeCloseTo(638, 0);
    expect(chrome.logo!.width).toBeCloseTo(269, 0);
    expect(chrome.logo!.height).toBeCloseTo(130, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company).toBeNull();
    expect(chrome.addressLines.length).toBe(0);
    expect(chrome.signatureBy?.x).toBeCloseTo(303, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(97.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
  });

  it('keeps FORMAT_102 Delivery Agent chrome only; no logo / title org / Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_102');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_102',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeNull();
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(555.5, 0);
    expect(chrome.company?.y).toBeLessThan(700);
    expect(chrome.signatureBy?.x).toBeCloseTo(439.5, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(97.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 521)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 565)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_107 logo only; no under-logo / agent invent / Printed By / signature', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_107');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_107',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(363, 0);
    expect(chrome.logo!.y).toBeCloseTo(702, 0);
    expect(chrome.logo!.width).toBeCloseTo(149, 0);
    expect(chrome.logo!.height).toBeCloseTo(72, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company).toBeNull();
    expect(chrome.addressLines.length).toBe(0);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
  });

  it('keeps FORMAT_109 logo + Forwarding Agent only; no Printed By / signature invent', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_109');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_109',
      widthPt: 595,
      heightPt: 832,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(21, 0);
    expect(chrome.logo!.y).toBeCloseTo(771, 0);
    expect(chrome.logo!.width).toBeCloseTo(83, 0);
    expect(chrome.logo!.height).toBeCloseTo(40, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(302, 0);
    expect(chrome.company?.y).toBeCloseTo(684.5, 0);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 657)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 692)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    // Must not invent POINT OF ORIGIN / DOMESTIC ROUTING rows as addressLines.
    expect(chrome.addressLines.every((l) => l.y > 650)).toBe(true);
  });

  it('keeps FORMAT_114 logo + left Delivery Agent only; no Mumbai invent / Printed By / signature', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_114');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_114',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(302, 0);
    expect(chrome.logo!.y).toBeCloseTo(665, 0);
    expect(chrome.logo!.width).toBeCloseTo(265, 0);
    expect(chrome.logo!.height).toBeCloseTo(128, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(32, 0);
    expect(chrome.company?.y).toBeCloseTo(222, 0);
    expect(chrome.company?.y).toBeLessThan(240);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 185)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 233)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    // Must not invent Mumbai letterhead as company/addressLines.
    expect(chrome.addressLines.every((l) => l.y < 600)).toBe(true);
  });

  it('keeps FORMAT_116 Delivery Agent chrome only; no logo / title org / Printed By', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_116');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_116',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeNull();
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(555.5, 0);
    expect(chrome.company?.y).toBeLessThan(700);
    expect(chrome.signatureBy?.x).toBeCloseTo(444.4, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(91.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 521)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 565)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_117 logo + left Delivery Agent only; no Printed By / signature invent', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_117');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_117',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(313, 0);
    expect(chrome.logo!.y).toBeCloseTo(665, 0);
    expect(chrome.logo!.width).toBeCloseTo(249, 0);
    expect(chrome.logo!.height).toBeCloseTo(120, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(32, 0);
    expect(chrome.company?.y).toBeCloseTo(175, 0);
    expect(chrome.company?.y).toBeLessThan(200);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 125)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 184)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
  });

  it('keeps FORMAT_120 logo + Destination Agent only; name-only By signature; no Printed By invent', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_120');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_120',
      widthPt: 595,
      heightPt: 934,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(20, 0);
    expect(chrome.logo!.y).toBeCloseTo(854, 0);
    expect(chrome.logo!.width).toBeCloseTo(124, 0);
    expect(chrome.logo!.height).toBeCloseTo(60, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(694, 0);
    expect(chrome.company?.y).toBeLessThan(720);
    expect(chrome.signatureBy?.x).toBeCloseTo(306, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(92.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 620)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 702)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_118 logo + under-logo letterhead only; no Printed By invent', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_118');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_118',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(340, 0);
    expect(chrome.logo!.y).toBeCloseTo(655, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(310, 0);
    expect(chrome.company?.y).toBeCloseTo(640, 0);
    expect(chrome.company?.y).toBeLessThan(655);
    expect(chrome.signatureBy?.x).toBeCloseTo(340, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(118, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 592)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 648)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it('keeps FORMAT_122 logo + AGENT DETAILS chrome; no For/By org / Printed By invent', () => {
    const raw = getReportBrandingSlots('HBL_DRAFT_REPORT_FORMAT_122');
    const chrome = ensureReportBrandingChrome(raw, {
      code: 'HBL_DRAFT_REPORT_FORMAT_122',
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(380, 0);
    expect(chrome.logo!.y).toBeCloseTo(725, 0);
    expect(chrome.logo!.width).toBeCloseTo(130, 0);
    expect(chrome.logo!.height).toBeCloseTo(48, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(320, 0);
    expect(chrome.company?.y).toBeCloseTo(710, 0);
    expect(chrome.company?.y).toBeLessThan(725);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 560)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 688)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });
});



