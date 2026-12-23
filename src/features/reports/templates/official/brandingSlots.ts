import { REPORT_BRANDING_SLOTS } from './brandingSlots.generated';
import type {
  OfficialMeasuredFace,
  ReportBrandingBox,
  ReportBrandingSlots,
} from './officialFace.types';

const BY_CODE = new Map(
  REPORT_BRANDING_SLOTS.map((row) => [row.code.toUpperCase(), row]),
);

/** Fresa Format-1 style logo box when a face has no measured logo slot. */
export function defaultFresaLogoSlot(
  widthPt: number,
  heightPt: number,
  rotateDeg = 0,
): ReportBrandingBox {
  if (rotateDeg === 90 || rotateDeg === 270) {
    return { x: 24, y: 32, width: 54, height: 40 };
  }
  return {
    x: 24,
    y: Math.max(8, heightPt - 56),
    width: 82,
    height: 40,
  };
}

/** Right-aligned company name band matching classic Fresa tax-invoice letterhead. */
export function defaultFresaCompanySlot(
  widthPt: number,
  heightPt: number,
  rotateDeg = 0,
  logo?: ReportBrandingBox | null,
): ReportBrandingBox {
  if (rotateDeg === 90 || rotateDeg === 270) {
    const startY = round((logo?.y || 32) + 80);
    return {
      x: round((logo?.x || 24) + 12),
      y: startY,
      width: Math.min(420, Math.max(120, heightPt - startY - 24)),
      height: 12,
      size: 11,
      color: '#0F4D96',
      align: 'right',
    };
  }
  const y = logo
    ? round(logo.y + (logo.height || 40) - 4)
    : round(heightPt - 30);
  return {
    x: round(widthPt - 220 - 24),
    y,
    width: 220,
    height: 12,
    size: 12,
    color: '#0F4D96',
    align: 'right',
  };
}

/** Portrait Fresa footer strip: Printed By | Printed Date | Page. */
export function defaultFresaFooterSlots(
  widthPt: number,
): ReportBrandingSlots['footer'] {
  return {
    printedByLabel: {
      x: 24,
      y: 22,
      width: 48,
      height: 7,
      size: 7,
      color: '#000000',
    },
    printedByValue: {
      x: 76,
      y: 22,
      width: 120,
      height: 7,
      size: 7,
      color: '#101010',
    },
    printedDateLabel: {
      x: 226,
      y: 22,
      width: 55,
      height: 7,
      size: 7,
      color: '#000000',
    },
    printedDateValue: {
      x: 284,
      y: 22,
      width: 100,
      height: 7,
      size: 7,
      color: '#101010',
    },
    pageLabel: {
      x: Math.max(420, widthPt - 90),
      y: 22,
      width: 70,
      height: 7,
      size: 7,
      color: '#000000',
    },
    poweredByWipe: {
      x: Math.max(360, widthPt - 200),
      y: 20,
      width: 160,
      height: 11,
      size: 7,
    },
  };
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}

function emptyFooter(): ReportBrandingSlots['footer'] {
  return {
    printedByLabel: null,
    printedByValue: null,
    printedDateLabel: null,
    printedDateValue: null,
    pageLabel: null,
    poweredByWipe: null,
  };
}

function footerHasChrome(footer: ReportBrandingSlots['footer'] | undefined): boolean {
  if (!footer) return false;
  return Boolean(
    footer.printedByLabel ||
      footer.printedByValue ||
      footer.printedDateLabel ||
      footer.printedDateValue ||
      footer.pageLabel,
  );
}

/**
 * HBL Draft Format-29 (draft_hbl_html_format29_rpm_ref_660):
 * - Title row is MULTIMODAL + DRAFT only — do NOT stamp company there.
 * - Pin Grace mark is the wide image at (356,722,170×37.5); enrich mislabeled
 *   it as `barcode`. Use that box for the org logo and clear barcode.
 * - Org address / Tel / Email sit under the logo (pin Mumbai / CIN band).
 */
export function normalizeHblDraftFormat29BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_29$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 356,
    y: 722,
    width: 170.3,
    height: 37.5,
  };

  // Contact under logo. Pin Grace text ends ≈689; cell floor is the Job-row
  // rule at y≈671.8 — keep Email clear of that line (baseline ≥ ~682).
  const addressLines: ReportBrandingBox[] = [0, 1, 2].map((i) => ({
    x: 360,
    y: round(704 - i * 10),
    width: 200,
    height: 7,
    size: 6.5,
    color: '#000000',
    align: 'left' as const,
  }));

  const signatureBy: ReportBrandingBox = {
    x: 360,
    y: 76.2,
    width: 200,
    height: 8,
    size: 7.5,
    color: '#000000',
    align: 'left',
  };

  return {
    ...slots,
    logo,
    // No top-right company — pin letterhead has DRAFT only in that cell.
    company: null,
    addressLines,
    companyWipes: [logo, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    barcode: null,
    signatureBy,
  };
}

/**
 * INVOICE_REPORT_FORMAT_2 (/Rotate 90 landscape): tall left letterhead strip.
 * Logo origin must sit far enough from the outer left (landscape top) that a
 * 90°-rotated image + wipe cannot nick the page frame. Company/address stay
 * further into the strip (+X = visually below the logo).
 */
export function normalizeInvoiceFormat2BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (
    !/^INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA$|^FG_TAX_INVOICE_INDIA_FORMAT1_RPM_REF_796$|^FG_TAX_INVOICE_INDIA_RPM_REF_237$/i.test(
      slots.code || '',
    )
  ) {
    return slots;
  }
  const band = slots.headerBand;
  if (!band) return slots;
  // /Rotate 90: media +X is visual down, media +Y is visual right.
  // Pin letterhead sits on the visual top-right — company then hub/phone/email.
  const logo: ReportBrandingBox = {
    x: 34,
    y: 36,
    width: 48,
    height: 28,
  };
  const letterheadY = 468;
  const letterheadW = 352;
  const company: ReportBrandingBox = {
    x: 36,
    y: letterheadY,
    width: letterheadW,
    height: 12,
    size: 12,
    color: '#0F4D96',
    align: 'right',
  };
  const addressLines: ReportBrandingBox[] = [48, 58.5, 69, 79.5].map((x) => ({
    x,
    y: letterheadY,
    width: letterheadW,
    height: 8,
    size: 7.2,
    color: '#0F4D96',
    align: 'right' as const,
  }));
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
  };
}

/**
 * INVOICE_REPORT_FORMAT_7 Simple Invoice: Format-3 twin letterhead.
 * Measured address slots are ~25–86pt and clip hub/phone/email.
 */
export function normalizeInvoiceFormat7BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 575;
  const width = 300;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 811.7,
    width,
    height: 12,
    size: 15.8,
    color: '#0F4D96',
    align: 'right',
  };
  const pinYs = [800.4, 791.4, 782.3, 773.3, 764.3];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7.9,
    size: 7.9,
    color: '#000000',
    align: 'right' as const,
  }));
  return {
    ...slots,
    logo: slots.logo || {
      x: 27.4,
      y: 775.6,
      width: 82,
      height: 39.6,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
  };
}

/**
 * INVOICE_REPORT_FORMAT_10 (Standard Invoice): pin letterhead matches Format-4/9
 * right stack (company @804 size 12 + address/WEB above INVOICE @723.9).
 * Measured addressLines are empty; companyWipes wrongly include Client/Phone/
 * Consignee FRESA samples @710.5/689/617.5. headerBand is fit-only — never
 * stroke it as a second page box. Rebuild letterhead-only chrome.
 */
export function normalizeInvoiceFormat10BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 573;
  const width = 230;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 804,
    width,
    height: 12,
    size: 12,
    color: '#0F4D96',
    align: 'right',
  };
  // Pin contact baselines (~10–11pt leading), WEB on the last row above title @724.
  const pinYs = [792, 781, 770, 759, 748];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7,
    size: 7,
    color: '#0F4D96',
    align: 'right' as const,
  }));
  return {
    ...slots,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: slots.headerBand || {
      x: 22,
      y: 742.9,
      width: 551,
      height: 77.1,
    },
  };
}

/**
 * INVOICE_REPORT_FORMAT_9 (Standard Invoice USA): pin letterhead is a right
 * stack (company @804 size 12 + address/WEB above INVOICE title @723.9).
 * Measured addressLines are empty (Fresa identity stripped) and companyWipes
 * wrongly include Preparer Email @669.3. headerBand is fit-only — never stroke
 * it as a second page box. Rebuild letterhead-only chrome.
 */
export function normalizeInvoiceFormat9BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 573;
  const width = 230;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 804,
    width,
    height: 12,
    size: 12,
    color: '#0F4D96',
    align: 'right',
  };
  // Pin contact baselines (~10–11pt leading), WEB on the last row above title @724.
  const pinYs = [792, 781, 770, 759, 748];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7,
    size: 7,
    color: '#0F4D96',
    align: 'right' as const,
  }));
  return {
    ...slots,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: slots.headerBand || {
      x: 22,
      y: 742.9,
      width: 551,
      height: 77.1,
    },
  };
}

/**
 * INVOICE_REPORT_FORMAT_8 (Standard Invoice Arabic): pin letterhead is a right
 * stack (company @804 size 12 + address/WEB above bilingual TAX INVOICE @724.9).
 * Measured addressLines are empty (Fresa identity stripped) and companyWipes
 * wrongly include Customer FRESA DEMO DUBAI samples @710.5/689. headerBand is
 * fit-only — never stroke it as a second page box. Rebuild letterhead-only chrome.
 */
export function normalizeInvoiceFormat8BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 573;
  const width = 280;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 804,
    width,
    height: 12,
    size: 12,
    color: '#0F4D96',
    align: 'right',
  };
  // Pin contact baselines (~10–11pt leading), WEB on the last row above title @725.
  const pinYs = [792, 781, 770, 759, 748];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7,
    size: 7,
    color: '#0F4D96',
    align: 'right' as const,
  }));
  return {
    ...slots,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: slots.headerBand || {
      x: 22,
      y: 742.9,
      width: 551,
      height: 77.1,
    },
  };
}

/**
 * INVOICE_REPORT_FORMAT_6 (Simple Invoice India): pin letterhead matches
 * Format-1 density — company @811.7 size 15.8 + city/region/WEB @800.4→782.3
 * above TAX INVOICE bar @759.2. Measured addressLines are tiny right fragments
 * (w≈5–63) that clip live hub to "Q" and stack phone/email on one baseline;
 * companyWipes wrongly include Bill To Phone @702.6. Rebuild 3-line stack;
 * letterhead-only wipes.
 */
export function normalizeInvoiceFormat6BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 575;
  const width = 280;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 811.7,
    width,
    height: 12,
    size: 15.8,
    color: '#0F4D96',
    align: 'right',
  };
  // Official Format-6 title bar starts at ~775.5. Pin WEB sits at 780.7.
  const pinYs = [798.8, 791.2, 785.6, 780.7];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7.9,
    size: 7.9,
    color: '#000000',
    align: 'right' as const,
  }));
  return {
    ...slots,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
  };
}

/**
 * INVOICE_REPORT_FORMAT_5 (Tax Invoice India): pin letterhead is a right stack
 * (company @812.9 size 15.8 + Chennai / Tamil Nadu / WEB @801.6→783.5) above the
 * light-blue INVOICE bar (~y 760). Measured address slots are tiny fragments
 * (width ~5–63) that clip live text to "Q" / "www.zoyan.e" and spill into the
 * title bar. companyWipes also include Bill To samples. Rebuild full-width
 * 3-line stack; letterhead-only wipes.
 */
export function normalizeInvoiceFormat5BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 581;
  // Wider than the pin city stack so a live hub address stays on one row.
  const width = 340;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 812.9,
    width,
    height: 12,
    size: 15.8,
    color: '#0F4D96',
    align: 'right',
  };
  // 9pt leading, last row at 784 so the email baseline clears the INVOICE bar (~777).
  const pinYs = [806.0, 798.0, 790.0, 784.0, 778.0];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 8,
    size: 7,
    color: '#000000',
    align: 'right' as const,
  }));
  return {
    ...slots,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
  };
}

/**
 * INVOICE_REPORT_FORMAT_4 (Standard Tax Invoice): pin letterhead is a right
 * stack (company @804 + address @792→759 + WEB @749, blue #0F4D96) above the
 * TAX INVOICE title band (H 741/720). Measured addressLines are empty (Fresa
 * identity stripped) and companyWipes wrongly include Client/Shipper samples.
 * headerBand is fit-only — never stroke it as a second page box (that doubles
 * the outer top and looks truncated). Rebuild letterhead-only chrome.
 */
export function normalizeInvoiceFormat4BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 573;
  const width = 280;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 804,
    width,
    height: 12,
    size: 12,
    color: '#0F4D96',
    align: 'right',
  };
  // Pin contact baselines (~10–11pt leading), WEB on the last row above H 741.
  const pinYs = [791.6, 781.4, 770.6, 759.2, 749];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7,
    size: 7,
    color: '#0F4D96',
    align: 'right' as const,
  }));
  return {
    ...slots,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: slots.headerBand || {
      x: 22,
      y: 742.9,
      width: 551,
      height: 77.1,
    },
  };
}

/**
 * PURCHASE_INVOICE_REPORT_FORMAT_2: Format-1 twin letterhead (company @811.7
 * size 15.8 + crumbs @800.4→782.3 above PURCHASE INVOICE @759.2). Measured
 * addressLines are tiny fragments (width ~5 clips hub to "Q"); companyWipes
 * include those crumbs only. Pin User/Powered strip is @235.1 (not y=22).
 * Rebuild letterhead + pin footer Y with light-on-dark chip ink.
 */
export function normalizePurchaseInvoiceFormat2BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^PURCHASE_INVOICE_REPORT_FORMAT_2$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 575;
  const width = 222;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 811.7,
    width,
    height: 12,
    size: 15.8,
    color: '#0F4D96',
    align: 'right',
  };
  const pinYs = [800.4, 791.4, 782.3];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7.9,
    size: 7.9,
    color: '#000000',
    align: 'right' as const,
  }));
  return {
    ...slots,
    logo: slots.logo || {
      x: 27.4,
      y: 784.6,
      width: 82,
      height: 39.6,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    footer: {
      // Pin User strip @235.1 on coloured chips — white ink, no full-width wipe.
      printedByLabel: {
        x: 22,
        y: 235.1,
        width: 55,
        height: 7,
        size: 7,
        color: '#FFFFFF',
      },
      printedByValue: {
        x: 81.5,
        y: 235.1,
        width: 140,
        height: 7,
        size: 7,
        color: '#FFFFFF',
      },
      printedDateLabel: {
        x: 230,
        y: 235.1,
        width: 70,
        height: 7,
        size: 7,
        color: '#FFFFFF',
      },
      printedDateValue: {
        x: 300,
        y: 235.1,
        width: 120,
        height: 7,
        size: 7,
        color: '#FFFFFF',
      },
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * PURCHASE_INVOICE_REPORT_FORMAT_1: pin letterhead is IMAGE-only (logo top-left
 * + blue company stack top-right above PURCHASE INVOICE @736.5). Measured
 * addressLines are empty and face.branding wrongly points at the title.
 * Rebuild Format-14-class letterhead above headerBand floor @752.
 */
export function normalizePurchaseInvoiceFormat1BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^PURCHASE_INVOICE_REPORT_FORMAT_1$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 573;
  const width = 220;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 804,
    width,
    height: 12,
    size: 12,
    color: '#0F4D96',
    align: 'right',
  };
  // Contact stack inside header band (floor @752) above PURCHASE INVOICE @736.5.
  const pinYs = [792, 781, 770, 759];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 8,
    size: 8,
    color: '#0F4D96',
    align: 'right' as const,
  }));
  return {
    ...slots,
    logo: {
      x: 28,
      y: 770,
      width: 78,
      height: 40,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: slots.headerBand || {
      x: 22,
      y: 752,
      width: 551,
      height: 68,
    },
    footer: slots.footer || {
      printedByLabel: {
        x: 22,
        y: 25.1,
        width: 36.2,
        height: 7,
        size: 7,
        color: '#000000',
      },
      printedByValue: {
        x: 63,
        y: 25.1,
        width: 89.2,
        height: 7,
        size: 7,
        color: '#000000',
      },
      printedDateLabel: {
        x: 245.2,
        y: 25.1,
        width: 42.8,
        height: 7,
        size: 7,
        color: '#000000',
      },
      printedDateValue: {
        x: 288,
        y: 25.1,
        width: 63.4,
        height: 7,
        size: 7,
        color: '#000000',
      },
      pageLabel: {
        x: 517.8,
        y: 25.2,
        width: 40,
        height: 7,
        size: 7,
        color: '#000000',
      },
      poweredByWipe: {
        x: 400,
        y: 23.1,
        width: 185,
        height: 11,
      },
    },
  };
}

/**
 * FG Jasper leftovers that share Format-14 image letterhead (logo @28×770 +
 * blue company @353,804) and `For {org}` @429.6,41.4.
 */
export const FG_INVOICE_FORMAT14_WITH_FOR_SIG =
  /^FG_INVOICE_FORMAT(?:1_RPM_REF_443|2_FCY_RPM_REF_490|3_FCY_RPM_REF_1012|3_RPM_REF_478|4_FCY_RPM_REF_1433|8_RPM_REF_1011)$/i;

/** FG Format-5 / 7 / 7-INR / 9: Format-14 letterhead only (no For-signature chip). */
export const FG_INVOICE_FORMAT14_LETTERHEAD_ONLY =
  /^FG_INVOICE_FORMAT(?:5_RPM_REF_672|7_INR_RPM_REF_897|7_RPM_REF_894|9_RPM_REF_1055)$/i;

/** FG Format-6: Format-1 / Simple-India letterhead + FOR signature. */
export const FG_INVOICE_FORMAT6_CLASS = /^FG_INVOICE_FORMAT6_RPM_REF_691$/i;

/**
 * Measured FG / Land-Freight / Outstanding RPM invoice codes in Accounts Invoice
 * Formats (dashboard ~24–94). Used for catch-all letterhead + invoice-face routing.
 */
export function isFgRpmMeasuredInvoiceCode(code: string): boolean {
  return (
    /^(FG_INVOICE_|FG_STANDARD_|FG_SIMPLE_|FG_TAX_|FG_KSA_|FG_OVERSEAS_|LAND_FREIGHT_TRANSPORTATION_INVOICE)/i.test(
      code,
    ) ||
    /^OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES$/i.test(code) ||
    /^PROFORMA_INVOICE_FORMAT_1_RPM_/i.test(code)
  );
}

/** RPM invoice faces that are not FG twins still bind live invoice values. */
export function isRpmInvoiceMeasuredCode(code: string): boolean {
  return (
    isFgRpmMeasuredInvoiceCode(code) ||
    /^(SIMPLE_INVOICE_|STANDARD_INVOICE|TAX_INVOICE_|WAREHOUSE_INVOICE_|SUMMARY_INVOICE_)/i.test(
      code,
    )
  );
}

/**
 * INVOICE_REPORT_FORMAT_14 / 15 / 17 (Invoice / Invoice FCY / Invoice Jasper):
 * twin pins — letterhead is IMAGE-only (logo top-left + blue company stack
 * top-right above title bar H 739). Measured: logo @28×770, company @353,804
 * size 12 blue right w=220, addressLines empty, companyWipes wrongly include
 * left-party Phone @675.4. Rebuild letterhead-only chrome + `For {org}`
 * signature @429.6,41.4.
 *
 * Also covers FG Jasper FORMAT2/3/4/8 (same pin geometry) and FG FORMAT5/7
 * letterhead-only (signature differs — stamped separately).
 */
export function normalizeInvoiceFormat14BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  const code = slots.code || '';
  const isOfficial14 =
    /^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$/i.test(
      code,
    );
  const isFgWithFor = FG_INVOICE_FORMAT14_WITH_FOR_SIG.test(code);
  const isFgLetterheadOnly = FG_INVOICE_FORMAT14_LETTERHEAD_ONLY.test(code);
  if (!isOfficial14 && !isFgWithFor && !isFgLetterheadOnly) {
    return slots;
  }
  const right = 573;
  const width = 220;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 804,
    width,
    height: 12,
    size: 12,
    color: '#0F4D96',
    align: 'right',
  };
  // Contact stack above title-bar rule (~739); pin letterhead includes WEB.
  const pinYs = [793, 783, 773, 763, 753];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 8,
    size: 8,
    color: '#0F4D96',
    align: 'right' as const,
  }));
  // FG Format-7 / 7-INR: pin left issuer name (not "For …") beside AUTHORIZED SIGNATURE.
  const fg7NameOnly = /^FG_INVOICE_FORMAT7_(INR_RPM_REF_897|RPM_REF_894)$/i.test(code)
    ? {
        x: /^FG_INVOICE_FORMAT7_INR_RPM_REF_897$/i.test(code) ? 37 : 33,
        y: /^FG_INVOICE_FORMAT7_INR_RPM_REF_897$/i.test(code) ? 42 : 46.7,
        width: 200,
        height: 9,
        size: 9,
        color: '#000000',
        align: 'left' as const,
      }
    : null;
  return {
    ...slots,
    logo: {
      x: 28,
      y: 770,
      width: 78,
      height: 40,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    signatureBy: isFgLetterheadOnly
      ? fg7NameOnly
      : {
          x: 429.6,
          // FG Format1 pin For-line @46.4; Format2/3/4/8 + official 14/15/17 @41.4.
          y: /^FG_INVOICE_FORMAT1_RPM_REF_443$/i.test(code) ? 46.4 : 41.4,
          width: 140,
          height: 9,
          size: 9,
          color: '#000000',
          align: 'left',
        },
    headerBand: slots.headerBand || {
      x: 22,
      y: 742.9,
      width: 551,
      height: 77.1,
    },
  };
}

/**
 * FG_INVOICE_FORMAT6: Format-1-class image/vector letterhead (company @811.7
 * size 15.8 + crumbs @800.4→782.3) + FOR {org} @383.3,131.7. Measured company
 * width ~54 clips the name; addressLines overlap company; party wipes leak.
 */
export function normalizeFgInvoiceFormat6BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!FG_INVOICE_FORMAT6_CLASS.test(slots.code || '')) return slots;
  const right = 575;
  const width = 280;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 811.7,
    width,
    height: 12,
    size: 15.8,
    color: '#0F4D96',
    align: 'right',
  };
  const pinYs = [800.4, 791.4, 782.3, 773.2];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7.9,
    size: 7.9,
    color: '#000000',
    align: 'right' as const,
  }));
  return {
    ...slots,
    logo: {
      x: 27.4,
      y: 779.5,
      width: 82,
      height: 39.6,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    signatureBy: {
      x: 383.3,
      y: 131.7,
      width: 180,
      height: 10,
      size: 9,
      color: '#000000',
      align: 'left',
    },
    headerBand: slots.headerBand || {
      x: 22,
      y: 742.9,
      width: 551,
      height: 77.1,
    },
  };
}

/**
 * Catch-all for FG RPM / Land-Freight portrait invoices with Format-14 image
 * letterhead (logo left + company right ~804 w≥180, empty addressLines). Rebuilds
 * contact crumbs + letterhead-only wipes so live org chrome replaces FRESA image text.
 * Does not invent For-signature chips (pin-specific).
 */
export function normalizeFgRpmInvoiceEmptyLetterheadSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  const code = slots.code || '';
  if (!isRpmInvoiceMeasuredCode(code)) return slots;
  if (
    FG_INVOICE_FORMAT14_WITH_FOR_SIG.test(code) ||
    FG_INVOICE_FORMAT14_LETTERHEAD_ONLY.test(code) ||
    FG_INVOICE_FORMAT6_CLASS.test(code)
  ) {
    return slots;
  }
  // Rotate-90 India tax twins — Format-2 normalizer owns those.
  if (
    /^FG_TAX_INVOICE_INDIA_FORMAT1_RPM_REF_796$|^FG_TAX_INVOICE_INDIA_RPM_REF_237$/i.test(
      code,
    )
  ) {
    return slots;
  }
  const logo = slots.logo;
  const company = slots.company;
  if (!logo || !company) return slots;
  const narrowCompany = (company.width || 0) < 160;
  if (!narrowCompany && (slots.addressLines || []).length > 0) return slots;
  if (!narrowCompany && (company.width || 0) < 180) return slots;
  if ((company.y || 0) < 760 || (company.y || 0) > 840) return slots;

  const right = Math.min(
    578,
    Math.max((company.x || 353) + (company.width || 220), 573),
  );
  const width = Math.min(Math.max(280, company.width || 280), Math.max(180, right - 120));
  const companyY = company.y || 804;
  const rebuiltCompany: ReportBrandingBox = {
    ...company,
    x: right - width,
    width,
    height: company.height || 12,
    size: company.size || 12,
    color: company.color || '#0F4D96',
    align: 'right',
  };
  // ~10–11pt leading under company; stay above typical title bar (~740).
  const pinYs = [companyY - 11, companyY - 21, companyY - 31, companyY - 41, companyY - 51].filter(
    (y) => y >= 742,
  );
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 8,
    size: 8,
    color: '#0F4D96',
    align: 'right' as const,
  }));
  return {
    ...slots,
    logo: {
      x: logo.x < 120 ? logo.x : 28,
      y: logo.y >= 760 ? logo.y : 770,
      width: logo.width || 78,
      height: logo.height || 40,
    },
    company: rebuiltCompany,
    addressLines,
    companyWipes: [rebuiltCompany, ...addressLines],
    headerBand: slots.headerBand || {
      x: 22,
      y: Math.min(742.9, companyY - 61),
      width: 551,
      height: Math.max(60, companyY - (Math.min(742.9, companyY - 61)) + 12),
    },
  };
}

/**
 * Format-1-class stack with clipped company width (~54): Land Freight / Outstanding /
 * Proforma RPM Format-1. Rebuild full-width right letterhead like Format-6 / Format-1.
 */
export function normalizeFgRpmInvoiceFormat1StackSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  const code = slots.code || '';
  if (
    !/^(LAND_FREIGHT_TRANSPORTATION_INVOICE|OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES|PROFORMA_INVOICE_FORMAT_1_RPM_)/i.test(
      code,
    )
  ) {
    return slots;
  }
  // Official Proforma All Charges / Format-1 twins already use Format-1 normalizer.
  if (
    /^PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT$|^PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES$/i.test(
      code,
    )
  ) {
    return slots;
  }
  const right = 575;
  const width = 222;
  const companyY = slots.company?.y && slots.company.y >= 800 ? slots.company.y : 811.7;
  const company: ReportBrandingBox = {
    x: right - width,
    y: companyY,
    width,
    height: 12,
    size: 15.8,
    color: '#0F4D96',
    align: 'right',
  };
  const pinYs = [companyY - 11.3, companyY - 20.3, companyY - 29.4].map((y) => round(y));
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y,
    width,
    height: 7.9,
    size: 7.9,
    color: '#000000',
    align: 'right' as const,
  }));
  return {
    ...slots,
    logo: slots.logo || {
      x: 27.4,
      y: 779.5,
      width: 82,
      height: 39.6,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: slots.headerBand || {
      x: 22,
      y: 742.9,
      width: 551,
      height: 77.1,
    },
  };
}

/**
 * FG Tax Invoice India Format-5: has addressLines but companyWipes often include
 * party cells. Rebuild letterhead-only chrome at pin baselines.
 */
export function normalizeFgTaxInvoiceIndiaFormat5BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^FG_TAX_INVOICE_INDIA_FORMAT5_RPM_REF_1009$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 573;
  const width = 220;
  // JOB NO. @785.5 / INVOICE NO. @768.5 sit in the top-right meta column.
  // Keep org chrome above that band so address wipes never erase those labels.
  const company: ReportBrandingBox = {
    x: right - width,
    y: 800,
    width,
    height: 12,
    size: 12,
    color: '#0F4D96',
    align: 'right',
  };
  const addressLines: ReportBrandingBox[] = [790, 780].map((y) => ({
    x: 112,
    y: round(y),
    width: 230,
    height: 8,
    size: 8,
    color: '#0F4D96',
    align: 'left' as const,
  }));
  return {
    ...slots,
    logo: slots.logo || { x: 28, y: 770, width: 78, height: 40 },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
  };
}

/**
 * INVOICE_REPORT_FORMAT_13 (Standard Invoice USA): pin letterhead is LEFT stack
 * (company @16.6,807.2 size 15.8 + DUBAI crumbs @786.9/777.8) above INVOICE
 * title @734.9; logo top-right @492.6×781.8. Measured slots wrongly put company
 * RIGHT near the logo and addressLines are tiny right fragments; companyWipes
 * include BILL TO samples. Rebuild left letterhead-only chrome + pin logo.
 */
export function normalizeInvoiceFormat13BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA$/i.test(slots.code || '')) {
    return slots;
  }
  const company: ReportBrandingBox = {
    x: 16.6,
    y: 807.2,
    width: 240,
    height: 14,
    size: 15.8,
    color: '#000000',
    align: 'left',
  };
  // Pin has 2 DUBAI rows; live org needs more room above INVOICE @734.9.
  const pinYs = [786.9, 777.8, 768.7, 759.6];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: 16.6,
    y: round(y),
    width: 280,
    height: 7.9,
    size: 7.9,
    color: '#000000',
    align: 'left' as const,
  }));
  return {
    ...slots,
    logo: {
      x: 492.6,
      y: 781.8,
      width: 82,
      height: 39.6,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: slots.headerBand || {
      x: 16,
      y: 745,
      width: 460,
      height: 80,
    },
  };
}

/**
 * INVOICE_REPORT_FORMAT_16 (Standard Tax Invoice Preprinted): pin is 595×842
 * with image-only letterhead (no extractable FRESA name above TAX INVOICE
 * @699.3). Measured slots: logo @24×786, company @353,820 size 12 blue w=220;
 * addressLines empty; companyWipes wrongly include Client FRESA @684.7 / Phone
 * @667.1. Pin footer strip is @84.1 (not default y=22) with Powered By @402 —
 * wrong footer Y doubles Printed By. Rebuild letterhead-only chrome + pin footer.
 */
export function normalizeInvoiceFormat16BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (
    !/^INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED$/i.test(
      slots.code || '',
    )
  ) {
    return slots;
  }
  const right = 573;
  const width = 220;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 820,
    width,
    height: 12,
    size: 12,
    color: '#0F4D96',
    align: 'right',
  };
  // Contact stack above TAX INVOICE @699.3 / letterhead rule.
  const pinYs = [809, 798, 787, 776, 765];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 8,
    size: 8,
    color: '#0F4D96',
    align: 'right' as const,
  }));
  return {
    ...slots,
    logo: slots.logo || {
      x: 24,
      y: 786,
      width: 82,
      height: 40,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: slots.headerBand || {
      x: 20,
      y: 710,
      width: 555,
      height: 120,
    },
    footer: {
      printedByLabel: {
        x: 22,
        y: 84.1,
        width: 48,
        height: 7,
        size: 7,
        color: '#000000',
      },
      printedByValue: {
        x: 63,
        y: 84.1,
        width: 120,
        height: 7,
        size: 7,
        color: '#101010',
      },
      printedDateLabel: {
        x: 245.2,
        y: 84.1,
        width: 55,
        height: 7,
        size: 7,
        color: '#000000',
      },
      printedDateValue: {
        x: 288,
        y: 84.1,
        width: 100,
        height: 7,
        size: 7,
        color: '#101010',
      },
      pageLabel: {
        x: 517.8,
        y: 84.1,
        width: 70,
        height: 7,
        size: 7,
        color: '#000000',
      },
      poweredByWipe: {
        x: 400,
        y: 82,
        width: 120,
        height: 11,
        size: 7,
      },
    },
  };
}

/**
 * INVOICE_REPORT_FORMAT_18 (Land Freight) / FORMAT_19 (Debit Note Vietnam):
 * twin Format-3-class letterheads (company @811.7 size 15.8 + Chennai/Tamil/WEB
 * @800.4→782.3) above the title bar (VAT @760.3 / DEBIT NOTE @759.2). Measured
 * addressLines are tiny fragments; Format-19 also mis-slots the DEBIT NOTE
 * title @759.2 into addressLines/companyWipes. Rebuild letterhead-only chrome.
 */
export function normalizeInvoiceFormat18BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (
    !/^INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE$|^INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM$/i.test(
      slots.code || '',
    )
  ) {
    return slots;
  }
  const right = 575;
  const width = 222;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 811.7,
    width,
    height: 12,
    size: 15.8,
    color: '#0F4D96',
    align: 'right',
  };
  // Pin crumbs @800.4→782.3 leave ~22pt above VAT/TAX INVOICE @760.3 — keep that
  // band empty (a 4th line @773.3 collapsed the header padding).
  const pinYs = [800.4, 791.4, 782.3];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7.9,
    size: 7.9,
    color: '#000000',
    align: 'right' as const,
  }));
  return {
    ...slots,
    logo: slots.logo || {
      x: 27.4,
      y: 784.6,
      width: 82,
      height: 39.6,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
  };
}

/**
 * INVOICE_REPORT_FORMAT_12 (Standard Invoice Preprinted): pin is 615×793 with
 * preprinted letterhead (no extractable FRESA name/address). Measured slots:
 * logo @24×737, company @373,771 size 10 blue w=220; addressLines empty;
 * companyWipes wrongly include left party FRESA @675.6 / Phone @650.5.
 * Rebuild letterhead-only chrome (contact stack under company above body ~677).
 */
export function normalizeInvoiceFormat12BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 593;
  const width = 220;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 771,
    width,
    height: 10,
    size: 10,
    color: '#0F4D96',
    align: 'right',
  };
  // Contact baselines (~11pt), last row stays above body (~677).
  const pinYs = [758, 747, 736, 725, 714];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 8,
    size: 8,
    color: '#0F4D96',
    align: 'right' as const,
  }));
  return {
    ...slots,
    logo: slots.logo || {
      x: 24,
      y: 737,
      width: 82,
      height: 40,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: slots.headerBand || {
      x: 20,
      y: 700,
      width: 575,
      height: 85,
    },
  };
}

/**
 * INVOICE_REPORT_FORMAT_11 (Standard Invoice Land): pin is portrait A4 twin of
 * Format-3 letterhead (company @811.7 size 15.8 + crumbs @800.4→764.3 WEB)
 * above TAX INVOICE bar (~732). Measured company width is clipped (157 vs pin
 * 257); addressLines are tiny fragments; companyWipes include Bill To /
 * Consignee FRESA samples. Rebuild Format-3-class letterhead-only chrome.
 */
export function normalizeInvoiceFormat11BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND$/i.test(slots.code || '')) {
    return slots;
  }
  const right = 575;
  const width = 257;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 811.7,
    width,
    height: 12,
    size: 15.8,
    color: '#0F4D96',
    align: 'right',
  };
  const pinYs = [800.4, 791.4, 782.3, 773.3, 764.3];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7.9,
    size: 7.9,
    color: '#000000',
    align: 'right' as const,
  }));
  return {
    ...slots,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
  };
}

/**
 * INVOICE_REPORT_FORMAT_3 (Summary Invoice) / FORMAT_21 (Warehouse Invoice):
 * twin letterheads — company @811.7 size 15.8 + crumbs @800.4→764.3 WEB above
 * the title bar (~y 732). Measured address slots are tiny right-aligned
 * fragments that clip live hub/phone/email; companyWipes wrongly include
 * Client/Bill To samples. Rebuild full-width stack; letterhead-only wipes.
 * Format-21 also invents Printed By @22 while pin User/Powered strip is @208.
 */
export function normalizeInvoiceFormat3BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  const isFmt21 = /^INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE$/i.test(
    slots.code || '',
  );
  if (
    !/^INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE$/i.test(slots.code || '') &&
    !isFmt21
  ) {
    return slots;
  }
  const right = 575;
  const width = 257;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 811.7,
    width,
    height: 12,
    size: 15.8,
    color: '#0F4D96',
    align: 'right',
  };
  // Pin contact baselines (≈9pt leading), WEB on the last row.
  const pinYs = [800.4, 791.4, 782.3, 773.3, 764.3];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7.9,
    size: 7.9,
    color: '#000000',
    align: 'right' as const,
  }));
  return {
    ...slots,
    logo: slots.logo || {
      x: 27.4,
      y: 775.6,
      width: 82,
      height: 39.6,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    ...(isFmt21
      ? {
          footer: {
            printedByLabel: null,
            printedByValue: null,
            printedDateLabel: null,
            printedDateValue: null,
            pageLabel: null,
            poweredByWipe: {
              x: 16,
              y: 200,
              width: 560,
              height: 18,
            },
          },
        }
      : {}),
  };
}

/**
 * INVOICE_REPORT_FORMAT_1: pin letterhead is a right stack under the company
 * name (city / region / web @ 800.4 / 791.4 / 782.3, size 7.9). Measured
 * address slots are tiny fragments — rebuild a full-width 3-line stack above
 * the letterhead rule (~y 780.4) and blue TAX INVOICE bar (~y 759).
 */
export function normalizeInvoiceFormat1BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  // Format-20 Tax Invoice India + Proforma All Charges twins share the Format-1
  // letterhead (company @811.7 size 15.8 + crumbs @800.4→782.3 above title bar).
  // Measured addressLines are tiny fragments (width ~5 clips hub to "Q");
  // companyWipes wrongly include Bill To / Shipper samples.
  const code = slots.code || '';
  const isProformaFmt1 =
    /^PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES$/i.test(code);
  const isProformaFmt2 =
    /^PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES$/i.test(code);
  const isProformaAllCharges =
    /^PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT$/i.test(code);
  if (
    !/^INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA$|^INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA$/i.test(
      code,
    ) &&
    !isProformaAllCharges &&
    !isProformaFmt1 &&
    !isProformaFmt2
  ) {
    return slots;
  }
  const right = 575;
  // Pin company run: x≈352.9, width≈222, size 15.8 @ y 811.7.
  const width = 222;
  const company: ReportBrandingBox = {
    x: right - width,
    y: 811.7,
    width,
    // Wipe band above the baseline only — keep height modest so pad-overlap
    // checks do not collide with hub @800.4. Draw size stays pin 15.8.
    height: 12,
    size: 15.8,
    color: '#0F4D96',
    align: 'right',
  };
  // Pin contact baselines (≈9pt leading). Keep hub/phone/email above rule y≈780.4
  // and clear of company so addressSlots filter does not drop the first line.
  const pinYs = [800.4, 791.4, 782.3];
  const addressLines: ReportBrandingBox[] = pinYs.map((y) => ({
    x: right - width,
    y: round(y),
    width,
    height: 7.9,
    size: 7.9,
    color: '#000000',
    align: 'right' as const,
  }));
  // Proforma User/Powered strip on coloured chips (white ink):
  // All Charges @242.5 / Format-1 @236.8 / Format-2 @416.0.
  const userStripY = isProformaAllCharges
    ? 242.5
    : isProformaFmt1
      ? 236.8
      : isProformaFmt2
        ? 416.0
        : null;
  const proformaFooter =
    userStripY != null
      ? {
          printedByLabel: {
            x: 22,
            y: userStripY,
            width: 55,
            height: 7,
            size: 7,
            color: '#FFFFFF',
          },
          printedByValue: {
            x: 81.5,
            y: userStripY,
            width: 140,
            height: 7,
            size: 7,
            color: '#FFFFFF',
          },
          printedDateLabel: {
            x: 230,
            y: userStripY,
            width: 70,
            height: 7,
            size: 7,
            color: '#FFFFFF',
          },
          printedDateValue: {
            x: 300,
            y: userStripY,
            width: 120,
            height: 7,
            size: 7,
            color: '#FFFFFF',
          },
          pageLabel: null,
          poweredByWipe: null,
        }
      : undefined;
  return {
    ...slots,
    logo: slots.logo || {
      x: 27.4,
      y: 784.6,
      width: 82,
      height: 39.6,
    },
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    ...(proformaFooter ? { footer: proformaFooter } : {}),
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_26 (rpm_ref_653 / Jasper 26 / MTD BILL OF LADING):
 * pin HAS a top-right logo above the issuer company block. Measured phone wipe
 * @315.5×242 spans toward V 299.5 and the invented Printed By strip @ y≈22
 * erases "(TERMS CONTINUED ON BACK HEREOF)". Keep chrome above the legal
 * floor (~640) and clear footer slots.
 */
export function normalizeHblDraftFormat26BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_26$/i.test(slots.code || '')) return slots;

  // Cap logo under the B/L Number chip floor (H 785.5).
  const logo = slots.logo
    ? {
        x: 380,
        y: 720,
        width: 130,
        height: 58,
      }
    : null;
  const company: ReportBrandingBox = {
    x: 380.8,
    y: 713.5,
    width: 160,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub / phone / email — stay above Notify|legal floor (H 640.5 / legal @633.7).
  const addressLines: ReportBrandingBox[] = [
    {
      x: 380.8,
      y: 702.7,
      width: 160,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 380.8,
      y: 692,
      width: 180,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 380.8,
      y: 681.3,
      width: 180,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    signatureBy: {
      x: 370,
      y: 105.4,
      width: 180,
      height: 9,
      size: 9,
      color: '#000000',
      align: 'left',
    },
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_27 (rpm_ref_655 / Jasper 27): pin HAS a logo @301×685
 * with issuer company to its right (FRESA DEMO INDIA @423,749.5). Measured
 * `company` wrongly landed on the delivery-agent block @304,614.5, and an
 * addressLine sat on "No.of Original B/L(s) issued" @440,556.5 — those wipes
 * nick routing labels / H 565.5 and crowd Consignee. Invented Printed By @ y≈22
 * is not on the pin. Keep chrome in the issuer strip above LCL-FCL (~641.5).
 */
export function normalizeHblDraftFormat27BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_27$/i.test(slots.code || '')) return slots;

  const logo = slots.logo
    ? {
        x: 301,
        y: 685.1,
        width: 120,
        height: 57.9,
      }
    : null;
  // Issuer name to the right of the logo, under the B/L chip floor (H 786).
  const company: ReportBrandingBox = {
    x: 423,
    y: 749.5,
    width: 145,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub / phone / email — stay above LCL-FCL / delivery-agent floor (~641.5).
  const addressLines: ReportBrandingBox[] = [
    {
      x: 423,
      y: 738.7,
      width: 145,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 423,
      y: 728,
      width: 145,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 423,
      y: 717.3,
      width: 145,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Also clear pin Registered No. value under the logo (Fresa MTO id).
  const registeredWipe: ReportBrandingBox = {
    x: 423,
    y: 674.4,
    width: 145,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, registeredWipe],
    issuerCompany: company,
    issuerAddressLines: addressLines,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_40 (rpm_ref_717 / Jasper 40 / MULTI-MODAL):
 * pin HAS a logo @374×712 with issuer company UNDER it (FRESA DEMO INDIA
 * @380.8,690.7) and contact stack below (@385→658). Measured phone wipe
 * @315.5×647.9 width 242 can nick party|agent V 299.5; companyWipes must
 * clear Delivery Agent FRESA sample @609.5/600.1 only — a tall wipe into
 * y≈622.7 made `overlapsBrandingChromeBox` skip the "Destination Agent"
 * label entirely. Invented Printed By @ y≈22 is not on the pin (would erase
 * AUTHORISED SIGNATORY @24.7). Signature is "For FRESA DEMO…" @301,82.5.
 * Keep chrome above Destination Agent floor (H 629.5).
 */
export function normalizeHblDraftFormat40BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_40$/i.test(slots.code || '')) return slots;

  const logo = slots.logo
    ? {
        x: 374,
        y: 712,
        width: 126.4,
        height: 61,
      }
    : null;
  // Issuer name under the logo (pin FRESA DEMO INDIA PVT LTD @380.8,690.7).
  const company: ReportBrandingBox = {
    x: 380.8,
    y: 690.7,
    width: 180,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub / phone / email — under company, above Destination Agent floor (H 629.5).
  const addressLines: ReportBrandingBox[] = [
    {
      x: 385,
      y: 680,
      width: 175,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 385,
      y: 669.3,
      width: 175,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 385,
      y: 658.6,
      width: 175,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Clear pin phone/email run + Delivery Agent FRESA sample values only.
  // Keep wipe tops ≤616 so pad=3 cannot overlap label "Destination Agent" @622.7.
  const phoneWipe: ReportBrandingBox = {
    x: 315.5,
    y: 647.9,
    width: 242,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  const agentValueWipes: ReportBrandingBox[] = [
    {
      x: 303,
      y: 609.5,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 303,
      y: 600.1,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @301,82.5.
  const signatureBy: ReportBrandingBox = {
    x: 301,
    y: 82.5,
    width: 200,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, phoneWipe, ...agentValueWipes],
    // Do not set issuerCompany — same box as `company` would double-stamp the name.
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_44 (rpm_ref_771 / Combined Transport BILL OF LADING):
 * pin HAS a logo @375×732 (124.3×60) with issuer under it (FRESA DEMO INDIA
 * @380.8,723.5 + Chrompet/phone) AND Agent at Destination (FRESA DEMO DUBAI
 * @303,628.5). Measured addressLines wrongly included Vessel / Voyage No.
 * @567.5 — those wipes erase routing labels. Phone wipe @315.5×680.6 width 242
 * can nick party|agent V 299.5. Invented Printed By @ y≈22 nicks Place and
 * Date / DRAFT. Signature is "By FRESA DEMO…" @330,66.5. Keep agent contact
 * above routing floor (H 577.5) and right of V 299.5.
 */
export function normalizeHblDraftFormat44BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_44$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 375,
    y: 732,
    width: 124.3,
    height: 60,
  };
  // Issuer name under the logo (pin FRESA DEMO INDIA PVT LTD @380.8,723.5).
  const issuerCompany: ReportBrandingBox = {
    x: 380.8,
    y: 723.5,
    width: 180,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Tel / Email under issuer — never wipe into Agent band (H 651.5).
  const issuerAddressLines: ReportBrandingBox[] = [
    {
      x: 385,
      y: 712.7,
      width: 175,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 385,
      y: 702,
      width: 175,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Agent at Destination value stack (pin FRESA DEMO DUBAI @303,628.5).
  const company: ReportBrandingBox = {
    x: 303,
    y: 628.5,
    width: 250,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email only — never wipe Vessel / Voyage No. @567.5.
  // Keep wipe tops ≤638 so pad cannot overlap label "Agent at Destination" @641.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 303,
      y: 617.7,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 303,
      y: 607,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Clear pin Chrompet / INDIA / Tamilnadu + long phone/email run (clamp x≥301).
  const issuerSampleWipes: ReportBrandingBox[] = [
    {
      x: 385,
      y: 691.3,
      width: 175,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 315.5,
      y: 680.6,
      width: 242,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "By FRESA DEMO INDIA PVT LTD" @330,66.5.
  const signatureBy: ReportBrandingBox = {
    x: 330,
    y: 66.5,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [
      issuerCompany,
      ...issuerAddressLines,
      company,
      ...addressLines,
      ...issuerSampleWipes,
    ],
    issuerCompany,
    issuerAddressLines,
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_45 (rpm_ref_776 / Jasper 45 NON NEGOTIABLE):
 * pin HAS a large logo @300×661.24 (275×132.76) in the right letterhead cell
 * under the B/L chip, plus Delivery Agent ("For Delivery of Goods…") at
 * FRESA DEMO DUBAI @303,632.5. Measured logo was null; invented Printed By
 * @ y≈22 nicks RECEIVED legal / AS CARRIER. No issuer under logo (logo fills
 * the cell). Keep agent contact above routing floor (H 564.5) and right of
 * V 299.5. Carrier name under Signed By is restamped in bound chrome (not
 * "By …" signatureBy).
 */
export function normalizeHblDraftFormat45BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_45$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 300,
    y: 661.24,
    width: 275,
    height: 132.76,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @303,632.5).
  const company: ReportBrandingBox = {
    x: 303,
    y: 632.5,
    width: 250,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email only — never wipe Subject further / Place of Receipt @556.5.
  // Keep wipe tops ≤642 so pad cannot overlap "For Delivery…" @644.6.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 303,
      y: 623.1,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 303,
      y: 613.8,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_50 (rpm_ref_789 / DRAFT HBL):
 * pin HAS a logo @301×698.7 (69×33.3) beside CARRIER letterhead (FRESA DEMO
 * INDIA @372,732.4), Destination Agent @311,634.5, and signature "For FRESA…"
 * @256/275,44.5 + "(as agents on behalf of carrier)". Measured issuerCompany
 * wrongly sat on Destination Agent; invented Printed By @ y≈22 nicks as-agents
 * line. Keep Destination Agent contact above Place of Receipt floor (H 576.5)
 * and right of V 300.5; carrier Tel/Email above H 654.5.
 */
export function normalizeHblDraftFormat50BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_50$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 301,
    y: 698.7,
    width: 69,
    height: 33.3,
  };
  // Carrier name right of logo (pin FRESA DEMO INDIA PVT LTD @372,732.4).
  const issuerCompany: ReportBrandingBox = {
    x: 372,
    y: 732.4,
    width: 190,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  // Tel / Email under carrier — stay above Destination Agent band (H 654.5).
  const issuerAddressLines: ReportBrandingBox[] = [
    {
      x: 372,
      y: 712,
      width: 190,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 372,
      y: 702,
      width: 190,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Destination Agent value stack (pin FRESA DEMO DUBAI @311,634.5).
  const company: ReportBrandingBox = {
    x: 311,
    y: 634.5,
    width: 250,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email — keep tops ≤643 so pad cannot overlap DESTINATION AGENT @646.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 311,
      y: 625.1,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 311,
      y: 615.8,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Clear Fresa Mumbai / INDIA crumbs under carrier name.
  const issuerSampleWipes: ReportBrandingBox[] = [
    {
      x: 370,
      y: 688,
      width: 200,
      height: 40,
      size: 7,
      color: '#000000',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @256/275,44.5.
  const signatureBy: ReportBrandingBox = {
    x: 256,
    y: 44.5,
    width: 220,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [
      issuerCompany,
      ...issuerAddressLines,
      company,
      ...addressLines,
      ...issuerSampleWipes,
    ],
    issuerCompany,
    issuerAddressLines,
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_49 (rpm_ref_787 / HOUSE BILL OF LADING):
 * pin HAS a logo @361×631 (151.2×73), issuer under logo @380.8,619.8, Delivery
 * Agent under "For Delivery of Goods Please Apply to" @41,77.5, and signature
 * value under "For and on behalf of" @403,99.5 (name only — not By/For prefix).
 * Invented Printed By @ y≈22 nicks As Agent. Arimo disclaimer truncates mid
 * sentence. Keep agent contact above outer H 20 and left of V 399.5; issuer
 * contact above HOUSE BILL (~580).
 */
export function normalizeHblDraftFormat49BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_49$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 361,
    y: 631,
    width: 151.2,
    height: 73,
  };
  // Issuer under logo (pin FRESA DEMO INDIA PVT LTD @380.8,619.8).
  const issuerCompany: ReportBrandingBox = {
    x: 380.8,
    y: 619.8,
    width: 180,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Tel / Email under issuer — stay above HOUSE BILL OF LADING @539.5.
  const issuerAddressLines: ReportBrandingBox[] = [
    {
      x: 381,
      y: 608,
      width: 175,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 381,
      y: 597,
      width: 175,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Delivery Agent under For Delivery… (pin FRESA DEMO DUBAI @41,77.5).
  const company: ReportBrandingBox = {
    x: 41,
    y: 77.5,
    width: 340,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email — keep tops ≤90 so pad cannot overlap For Delivery @92.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 41,
      y: 66.7,
      width: 340,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 41,
      y: 56,
      width: 340,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Clear Fresa Mumbai / INDIA crumbs + long phone run under logo.
  const issuerSampleWipes: ReportBrandingBox[] = [
    {
      x: 380,
      y: 607.5,
      width: 175,
      height: 8,
      size: 7,
      color: '#000000',
    },
    {
      x: 318,
      y: 585,
      width: 240,
      height: 10,
      size: 7,
      color: '#000000',
    },
  ];
  // Pin value under "For and on behalf of" — org name only @403,99.5.
  const signatureBy: ReportBrandingBox = {
    x: 403,
    y: 99.5,
    width: 160,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [
      issuerCompany,
      ...issuerAddressLines,
      company,
      ...addressLines,
      ...issuerSampleWipes,
    ],
    issuerCompany,
    issuerAddressLines,
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_48 (rpm_ref_786 / Combined Transport BILL OF LADING):
 * pin HAS a logo @302×661.8 (265×125.2) above mid-right RECEIVED, DRAFT
 * @537.7,810, Delivery Agent at BOTTOM LEFT (FRESA DEMO DUBAI @23,169.4), and
 * signature "For, FRESA…" @312.8,107.5. Measured company/addressLines wrongly
 * sat on title/Booking/BL chips; logo was null; invented Printed By @ y≈22
 * nicks bottom carriage-by-sea terms / E-mail crumb. Keep agent contact above
 * signature floor (H 101.5) and left of V 200.5.
 */
export function normalizeHblDraftFormat48BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_48$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 302,
    y: 661.8,
    width: 265,
    height: 125.2,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @23,169.4) — left.
  const company: ReportBrandingBox = {
    x: 23,
    y: 169.4,
    width: 170,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email only — never wipe Freight Paid At / Number of Original.
  // Keep wipe tops ≤180 so pad cannot overlap label "Delivery Agent" @182.4.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 23,
      y: 158.7,
      width: 170,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 23,
      y: 148,
      width: 170,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For, FRESA DEMO INDIA PVT LTD" starts @312.8,107.5.
  const signatureBy: ReportBrandingBox = {
    x: 312.8,
    y: 107.5,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Clear Fresa sales@fresa.io footer crumb.
  const fresaEmailWipe: ReportBrandingBox = {
    x: 240,
    y: 20,
    width: 160,
    height: 12,
    size: 8,
    color: '#000000',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, fresaEmailWipe],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_47 (rpm_ref_785 / MULTI-MODAL TRANSPORT DOCUMENT):
 * pin HAS a logo @385×721 (101.5×49), mid-right Taken-in-charge legal above
 * Delivery Agent (FRESA DEMO DUBAI @304,555.5), and signature "For FRESA…"
 * @312,97.5. Measured addressLines wrongly included Place of Delivery / Modes
 * @510.5 / FCL @497.5. Invented Printed By @ y≈22 nicks Authorised Signatory.
 * Keep agent contact above routing floor (H 519.5) and right of V 299.5.
 */
export function normalizeHblDraftFormat47BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_47$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 385,
    y: 721,
    width: 101.5,
    height: 49,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @304,555.5).
  const company: ReportBrandingBox = {
    x: 304,
    y: 555.5,
    width: 250,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email only — never wipe Place of Delivery @510.5 / Modes / FCL.
  // Keep wipe tops ≤564 so pad cannot overlap label "Delivery Agent" @566.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 304,
      y: 544.7,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 534,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @312,97.5.
  const signatureBy: ReportBrandingBox = {
    x: 312,
    y: 97.5,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Clear Fresa Mumbai phone crumb under logo (pad-safe above legal).
  const letterheadWipe: ReportBrandingBox = {
    x: 320.4,
    y: 694.8,
    width: 233.2,
    height: 7,
    size: 7,
    color: '#000000',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, letterheadWipe],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_66 (rpm_ref_916 / DRAFT BILL OF LADING, 595×862):
 * pin HAS a small logo @21×802 (78.7×38) left of DRAFT title. Org chrome is
 * 6. DELIVERY AGENT (name + city + Tel/Email) — no issuer letterhead. Measured
 * addressLines wrongly included POINT STATE OF ORIGIN @661.5/648.5; invented
 * Printed By; signatureBy null (pin has AS AGENT FOR THE CARRIER, no For/By
 * org); hblNo fieldSlot on title; shipper fieldSlot on legal. Keep agent
 * contact above POINT STATE @661.5 / below label @726.7 and right of V 297.
 */
export function normalizeHblDraftFormat66BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_66$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 21,
    y: 802,
    width: 78.7,
    height: 38,
  };
  // Delivery Agent value stack (pin FRESA DEMO @299,716.5 → EMAIL @688.4).
  const company: ReportBrandingBox = {
    x: 299,
    y: 716.5,
    width: 268,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on pin baselines (~9.4pt) — never leave a sparse gap that
  // parks "Office …" on the cell floor. Stay above POINT STATE @661.5 / H 669.5
  // right; wipe tops ≤722 so pad cannot overlap "6. DELIVERY AGENT" @726.7.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 299,
      y: 707.1,
      width: 268,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 299,
      y: 697.8,
      width: 268,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 299,
      y: 688.4,
      width: 268,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_86 (rpm_ref_1022 / DRAFT HBL Jasper 86):
 * pin HAS logo @324×686 (248.57×120) mid-right above Received legal. Org chrome is
 * "Party to contact for cargo release" (name + hub + Tel/Email) @325,575.5 under
 * label @586.5. Measured company sat top-right letterhead @353,812; addressLines on
 * BL PLMAAJEA @464,777.5; invented Printed By; signature "For FRESA…" @399,51.5.
 * Keep agent contact above routing floor (H 521.5) / below label @586.5 and right
 * of V 320.5. issuer null; empty footer (no invented Printed By).
 */
/**
 * HBL_DRAFT_REPORT_FORMAT_92 (rpm_ref_1039 / HBL Draft Jasper 92 / BILL OF LADING):
 * pin HAS logo @332×632 (215.43×104) mid-right above FOR DELIVERY PLEASE CONTACT.
 * Org chrome is FOR DELIVERY contact (name + hub + Tel/Email) @311,605.5 under label
 * @618.5 — NOT top-right letterhead / Booking-BL chips. Measured branding risked
 * company on title chips; invented Printed By; parties still pin demo (4G / AL NASER);
 * signature is org name @293,71.3 above pin BY @299.7 (not "By {org}" glue);
 * DRAFT @277,242.4; Booking/BL chips. Keep agent contact above H 554.5 / below label
 * @618.5 and right of V 307.5. issuer null; empty footer (no invented Printed By).
 */
/**
 * HBL_DRAFT_REPORT_FORMAT_102 (rpm_ref_1092 / MULTIMODAL TRANSPORT DOCUMENT / Jasper 102):
 * pin has NO logo image. Org chrome is Delivery Agent (name + hub + Tel/Email)
 * @304,555.5 under label @566.5 — NOT title/MTD/Ref chips and NOT mid-right
 * Mumbai/Phone/Registration letterhead (Fresa identity to strip). Invented Printed By
 * risk; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); signature "FOR FRESA…"
 * @439.5,97.5. Keep agent contact above H 519.5 / below label @566.5 and right of
 * V 299.5. issuer null; empty footer (no invented Printed By). Pin has NO outer Vs.
 */
/**
 * HBL_DRAFT_REPORT_FORMAT_107 (rpm_ref_1137 / BILL OF LADING / Jasper 107):
 * pin HAS logo @363×702 (149.14×72) mid-right above Received legal. Pin has NO
 * Delivery/Destination Agent contact slot and NO under-logo company text —
 * mid-right below logo is legal only. Org chrome is logo only — NOT title /
 * Bill/Lading Number chips / CREATED band (measured company under logo is the
 * defect in PdfReadyModal: Zoyan under King Fisher). Invented Printed By risk;
 * parties still pin demo (DEMO-SHIPPER / DEMO STEEL). signatureBy null (pin has
 * AS CARRIER label only — no For/By org). issuer null; company null; empty
 * footer (no invented Printed By). Pin has NO outer Vs.
 */
export function normalizeHblDraftFormat107BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_107$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 363,
    y: 702,
    width: 149.14,
    height: 72,
  };
  return {
    ...slots,
    logo,
    company: null,
    addressLines: [],
    companyWipes: [],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_109 (rpm_ref_1156 / BILL OF LADING / Jasper 109):
 * pin HAS logo @21×771 (82.86×40) top-left above Exporter. Org chrome is
 * FORWARDING AGENT (name + hub + Tel/Email) @302,684.5 under label @694.7 —
 * NOT title / DOCUMENT NUMBER / B/L chips / POINT OF ORIGIN / DOMESTIC ROUTING
 * (measured addressLines wrongly included POINT OF ORIGIN @648.5 / CHENNAI
 * @635.5 / DOMESTIC ROUTING @621.2; logo was null). Invented Printed By @ y≈22
 * is not on the pin. Parties still pin demo (4G / AL NASER). signatureBy null
 * (pin has BY + AGENT FOR THE CARRIER labels only — no For/By org). Keep agent
 * contact above H 656.5 / below label @694.7 and right of V 299.5. issuer null;
 * empty footer (no invented Printed By). Pin has NO outer Vs.
 */
export function normalizeHblDraftFormat109BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_109$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 21,
    y: 771,
    width: 82.86,
    height: 40,
  };
  // FORWARDING AGENT value stack — pin FRESA DEMO DUBAI; live org when bound.
  // Cell is V 299.5→575 — keep maxW ≤268 so TEL/EMAIL never clip the right rule.
  const company: ReportBrandingBox = {
    x: 302,
    y: 684.5,
    width: 268,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on separate baselines (live emails overflow a joined run).
  // Keep wipe tops ≤692 so pad cannot overlap label @694.7; stay above H 656.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 302,
      y: 675.1,
      width: 268,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 302,
      y: 665.8,
      width: 268,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 302,
      y: 657.5,
      width: 268,
      height: 7,
      size: 6.5,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_116 (rpm_ref_1198 / MULTIMODAL TRANSPORT DOCUMENT /
 * Jasper 116): pin has NO logo image on page 1 (page-2 is Standard Conditions
 * form_background). Org chrome is Delivery Agent (name + hub + Tel/Email)
 * @304,555.5 under label @567.2 — NOT title/MTD/Ref chips and NOT mid-right
 * Registration No letterhead (Fresa MTO/DGS identity to strip). Invented Printed By
 * risk; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); Notify empty on pin;
 * signature "For FRESA…" @444.4,91.5 + Authorised @466.4,23.4. Keep agent contact
 * above H 519.5 / below label @567.2 and right of V 299.5. issuer null; empty
 * footer (no invented Printed By). Pin HAS outer V 20/575.
 */
export function normalizeHblDraftFormat116BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_116$/i.test(slots.code || '')) return slots;

  // Pin has no logo image on page 1 — never invent a letterhead mark.
  const logo = null;
  // Delivery Agent value stack — pin cell empty; live org when bound.
  // Cell is V 299.5→575 — keep maxW ≤268 so TEL/EMAIL never clip the right rule.
  const company: ReportBrandingBox = {
    x: 304,
    y: 555.5,
    width: 268,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on separate baselines (live emails overflow a joined run).
  // Keep wipe tops ≤565 so pad cannot overlap label @567.2; stay above H 519.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 304,
      y: 544.7,
      width: 268,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 534,
      width: 268,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 523.5,
      width: 268,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
  ];
  // Wipe mid-right Fresa Registration No (do not restamp org there).
  const letterheadWipe: ReportBrandingBox = {
    x: 304,
    y: 640,
    width: 268,
    height: 30,
    size: 7,
    color: '#000000',
  };
  // Pin "For FRESA DEMO INDIA PVT LTD" @444.4,91.5.
  const signatureBy: ReportBrandingBox = {
    x: 444.4,
    y: 91.5,
    width: 140,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, letterheadWipe],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_114 (rpm_ref_1181 / HBL Draft Jasper 114):
 * pin HAS logo @302×665 (265.14×128) mid-right. Org chrome is left Delivery Agent
 * (name + hub + Tel/Email) @32,222 under label @235.4 — NOT B/L chip and NOT
 * mid-right Mumbai/Phone/Email letterhead (Fresa identity to strip; measured
 * company sat on support@fresatechnologies.com @364.8,610.1). Invented Printed By
 * risk; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); Notify empty on pin.
 * signatureBy null (pin has "For and behalf of the carrier" label only — no
 * For/By org). Keep agent contact above H 178 / below label @235.4 and left of
 * V 300.5. issuer null; empty footer (no invented Printed By). Pin HAS outer
 * V 20/580.
 */
export function normalizeHblDraftFormat114BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_114$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 302,
    y: 665,
    width: 265.14,
    height: 128,
  };
  // Delivery Agent value stack — pin cell empty; live org when bound.
  // Cell is left of V 300.5 — keep maxW ≤265.
  const company: ReportBrandingBox = {
    x: 32,
    y: 222,
    width: 265,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on separate baselines (live emails overflow a joined run).
  // Keep wipe tops ≤233 so pad cannot overlap label @235.4; stay above H 178.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 32,
      y: 211.2,
      width: 265,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 32,
      y: 200.4,
      width: 265,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 32,
      y: 189.6,
      width: 265,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
  ];
  // Wipe mid-right Fresa Mumbai/Phone/Email under logo (do not restamp org there).
  const letterheadWipe: ReportBrandingBox = {
    x: 304,
    y: 605,
    width: 268,
    height: 55,
    size: 8,
    color: '#000000',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, letterheadWipe],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_118 (rpm_ref_1203 / MULTIMODAL TRANSPORT DOCUMENT /
 * Jasper 118): pin is full-page form_background (595×842×1) with Magnitude logo +
 * letterhead mid-right above Taken-in-charge legal, MTD @391,743.4 / Shipment Ref
 * @391,718.4, REG MTO/DGS @391,590.5 (strip), Delivery Agent bottom-left **empty**,
 * For Magnitude @~340,118 + Authorised @~420,55 — **no Printed By**, pin HAS outer
 * V 20/574 (form edge). Defects vs measured slots: company @353,812 + addressLines
 * on MTD chip; invented Printed By; parties still pin demo. Fix: pin logo @340×655
 * 180×52, org chrome ONLY under-logo letterhead @310,640 contact ≥592/<648 x≥301
 * (NOT Delivery Agent), signatureBy For @340,118, issuer null, empty footer.
 */
export function normalizeHblDraftFormat118BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_118$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 340,
    y: 655,
    width: 180,
    height: 52,
  };
  // Under-logo letterhead — pin Magnitude name/address cell (not Delivery Agent).
  // Left-align live org (pin centers Magnitude; Arimo widths differ).
  const company: ReportBrandingBox = {
    x: 310,
    y: 640,
    width: 250,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on separate baselines (live emails overflow a joined run).
  // Keep wipe tops ≤648 so pad cannot overlap logo floor; stay above H 586.3.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 310,
      y: 628,
      width: 250,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
    {
      x: 310,
      y: 616,
      width: 250,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
    {
      x: 310,
      y: 604,
      width: 250,
      height: 8,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For Magnitude Shipping & Logistics Pvt. Ltd."
  const signatureBy: ReportBrandingBox = {
    x: 340,
    y: 118,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_120 (rpm_ref_1211 / BILL OF LADING / Jasper 120):
 * pin HAS logo @20×854 (124.29×60) top-left above EXPORTER/SHIPPER. Org chrome is
 * DESTINATION AGENT / EXPORT INSTRCTION (name + hub + Tel/Email) @303,694 under
 * label @706.5 — NOT title BILL OF LADING / Booking chips and NOT under-logo.
 * Signature is name-only under separate "By" @306,107.8 (pin Caribbean Cargo @305.8,92.5).
 * Invented Printed By risk; parties still pin demo (DEMO-SHIPPER / DEMO STEEL);
 * Notify empty on pin. Keep agent contact above routing H 617.5 / below label @706.5
 * and right of V 299.5. issuer null; empty footer (no invented Printed By). Pin has
 * NO full outer Vs (short band Vs only). Page 595×934×1.
 */
export function normalizeHblDraftFormat120BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_120$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 20,
    y: 854,
    width: 124.29,
    height: 60,
  };
  // DESTINATION AGENT value stack — pin cell empty; live org when bound.
  // Cell is V 299.5→575 — keep maxW ≤265 so TEL/EMAIL never clip the right rule.
  const company: ReportBrandingBox = {
    x: 303,
    y: 694,
    width: 265,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on separate baselines (live emails overflow a joined run).
  // Keep wipe tops ≤702 so pad cannot overlap label @706.5; stay above routing ~620.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 303,
      y: 683,
      width: 265,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 303,
      y: 672,
      width: 265,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 303,
      y: 661,
      width: 265,
      height: 7,
      size: 6.5,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin org name under By @305.8,92.5 (name-only — By / DATED AT are separate labels).
  const signatureBy: ReportBrandingBox = {
    x: 306,
    y: 92.5,
    width: 250,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_127 (rpm_ref_1251 / MULTI-MODAL / Jasper 127):
 * pin is full-page form_background (595×842×2) with OHCL + IFE letterhead
 * mid-right below MTD/Ref chips, MTD @408,753.4 / Ref @408,736.4, MTO strip
 * @426,596.3, Delivery Agent label on underlay inside left cell, pin For IFE
 * wiped — right of Delivery Agent shows **org company name only** in green
 * @310,130 (Authorised Signatory stays on underlay) — **no Printed By**.
 * Defects vs measured: company@353,812 + addressLines on CREATED/MTD; invented
 * Printed By; parties still pin demo. Fix: pin logo @355×680 160×38, org chrome
 * under-logo @310,665 contact ≥600/<655 x≥301, signatureBy company-name
 * @310,130 green, issuer null, empty footer.
 */
export function normalizeHblDraftFormat127BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_127$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 355,
    y: 680,
    width: 160,
    // Keep top ≤718 so logo wipe cannot nick MTD/Ref chip floor H 722.5.
    height: 38,
  };
  // Under-logo letterhead — pin IFE name cell (green). Width stops short of
  // chip value-right V 536 / outer ~547.5 so companyWipes cannot open chips.
  const company: ReportBrandingBox = {
    x: 310,
    y: 665,
    width: 220,
    height: 9,
    size: 9,
    color: '#029141',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [
    {
      x: 310,
      y: 652,
      width: 220,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
    {
      x: 310,
      y: 640,
      width: 220,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
    {
      x: 310,
      y: 628,
      width: 220,
      height: 8,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For IFE…" baseline ~y 130 — wipe that band; stamp org name only in green.
  const signatureBy: ReportBrandingBox = {
    x: 310,
    y: 130,
    width: 220,
    height: 8,
    size: 8,
    color: '#029141',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_128 (rpm_ref_1257 / BILL OF LADING FOR OCEAN TRANSPORT
 * OR MULTIMODAL TRANSPORT, 595×842×1): pin HAS a small logo @22×793 (58×28)
 * top-left. Delivery Agent label @302,735.6 is EMPTY on the pin — org chrome is
 * company + hub / TEL / EMAIL under it (above Country of Origin H 645.5), right
 * of V 299.5. Measured company @353,812 + addressLines on the B/L No. / Booking
 * No. title chips (and invented Printed By) are the defect. Pin signature is
 * "FRESA DEMO INDIA PVT LTD AS AGENT FOR THE CARRIER" @305,29.8 — bound chrome
 * stamps "{org} AS AGENT FOR THE CARRIER", so signatureBy null (never invent
 * For/By). issuer null; empty footer (no invented Printed By).
 */
export function normalizeHblDraftFormat128BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_128$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 22,
    y: 793,
    width: 58,
    height: 28,
  };
  const company: ReportBrandingBox = {
    x: 302,
    y: 722,
    width: 265,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub / TEL / EMAIL descend ~10pt — stay above Country of Origin (H 645.5)
  // and below the Delivery Agent label @735.6.
  const addressLines: ReportBrandingBox[] = [712, 702, 692, 682].map((y) => ({
    x: 302,
    y,
    width: 265,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left' as const,
  }));
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_129 (rpm_ref_1259 / Combined Transport or Port to Port
 * BILL OF LADING, 595×842×1): pin HAS a logo @375×732 (124.29×60) under the
 * "Bill of Lading No." chip with the issuer name + address crumbs under it
 * (FRESA DEMO @380.8,723.5 / 406, 4TH FLOOR… @330.4,712.7 / MUMBAI @420.5,702 /
 * 400001 @422.1,691.3). "Agent at Destination" @301,641.5 is EMPTY on the pin —
 * it stays empty (never invent agent data), so company / addressLines are null /
 * empty and the org lives ONLY under the logo (issuer name + TEL/EMAIL, above
 * the Agent band H 651.5). Measured slots wrongly carried a Printed By footer and
 * a signatureBy @300,166.5; the pin signature is "By {org}" @300/315,177.4,
 * stamped by bound chrome, so signatureBy is null (never invent For/By). Empty
 * footer (no Printed By / Date / Page).
 */
export function normalizeHblDraftFormat129BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_129$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 375,
    y: 732,
    width: 124.3,
    height: 60,
  };
  const issuerCompany: ReportBrandingBox = {
    x: 380.8,
    y: 723.5,
    width: 180,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // TEL / EMAIL under the issuer name — never into the Agent band (H 651.5).
  const issuerAddressLines: ReportBrandingBox[] = [712.7, 702].map((y) => ({
    x: 385,
    y,
    width: 175,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left' as const,
  }));
  // Clear the pin Fresa crumbs (address starts @330.4 — left of the issuer name).
  const issuerSampleWipes: ReportBrandingBox[] = [
    { x: 330.4, y: 712.7, width: 215, height: 8, size: 8, color: '#000000', align: 'left' },
    { x: 330.4, y: 702, width: 215, height: 8, size: 8, color: '#000000', align: 'left' },
    { x: 330.4, y: 691.3, width: 215, height: 8, size: 8, color: '#000000', align: 'left' },
  ];
  return {
    ...slots,
    logo,
    company: null,
    addressLines: [],
    companyWipes: [issuerCompany, ...issuerSampleWipes],
    issuerCompany,
    issuerAddressLines,
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_130 (rpm_ref_1261 / MULTIMODAL TRANSPORT DOCUMENT,
 * 595×842×2): pin is a full-page form_background underlay (labels + black grid
 * are raster only; extractable text = DEMO values) with the TIGERS logo +
 * "TIGERS WORLDWIDE LOGISTICS PVT. LTD." + Regd. Off. + Tel/Email top-centre
 * (x 281–539, y 745–816), left of the MTD/BL No. chip (V 462) and above the
 * Shipment Reference row (H 742.5). Destination Delivery Agent is EMPTY on the
 * pin (label only) — never invent agent data. Pin signature is
 * "For TIGERS WORLDWIDE LOGISTICS PVT. LTD." @345.5,114 (black bold) — wiped and
 * restamped as `For {org}` via signatureBy.
 * Defects vs measured slots: company@353,812 + addressLines on the MTD/BL chip
 * and invented Printed By footer. Fix: logo in the TIGERS box @282×775 108×41,
 * company @282,763, hub @754.5 + TEL/EMAIL @746 (above Shipment Ref H 742.5),
 * signatureBy @345.5,114.4, issuer null, empty footer.
 */
export function normalizeHblDraftFormat130BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_130$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 282,
    y: 775,
    width: 108,
    height: 41,
  };
  const company: ReportBrandingBox = {
    x: 282,
    y: 763,
    width: 255,
    height: 10.5,
    size: 10.5,
    color: '#000000',
    align: 'left',
  };
  // Pin: Regd. Off. baseline ~754.9, Tel/Fax/Email baseline ~746.4. Stay above
  // Shipment Reference row H 741.5–743.1.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 282,
      y: 754.5,
      width: 260,
      height: 7.5,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
    {
      x: 282,
      y: 746,
      width: 260,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For TIGERS…" black bold @345.5 (y 114.1–121.3) — restamped as `For {org}`.
  const signatureBy: ReportBrandingBox = {
    x: 345.5,
    y: 114.4,
    width: 215,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_132 (rpm_ref_1280 / MULTI-MODAL TRANSPORT DOCUMENT,
 * 595×842×1): pin is a full-page form_background underlay (labels + black grid
 * are raster only; extractable text = DEMO values) with the Magiclogisys circle
 * logo + blue company title + right-aligned address stack mid-right (x 306–560,
 * y 653–726), BELOW the MTD/BL + Shipment Reference chips (floor H 740.5) and
 * above the Registration No. row (H 651.3). The Registration value
 * (MTO/DGS/1544/MAR/2022) and blue SEAWAY BL are Fresa identity — wiped, never
 * restamped. Destination Delivery Agent is EMPTY on the pin (label only) — never
 * invent agent data. Pin signature is "For MAGICLOGISYS GLOBAL PRIVATE LIMITED"
 * @381.5,116.7 (black bold) — wiped and restamped as `For {org}` via signatureBy.
 * Defects vs measured slots: company@353,812 + addressLines sit on the MTD/BL chip
 * (the chip value is NOT a letterhead run) and invented Printed By footer. Fix:
 * logo in the circle box @306×654 66×55, company @306,714 (above the logo), hub /
 * TEL / EMAIL stack @378 right of the logo (y 694/683/672, above H 651.3),
 * signatureBy @381.5,116.7, issuer null, empty footer.
 */
export function normalizeHblDraftFormat132BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_132$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 306,
    y: 654,
    width: 66,
    height: 55,
  };
  const company: ReportBrandingBox = {
    x: 306,
    y: 714,
    width: 254,
    height: 14,
    size: 14,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [694, 683, 672].map((y) => ({
    x: 378,
    y,
    width: 182,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left' as const,
  }));
  // Pin "For MAGICLOGISYS…" black bold @381.5 (y 116.5–124.2) — restamped as `For {org}`.
  const signatureBy: ReportBrandingBox = {
    x: 381.5,
    y: 116.7,
    width: 182,
    height: 8.5,
    size: 8.5,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_134 (rpm_ref_1287 / COMBINED TRANSPORT BILL OF LADING,
 * 595×842×1): vector page (26 rules). Pin has a logo IMAGE @302×649.17 271×130.83
 * (Fresa sail + "FRESA DEMO" baked in the image) mid-right under the B/L Number chip
 * (floor H 800.5), with the Fresa "Head Office / Singapore / Tel.No." face glyphs
 * (size 10, centred on x≈437, baselines 686→646) drawn over its lower margin and the
 * RECEIVED legal below (first baseline 628.6). "To Obtain Delivery Contact :"
 * @302,547.5 is EMPTY on the pin — never invent an agent; org chrome lives ONLY under
 * the logo.
 * Defects vs measured slots: company@353,812 + addressLines sit on the title / B/L
 * Number chip (parked top-right), invented Printed By footer, no "By {org}".
 * Fix: org logo takes the TOP of the pin image box (302,698 271×82 — the lower band
 * is the letterhead text zone), company @316,686 then hub / TEL / EMAIL @316 on
 * 672 / 659 / 646 (replaces the Head Office stack, stays above the legal ceiling
 * 635.6), signatureBy null (bound chrome stamps the org name right of the pin "By"
 * @303,71.6), issuer null, empty footer.
 */
export function normalizeHblDraftFormat134BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_134$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 302,
    y: 698,
    width: 271,
    height: 82,
  };
  const company: ReportBrandingBox = {
    x: 316,
    y: 686,
    width: 245,
    height: 10,
    size: 10,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [672, 659, 646].map((y) => ({
    x: 316,
    y,
    width: 245,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left' as const,
  }));
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_135 (rpm_ref_1291 / BILL OF LADING / NOT NEGOTIABLE UNLESS
 * CONSIGNED "To ORDER", 595×842×1): vector page (31 black 0.5pt rules), NO
 * form_background. Pin HAS a logo IMAGE @302×662.14 269×129.86 (Fresa sail) mid-right
 * under the title band, with the Fresa letterhead face glyphs (MUMBAI--1111 / INDIA /
 * Phone / Email, size ~10) drawn BELOW the logo (baselines 646.3 / 632.9 / 619.5 /
 * 606.1) and above the routing labels (@567.5). Delivery Agent @23,92.5 is EMPTY —
 * never invent an agent.
 * Defects vs raw measured slots: company wrongly @347.1,606.1 (the Email glyph),
 * addressLines wrongly @425,539.5 (the "No. of Original Bills of Lading" LABEL),
 * invented Printed By footer, logo null (pin has an image).
 * Fix: logo = full pin image box (302,662 269×130), company @316,646 then hub / TEL /
 * EMAIL @316 on 633 / 620 / 606 (replaces the letterhead glyphs, stays above the
 * routing floor), issuer / signatureBy / barcode null, empty footer.
 */
export function normalizeHblDraftFormat135BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_135$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 302,
    y: 662,
    width: 269,
    height: 130,
  };
  const company: ReportBrandingBox = {
    x: 316,
    y: 646,
    width: 245,
    height: 10,
    size: 10,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [633, 620, 606].map((y) => ({
    x: 316,
    y,
    width: 245,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left' as const,
  }));
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_136 (rpm_ref_1293 / MULTIMODAL TRANSPORT DOCUMENT, 595×842×2):
 * vector page 1 (31 black 0.5pt rules) + page 2 = outer box only (blank terms back), NO
 * form_background. Pin HAS a logo IMAGE @385×721 101.5×49 under the MTD / Shipment
 * Reference chips (right of V 299.5), with the Fresa letterhead face glyphs (company @374.3,711.4
 * size 9; MUMBAI--1111 @412.9,700.5; INDIA @427.7,691.1; Phone+Email @320.4,681.8 size 7) under
 * it and the Registration No. row (@354.9,658.3 — Fresa identity, wiped) / Taken-in-charge
 * legal (647.6→585.5, kept) below. Delivery Agent @304,566.5 is EMPTY — never invent an agent.
 * Pin "FOR FRESA DEMO INDIA PVT LTD" @439.5,108.5 black bold is restamped as `For {org}`
 * through the generic signatureBy path (one stamp only).
 * Defects vs raw measured slots: company/addressLines on the Fresa glyph positions (company
 * @374.3 is not left-aligned under the logo; hub/INDIA slots are 48/18pt wide), Phone+Email
 * wipe only, invented Printed By footer.
 * Fix: logo = pin image box, company @320,711.4 then hub / TEL / EMAIL @320 on 700 / 690 /
 * 680 (all ≥668 so the Registration row + legal stay untouched), signatureBy @439.5,108.5,
 * issuer null, empty footer.
 */
export function normalizeHblDraftFormat136BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_136$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 385,
    y: 721,
    width: 101.5,
    height: 49,
  };
  const company: ReportBrandingBox = {
    x: 320,
    y: 711.4,
    width: 240,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [700, 690, 680].map((y) => ({
    x: 320,
    y,
    width: 240,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left' as const,
  }));
  const signatureBy: ReportBrandingBox = {
    x: 439.5,
    y: 108.5,
    width: 130,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_137 (rpm_ref_1317 / COMBINED TRANSPORT BILL OF LADING + DRAFT,
 * 595×842×1): vector page (26 black 0.5pt rules), NO form_background. Pin HAS a logo IMAGE
 * @31×767 93.21×45 top-left ABOVE the Shipper cell (H 757.5). The Fresa destination identity
 * (FRESA DEMO DUBAI UAE LLC @302,574.5 / DUBAI UAE @565.1 / TEL+EMAIL @555.8) sits in the
 * FOR DELIVERY PLEASE APPLY TO cell (right of V 300.5, label @587.5) — that is where the org
 * company / hub / TEL+EMAIL go (Format-128 Delivery Agent pattern), above the routing top H 520.5.
 * The BY line @363,27.7 keeps its label; the demo org "FRESA DEMO INDIA PVT LTD" @382,28 size 5
 * is replaced by the org NAME ONLY (no For/By prefix).
 * Defects vs raw measured slots: logo null (pin has an image), company @302,574.5 OK but no
 * logo + address stack, addressLines wrongly include the TRANSSHIPMENT PORT label @511.5,
 * invented Printed By footer, hblNo/referenceNo fieldSlots @372 on the label rows.
 * Fix: logo = pin image box (31,767 93×45), company @302,574.5 then hub @565 / TEL+EMAIL @556
 * (wipe bottom >= 525, left >= 301), signatureBy @382,28 size 5, issuer / barcode / footer null.
 */
export function normalizeHblDraftFormat137BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_137$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 31,
    y: 767,
    width: 93,
    height: 45,
  };
  const company: ReportBrandingBox = {
    x: 302,
    y: 574.5,
    width: 260,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [
    {
      x: 302,
      y: 565,
      width: 260,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 302,
      y: 556,
      width: 260,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  const signatureBy: ReportBrandingBox = {
    x: 382,
    y: 28,
    width: 180,
    height: 5,
    size: 5,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_138 (rpm_ref_1321 / CARTA PORTE, 595×842×2): vector page 1
 * (15 black 0.5pt rules), page 2 EMPTY (no lines / text), NO form_background. Pin HAS a logo
 * IMAGE @359×672 151.21×73 mid-right in the Consignee/Agente band (above H 671.5, below H 746.5)
 * with FRESA DEMO baked into the image — no letterhead glyphs under it. The AGENTE DESPACHANTE
 * band under the logo (below H 671.5, above routing H 593.5) is EMPTY on the pin: that is
 * where the org company / hub / TEL / EMAIL letterhead goes (wipe bottom >= 600, left >= 301).
 * The org destination contact also lands in the bottom DELIVERY AGENT cell (stamped in bound
 * chrome, NOT here, so the branding wipe never touches the bottom block).
 * Defects vs raw measured slots: logo 151.2 wide without address stack, company width 160,
 * addressLines [], invented Printed By footer.
 * Fix: logo = pin image box, company @359,661 then hub / TEL / EMAIL @359 on 650 / 639 / 628,
 * issuer / signatureBy / barcode / footer null.
 */
export function normalizeHblDraftFormat138BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_138$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 359,
    y: 672,
    width: 151,
    height: 73,
  };
  // Below AGENTE DESPACHANTE label @662.5 (not @661 — that overprinted the label).
  const company: ReportBrandingBox = {
    x: 359,
    y: 650,
    width: 200,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [639, 628, 617].map((y) => ({
    x: 359,
    y,
    width: 200,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left' as const,
  }));
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_139 (rpm_ref_1324 / MULTI- MODAL TRANSPORT DOCUMENT, 595x842x1):
 * vector page 1 (30 black 0.5pt rules), NO form_background. Pin HAS a small logo IMAGE
 * @300x715.86 50x24.14 under the BL / Ref chips; the Fresa letterhead face glyphs (company
 * @398.8,742.4 size 9; MUMBAI--1111 @430.5,730.3; INDIA @449.5,718.3; Phone @377.4,706.2;
 * email @396.9,694.1) sit RIGHT of the logo, under the chips. MTO / FMC Reg rows (@662.4 /
 * @649.4) are Fresa identity, wiped in the face loop. Legal (637.6 -> 579.1, kept) below.
 * Defects vs raw measured slots: company on the Phone line, addressLines on email / MTO / FMC,
 * invented Printed By.
 * Fix: logo = pin box, company @360,742 then hub / TEL / EMAIL @360 on 730 / 718 / 706,
 * signatureBy "For {org}" @352,66.5, issuer / barcode / footer null.
 */
export function normalizeHblDraftFormat139BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_139$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = { x: 300, y: 716, width: 50, height: 24 };
  const company: ReportBrandingBox = {
    x: 360,
    y: 742,
    width: 200,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [730, 718, 706].map((y) => ({
    x: 360,
    y,
    width: 200,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left' as const,
  }));
  const signatureBy: ReportBrandingBox = {
    x: 352,
    y: 66.5,
    width: 200,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_140 (rpm_ref_1326 / Combined Transport or Port to Port BILL OF
 * LADING, 595x842x1): vector page 1 (20 black 0.5pt rules + 3 rects), NO form_background.
 * Pin HAS a logo IMAGE @333x683 209.21x101 mid-right; the Fresa letterhead glyphs (MUMBAI--1111
 * @406,672.4; INDIA @425,660.3; Phone @352.9,648.3; Email @372.4,636.2) sit BELOW the logo and
 * above the (empty) Agent at Destination band (label @605.5, H 615.5).
 * Defects vs raw measured slots: messy addressLines, invented Printed By.
 * Fix: logo = pin box, company @340,672 then hub / TEL / EMAIL @340 on 660 / 648 / 636,
 * signatureBy null (bare org under "By :" is stamped in bound chrome @26,62.5 — no For prefix),
 * issuer / barcode / footer null.
 */
export function normalizeHblDraftFormat140BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_140$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = { x: 333, y: 683, width: 209, height: 101 };
  const company: ReportBrandingBox = {
    x: 340,
    y: 672,
    width: 220,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [660, 648, 636].map((y) => ({
    x: 340,
    y,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left' as const,
  }));
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_141 (rpm_ref_1327 / Combined Transport or Port to Port BILL OF
 * LADING, 595x842x1): vector page 1 (36 black 0.5pt rules), NO form_background. Pin HAS one
 * large logo IMAGE @301x656.21 273x131.79 filling the Consignee-right cell under the BL chip
 * down to H 651.5; FRESA DEMO is baked into the image only — there are NO letterhead glyphs.
 * Raw measured slots are defective: logo null, company @353,812 parked on the TITLE band
 * (lands over "Combined Transport"), addressLines on the BL chip labels, invented Printed By.
 * Fix: logo = pin box; company null, addressLines [], companyWipes [], signatureBy null (For /
 * By orgs are stamped in bound chrome), issuer / barcode / footer null.
 */
export function normalizeHblDraftFormat141BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_141$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = { x: 301, y: 656, width: 273, height: 132 };
  return {
    ...slots,
    logo,
    company: null,
    addressLines: [],
    companyWipes: [],
    headerBand: null,
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}
/**
 * HBL_DRAFT_REPORT_FORMAT_142 (rpm_ref_1339 / BILL OF LADING FOR COMBINED TRANSPORT OR
 * MULTIMODAL TRANSPORT, 595x842x2): vector page 1 (27 black 0.5pt rules) + page 2 terms back
 * (form_background raster, outer box 4 rules). Pin HAS a logo IMAGE @331x663 207.14x100 mid-right;
 * the Fresa letterhead glyphs (FRESA DEMO @360.9,650.2 size 11; MUMBAI @406.5,636.4; INDIA
 * @425.5,624.3; Phone @353.4,612.3; Email @372.9,600.2) sit BELOW the logo, and the MTO
 * REGISTRATION NUMBER row (@588.1, Fresa identity) under them is dropped in the face loop.
 * Defects vs raw measured slots: company / address boxes sized to the pin glyphs (not slots),
 * invented Printed By footer, issuer duplicates.
 * Fix: logo = pin box, company @340,650 then hub / TEL / EMAIL @340 on 636 / 624 / 612 (wipe
 * bottom >= 595, left >= 301 — never the MTO row ~588 / routing ~549), signatureBy "For {org}"
 * @304,76.5, issuer / barcode / footer null.
 */
export function normalizeHblDraftFormat142BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_142$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = { x: 331, y: 663, width: 207, height: 100 };
  const company: ReportBrandingBox = {
    x: 340,
    y: 650,
    width: 220,
    height: 11,
    size: 11,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [636, 624, 612].map((y) => ({
    x: 340,
    y,
    width: 220,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left' as const,
  }));
  const signatureBy: ReportBrandingBox = {
    x: 304,
    y: 76.5,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: null,
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_143 (rpm_ref_1341 / Port to Port BILL OF LADING, 595x842x1): vector
 * page 1 (32 black 0.5pt rules), NO form_background. The raw measured slots have logo = null
 * (CRITICAL — the pin HAS a logo IMAGE @324x692 223.71x108 under the BL NO row). The Fresa
 * letterhead glyphs (FRESA DEMO @359.9,679.2 size 11; MUMBAI @405.5,664.4; INDIA @424.5,652.3;
 * Phone @352.4,640.3; Email @371.9,628.2) sit BELOW the logo; the "For delivery of goods Please
 * apply to" cell (@575.5, H 584.5) under them holds the Fresa Dubai agent stack
 * (@562.5 / @553.1 / @543.8), which is wiped by position in the face loop and re-stamped with the
 * org in bound chrome (never via branding wipes — no double paint into the delivery cell).
 * Defects vs raw measured slots: logo null, glyph-sized company / address boxes, delivery-agent
 * wipes inside companyWipes, invented Printed By footer.
 * Fix: logo = pin box, company @340,679 then hub / TEL / EMAIL @340 on 664 / 652 / 640 (wipe
 * bottom >= 585, left >= 301 — never the For delivery label @575.5 / H 584.5), signatureBy null
 * (bare org under "For and on behalf of" is stamped in bound chrome @304,66.9 — no For prefix),
 * issuer / barcode / footer null.
 */
export function normalizeHblDraftFormat143BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_143$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = { x: 324, y: 692, width: 224, height: 108 };
  const company: ReportBrandingBox = {
    x: 340,
    y: 679,
    width: 220,
    height: 11,
    size: 11,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [664, 652, 640].map((y) => ({
    x: 340,
    y,
    width: 220,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left' as const,
  }));
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: null,
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_144 (rpm_ref_1353 / BILL OF LADING, 595x842x2): vector page 1
 * (20 black 0.5pt rules) + empty page-2 stub. Pin HAS logo IMAGE @312x662 246.5x119 under the
 * B/L chip (H 781.5) down to H 661.5 — FRESA DEMO is image-only (no under-logo letterhead).
 * Delivery Agent's Address cell (@652.5 / H 661.5) holds the Fresa Dubai stack
 * (@640.5 / @629.7 / @619), stamped from bound chrome. Signature is
 * "Signed As Carrier {ORG}" @303,50.5 then By: / As Agents. Raw measured slots: logo null,
 * company parked on the delivery-agent value row, invented Printed By footer.
 * Fix: logo = pin box; company / addressLines / companyWipes empty (delivery agent + Signed As
 * Carrier live in bound chrome); signatureBy null; issuer / barcode / footer null.
 */
export function normalizeHblDraftFormat144BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_144$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = { x: 312, y: 662, width: 247, height: 119 };
  return {
    ...slots,
    logo,
    company: null,
    addressLines: [],
    companyWipes: [],
    headerBand: null,
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_145 (rpm_ref_1354 / BILL OF LADING + DRAFT, 595x842x1): vector page 1
 * (28 black 0.5pt rules) + logo IMAGE @304x657 263x127 under Bill of Lading No. chip (H 786.5)
 * down to AGENT DETAILS (H 656.5). FRESA DEMO is image-only — no under-logo letterhead. AGENT
 * DETAILS cell (@645.5) holds the Fresa Dubai stack (@633.5 / @622.7 / @612), stamped from bound
 * chrome. Signature is "Signature on behalf of the carrier:" + "By:" (no org name). Raw measured
 * slots: logo null, company parked on AGENT DETAILS value row, invented Printed By.
 * Fix: logo = pin box; company / addressLines / companyWipes empty; signatureBy null; footer null.
 */
export function normalizeHblDraftFormat145BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_145$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = { x: 304, y: 657, width: 263, height: 127 };
  return {
    ...slots,
    logo,
    company: null,
    addressLines: [],
    companyWipes: [],
    headerBand: null,
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_146 (rpm_ref_1358 / FIATA Multimodal Transport Bill of Lading,
 * 595x842x1): vector page 1 (24 black 0.5pt rules) + logo IMAGE @301x735 274x87 above H 734.5.
 * FRESA DEMO is image-only. Mid-right agent stack (@713.5 / @702.7 / @692) sits under the logo
 * floor next to "Consigned to order of". Bottom "For delivery of goods please apply to:" and
 * Stamp/signature stay EMPTY. Raw measured slots: logo null, company parked on agent row,
 * invented Printed By. Fix: logo = pin box; company / address / signatureBy / footer null;
 * agent org stamped in bound chrome only.
 */
export function normalizeHblDraftFormat146BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_146$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = { x: 301, y: 735, width: 274, height: 87 };
  return {
    ...slots,
    logo,
    company: null,
    addressLines: [],
    companyWipes: [],
    headerBand: null,
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_147 (rpm_ref_1359 / OCEAN BILL OF LADING DRAFT, 595x842x2):
 * vector page 1 (33 black 0.5pt rules) + logo IMAGE @310x700 253x122 above DRAFT /
 * OCEAN BILL OF LADING / BOOKING chips. FRESA DEMO is image-only — no under-logo
 * letterhead. PARTY TO CONTACT FOR CARGO RELEASE holds measured company (agent).
 * Page 2 = container annex table (16 rules). Raw slots: logo null, company parked
 * on agent row, invented Printed By. Fix: logo = pin box; company / address /
 * signatureBy / footer null; agent org stamped in bound chrome only.
 */
export function normalizeHblDraftFormat147BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_147$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = { x: 310, y: 700, width: 253, height: 122 };
  return {
    ...slots,
    logo,
    company: null,
    addressLines: [],
    companyWipes: [],
    headerBand: null,
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_148 (rpm_ref_1361 / Combined Transport or Port to Port BILL OF
 * LADING, 595x842x1): vector page 1 (23 black 0.5pt rules) + logo IMAGE @381x737 112x54.
 * Letterhead glyphs (MUMBAI--1111 / INDIA / Phone / Email) sit BELOW the logo above Agent at
 * Destination (filled with FRESA DEMO on the pin). Raw slots park company on the agent row,
 * mis-capture freight labels as addressLines, invent Printed By, and put FRESA under By.
 * Fix: logo = pin box; company @340,728 + hub/TEL/EMAIL @340 on 717/706/695; signatureBy null
 * (By org + Agent org stamped in bound chrome); footer null.
 */
export function normalizeHblDraftFormat148BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_148$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = { x: 381, y: 737, width: 112, height: 54 };
  const company: ReportBrandingBox = {
    x: 340,
    y: 728,
    width: 220,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [717, 706, 695].map((y) => ({
    x: 340,
    y,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left' as const,
  }));
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    headerBand: null,
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_149 (rpm_ref_1365 / BILL OF LADING FOR MULTIMODAL TRANSPORTATION,
 * 595x842x2 page-2 empty): vector page 1 (19 black 0.5pt rules + outer box) + logo IMAGE
 * @301x638 272x131 filling mid-right under BL/MTD chip down to H 633.5. FRESA DEMO is
 * image-only — no under-logo letterhead. Destination Agent filled; For FRESA under signature.
 * Raw slots: logo null, company parked on TITLE band, addressLines on DRAFT/BL chips, invented
 * Printed By. Fix: logo = pin box; company / address / signatureBy / footer null; Destination
 * Agent + For {org} stamped in bound chrome only.
 */
export function normalizeHblDraftFormat149BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_149$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = { x: 301, y: 638, width: 272, height: 131 };
  return {
    ...slots,
    logo,
    company: null,
    addressLines: [],
    companyWipes: [],
    headerBand: null,
    issuerCompany: null,
    issuerAddressLines: [],
    preparedByValue: null,
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_122 (rpm_ref_1221 / BILL OF LADING / Jasper 122):
 * pin is full-page form_background (595×842×3) with Promise Shipping logo +
 * company mid-right below BL/Originals chips / above AGENT DETAILS bar, BL
 * @302,766.4 / Originals @475.8,766.4, AGENT DETAILS empty, Received legal
 * mid-right blue @~255→135, Signed as Agents / Authorised Signatory — **no
 * For/By org**, **no Printed By**, pin HAS outer V 20/575 (form edge), cargo
 * header top H ~505, section ink pin blue RGB(2,110,175). Defects vs measured
 * slots: invented Printed By; parties still pin demo. Fix: pin logo @380×725
 * 130×48, org chrome company under logo @320,710 (letterhead only) + AGENT
 * DETAILS hub/TEL/EMAIL @310,672 contact ≥560/<684 x≥301 — below AGENT bar
 * H 686–698 so union wipes cannot collapse the label or nick V 300 through
 * the BL chip band. signatureBy null, issuer null, empty footer.
 */
export function normalizeHblDraftFormat122BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_122$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 380,
    y: 725,
    width: 130,
    height: 48,
  };
  // Under-logo company name — letterhead cell only (above AGENT bar H 698).
  const company: ReportBrandingBox = {
    x: 320,
    y: 710,
    width: 240,
    height: 9,
    size: 8,
    color: '#026EAF',
    align: 'left',
  };
  // Hub + TEL + EMAIL inside AGENT DETAILS value cell — below blue AGENT bar
  // (H 686–698). companyWipes stay as separate tight boxes (never one tall
  // rect spanning letterhead→contact — that collapsed AGENT DETAILS + nicked
  // Bill/Lading V 300).
  const addressLines: ReportBrandingBox[] = [
    {
      x: 310,
      y: 672,
      width: 250,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
    {
      x: 310,
      y: 660,
      width: 250,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
    {
      x: 310,
      y: 648,
      width: 250,
      height: 8,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    // Tight letterhead wipe + separate agent-contact wipe — never one tall rect.
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_117 (rpm_ref_1202 / HOUSE BILL OF LADING / Jasper 117):
 * pin HAS logo @313×665 (248.57×120) mid-right above Received legal. Org chrome is
 * left Delivery Agent (name + hub + Tel/Email) @32,175 under label @186.4 — NOT
 * HOUSE BILL title / number chip and NOT under-logo (mid-right is Received legal).
 * Invented Printed By risk; parties still pin demo (DEMO-SHIPPER / DEMO STEEL);
 * Notify empty on pin. signatureBy null (pin has AS CARRIER label only — no
 * For/By org). Keep agent contact above H 123.5 / below label @186.4 and left of
 * V 299.5. issuer null; empty footer (no invented Printed By). Pin HAS outer
 * V 20/575. Page-2 is Standard Conditions form_background.
 */
export function normalizeHblDraftFormat117BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_117$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 313,
    y: 665,
    width: 248.57,
    height: 120,
  };
  // Delivery Agent value stack — pin cell empty; live org when bound.
  // Cell is left of V 299.5 — keep maxW ≤265.
  const company: ReportBrandingBox = {
    x: 32,
    y: 175,
    width: 265,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on separate baselines (live emails overflow a joined run).
  // Keep wipe tops ≤184 so pad cannot overlap label @186.4; stay above H 123.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 32,
      y: 164.2,
      width: 265,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 32,
      y: 153.4,
      width: 265,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 32,
      y: 142.6,
      width: 265,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

export function normalizeHblDraftFormat102BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_102$/i.test(slots.code || '')) return slots;

  // Pin has no logo image — never invent a letterhead mark.
  const logo = null;
  // Delivery Agent value stack — pin cell empty; live org when bound.
  // Cell is V 299.5→575 — keep maxW ≤268 so TEL/EMAIL never clip the right rule.
  const company: ReportBrandingBox = {
    x: 304,
    y: 555.5,
    width: 268,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on separate baselines (live emails overflow a joined run).
  // Keep wipe tops ≤564 so pad cannot overlap label @566.5; stay above H 519.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 304,
      y: 544.7,
      width: 268,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 534,
      width: 268,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 523.5,
      width: 268,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
  ];
  // Wipe mid-right Fresa Mumbai/Phone/Registration (do not restamp org there).
  const letterheadWipe: ReportBrandingBox = {
    x: 304,
    y: 640,
    width: 268,
    height: 55,
    size: 7,
    color: '#000000',
  };
  // Pin "FOR FRESA DEMO INDIA PVT LTD" @439.5,97.5.
  const signatureBy: ReportBrandingBox = {
    x: 439.5,
    y: 97.5,
    width: 140,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, letterheadWipe],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_101 (rpm_ref_1086 / MULTIMODAL TRANSPORT DOCUMENT / Jasper 101):
 * pin HAS logo @303×638.14 (269×129.86) mid-right above Taken-in-charge. Pin has
 * NO Delivery/Destination Agent contact slot — mid-right below logo is legal only.
 * Org chrome is logo + signature "FOR FRESA…" @303,97.5 — NOT title letterhead
 * (measured company @353,812 + addressLines on MTD/Shipment Ref chips collide with
 * MULTIMODAL title). Invented Printed By risk; parties still pin demo
 * (DEMO-SHIPPER / DEMO STEEL). issuer null; company null; empty footer (no invented
 * Printed By). Pin HAS outer V 20/575.
 */
export function normalizeHblDraftFormat101BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_101$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 303,
    y: 638.14,
    width: 269,
    height: 129.86,
  };
  // Pin "FOR FRESA DEMO INDIA PVT LTD" @303,97.5.
  const signatureBy: ReportBrandingBox = {
    x: 303,
    y: 97.5,
    width: 260,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company: null,
    addressLines: [],
    companyWipes: [],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_100 (rpm_ref_1085 / BILL OF LADING / Jasper 100):
 * pin HAS logo @38×776 (93.21×45) top-left above EXPORTER. Org chrome is
 * DESTINATION AGENT (name + hub + Tel/Email) @311,578.5 under label @590.5 —
 * NOT title letterhead (pin FRESA DEMO INDIA @270.4,778.3 is Fresa identity to strip;
 * FOR PORT-TO-PORT @764.9 stays). Measured branding risked company on title +
 * addressLines in booking/reference chips; invented Printed By; parties still pin
 * demo (DEMO-SHIPPER / DEMO STEEL); DESTINATION AGENT empty; signature org
 * @38,55.6 under BY:/As Carrier (name-only). Keep agent contact above routing
 * H 496.5 / below label @590.5 and right of V 307.5. issuer null; empty footer
 * (no invented Printed By). Pin has NO outer Vs.
 */
export function normalizeHblDraftFormat100BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_100$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 38,
    y: 776,
    width: 93.21,
    height: 45,
  };
  // DESTINATION AGENT value stack — pin cell empty; live org when bound.
  // Cell is V 307.5→575 — keep maxW ≤260 so TEL/EMAIL never clip the right rule.
  const company: ReportBrandingBox = {
    x: 311,
    y: 578.5,
    width: 260,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on separate baselines (live emails overflow a joined run).
  // Keep wipe tops ≤588 so pad cannot overlap label @590.5; stay above routing ~500.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 311,
      y: 567.7,
      width: 260,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 311,
      y: 557,
      width: 260,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 311,
      y: 546.2,
      width: 260,
      height: 7,
      size: 6.5,
      color: '#000000',
      align: 'left',
    },
  ];
  // Wipe title-band FRESA DEMO INDIA @778.3 only — keep wipe bottom ≥775 so
  // pad cannot nick FOR PORT-TO-PORT @764.9 (size 9 tops ≈771).
  const letterheadWipe: ReportBrandingBox = {
    x: 250,
    y: 776,
    width: 180,
    height: 12,
    size: 10,
    color: '#000000',
  };
  // Pin org name under BY: @38,55.6 (name-only — BY: / As Carrier are separate labels).
  const signatureBy: ReportBrandingBox = {
    x: 38,
    y: 55.6,
    width: 190,
    height: 6,
    size: 6,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, letterheadWipe],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_99 (rpm_ref_1081 / BILL OF LADING / Jasper 99):
 * pin HAS logo @303×585.14 (269×129.86) mid-right above Delivery Agent.
 * Org chrome is Delivery Agent (name + hub + Tel/Email) @304,532.5 under label @543.5 —
 * NOT in the logo cell (measured logo was null; addressLines wrongly included Mode/Means).
 * Invented Printed By risk; parties still pin demo (4G / AL NASER); signature
 * "For NAUKA…" @312,97.5. Keep agent contact above Mode/Means @480.4 / below label
 * @543.5 and right of V 299.5. issuer null; empty footer (no invented Printed By).
 */
export function normalizeHblDraftFormat99BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_99$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 303,
    y: 585.14,
    width: 269,
    height: 129.86,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @304,532.5).
  // Cell is V 299.5→575 — keep maxW ≤268 so TEL/EMAIL never clip the right rule.
  const company: ReportBrandingBox = {
    x: 304,
    y: 532.5,
    width: 268,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on separate baselines (live emails overflow pin's single TEL/EMAIL run).
  // Keep wipe tops ≤542 so pad cannot overlap label @543.5; stay above Mode/Means ~489.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 304,
      y: 521.7,
      width: 268,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 511,
      width: 268,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 500.3,
      width: 268,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For NAUKA LINE PTE LTD." @312,97.5.
  const signatureBy: ReportBrandingBox = {
    x: 312,
    y: 97.5,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_97 (rpm_ref_1079 / BILL OF LADING / Jasper 97):
 * pin HAS logo @323×632 (227.86×110) mid-right above AGENTS AT PORT OF DISCHARGE.
 * Org chrome is Agents (name + hub + Tel/Email) @304,608.5 under label @619.5 —
 * NOT in the logo cell (measured branding put org text mid-right where logo belongs).
 * Invented Printed By; parties still pin demo (4G / AL NASER); pin By: @308,25.4
 * label only (no org — do not invent). Keep agent contact above routing H 548.5 /
 * below label @619.5 and right of V 299.5. issuer null; empty footer (no invented Printed By).
 */
export function normalizeHblDraftFormat97BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_97$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 323,
    y: 632,
    width: 227.86,
    height: 110,
  };
  // Agents value stack (pin FRESA DEMO DUBAI UAE LLC @304,608.5).
  // Cell is V 299.5→575 — keep maxW ≤268 so TEL/EMAIL never clip the right rule.
  const company: ReportBrandingBox = {
    x: 304,
    y: 608.5,
    width: 268,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on separate baselines (live emails overflow pin's single TEL/EMAIL run).
  // Keep wipe tops ≤618 so pad cannot overlap label @619.5; stay above routing floor ~549.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 304,
      y: 597.7,
      width: 268,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 587,
      width: 268,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 576.3,
      width: 268,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    // Pin has By: label only — do not invent org under By.
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_96 (rpm_ref_1077 / COMBINED TRANSPORT PORT TO PORT / Jasper 96):
 * pin HAS logo @301×614.21 (273×131.79) mid-right above For delivery please contact.
 * Org chrome is For delivery (name + hub + Tel/Email) @304,555.5 under label @566.5 —
 * NOT in the logo cell (measured branding put org text mid-right where logo belongs).
 * Invented Printed By; parties still pin demo (4G / AL NASER); signature org name
 * @378,70.5 under pin By: @376,81.5. Keep agent contact above Ocean Vessel @538.5 /
 * below label @566.5 and right of V 299.5. issuer null; empty footer (no invented Printed By).
 */
export function normalizeHblDraftFormat96BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_96$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 301,
    y: 614.21,
    width: 273,
    height: 131.79,
  };
  // For delivery value stack (pin FRESA DEMO DUBAI UAE LLC @304,555.5).
  // Cell is V 299.5→575 — keep maxW ≤268 so TEL/EMAIL never clip the right rule.
  const company: ReportBrandingBox = {
    x: 304,
    y: 555.5,
    width: 268,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL + EMAIL on separate baselines (live emails overflow pin's single TEL/EMAIL run).
  // Keep wipe tops ≤564 so pad cannot overlap label @566.5; stay above Ocean Vessel floor ~521.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 304,
      y: 544.7,
      width: 268,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 534,
      width: 268,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 523.3,
      width: 268,
      height: 8,
      size: 7.5,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin org name under By: @378,70.5 (name-only; By: label kept separately).
  const signatureBy: ReportBrandingBox = {
    x: 378,
    y: 70.5,
    width: 180,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_95 (rpm_ref_1076 / MULTIMODAL TRANSPORT DOCUMENT / Jasper 95):
 * pin HAS logo @371×705 (132.57×64) mid-right above Taken-in-charge. Org chrome is
 * Delivery Agent (name + hub + Tel/Email) @304,555.5 under label @566.5 — NOT under-logo
 * letterhead (pin FRESA DEMO INDIA / Mumbai / Phone there is Fresa identity to strip).
 * Measured branding risked company under logo AND Delivery Agent (double chrome);
 * invented Printed By; parties still pin demo (4G / AL NASER); signature "FOR FRESA…"
 * @439.5,111.5. Keep agent contact above Ocean Vessel @538.5 / below label @566.5 and
 * right of V 299.5. issuer null; empty footer (no invented Printed By).
 */
export function normalizeHblDraftFormat95BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_95$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 371,
    y: 705,
    width: 132.57,
    height: 64,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @304,555.5).
  const company: ReportBrandingBox = {
    x: 304,
    y: 555.5,
    width: 260,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤564 so pad cannot overlap label @566.5.
  // Never include under-logo FRESA INDIA / Mumbai / Phone / Registration.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 304,
      y: 544.7,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 534,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Wipe under-logo Fresa INDIA/Mumbai/Phone/Registration (do not restamp org there).
  const letterheadWipe: ReportBrandingBox = {
    x: 320,
    y: 647,
    width: 250,
    height: 55,
    size: 7,
    color: '#000000',
  };
  // Pin "FOR FRESA DEMO INDIA PVT LTD" @439.5,111.5.
  const signatureBy: ReportBrandingBox = {
    x: 439.5,
    y: 111.5,
    width: 140,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, letterheadWipe],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

export function normalizeHblDraftFormat92BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_92$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 332,
    y: 632,
    width: 215.43,
    height: 104,
  };
  // FOR DELIVERY value stack (pin FRESA DEMO DUBAI UAE LLC @311,605.5).
  const company: ReportBrandingBox = {
    x: 311,
    y: 605.5,
    width: 250,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤616 so pad cannot overlap label @618.5.
  // Never include Booking/BL chip glyphs @761/746.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 311,
      y: 596.1,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 311,
      y: 586.8,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin org name above BY @293,71.3 (name-only; BY label restamped separately).
  const signatureBy: ReportBrandingBox = {
    x: 293,
    y: 71.3,
    width: 220,
    height: 10,
    size: 10,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_90 (rpm_ref_1035 / HBL Draft Jasper 90 / BILL OF LADING):
 * pin HAS logo @310×648 (252.71×122) mid-right above Taken-in-charge legal. Org chrome
 * is bottom-LEFT Delivery Agent (name + hub + Tel/Email) @24,83.5 under label @98.5 —
 * NOT top-right letterhead. Measured logo null; company @353,812 + addressLines on
 * BILL OF LADING / MTD / Shipment Reference chips (org wrongly under title); invented
 * Printed By; signature "For FRESA…" @312,97.5. Keep agent contact above H 20 / below
 * label @98.5 and left of V 298.5. issuer null; empty footer (no invented Printed By).
 */
export function normalizeHblDraftFormat90BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_90$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 310,
    y: 648,
    width: 252.71,
    height: 122,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @24,83.5).
  const company: ReportBrandingBox = {
    x: 24,
    y: 83.5,
    width: 260,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤95 so pad cannot overlap label @98.5.
  // Never include title/MTD/Shipment Reference chip glyphs @809/791/776.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 24,
      y: 72.7,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 24,
      y: 62,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @312,97.5.
  const signatureBy: ReportBrandingBox = {
    x: 312,
    y: 97.5,
    width: 180,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_89 (rpm_ref_1027 / HBL Draft Jasper 89 / MULTI-MODAL):
 * pin HAS logo @369×702 (134.64×65) mid-right above Taken-in-charge legal. Org chrome
 * is "To Obtain Delivery Contact" (name + hub + Tel/Email) @301,556.5 under label
 * @567.5. Measured branding sat on title @189.9,809.1; invented Printed By; parties
 * still pin demo (4G / AL NASER); signature "For FRESA…" @368,113.5; DRAFT @477,169.2;
 * Reg/MTD/FMC chips top-right. Keep agent contact above H 508.5 / below label @567.5
 * and right of V 297.5. issuer null; empty footer (no invented Printed By).
 */
export function normalizeHblDraftFormat89BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_89$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 369,
    y: 702,
    width: 134.64,
    height: 65,
  };
  // To Obtain Delivery value stack (pin FRESA DEMO DUBAI UAE LLC @301,556.5).
  const company: ReportBrandingBox = {
    x: 301,
    y: 556.5,
    width: 250,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤565 so pad cannot overlap label @567.5.
  // Never include Mode/Means / Route labels @499.4.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 301,
      y: 545.7,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 301,
      y: 535,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @368,113.5.
  const signatureBy: ReportBrandingBox = {
    x: 368,
    y: 113.5,
    width: 180,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_88 (rpm_ref_1026 / HBL Draft Jasper 88):
 * pin HAS logo @376×752 (145×70) mid-right above Party to contact. Org chrome is
 * "PARTY TO CONTACT FOR CARGO RELEASE" (name + hub + Tel/Email) @325,702.5 under
 * label @713.5 — NOT under-logo letterhead. Measured company @376,741 + addressLines
 * on BILL OF LADING chip @459,741.5/729.5; invented Printed By. Pin has Stamp and
 * Signature label only (no For/By org) — signatureBy null. Keep agent contact above
 * ~680 / below label @713.5 and right of V 320.5. Booking/BL chips are not addressLines.
 */
export function normalizeHblDraftFormat88BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_88$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 376,
    y: 752,
    width: 145,
    height: 70,
  };
  // Party-to-contact value stack (pin DUBAI UAE @325,702.5).
  const company: ReportBrandingBox = {
    x: 325,
    y: 702.5,
    width: 245,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤712 so pad cannot overlap label @713.5.
  // Never include Booking/BL chip glyphs @741.5/729.5 or under-logo invent @376,741.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 325,
      y: 693.1,
      width: 245,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 325,
      y: 683.7,
      width: 245,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_87 (rpm_ref_1025 / BILL OF LADING Jasper 87):
 * pin HAS logo @362×702 (149.14×72) mid-right above Delivery Agent. Org chrome
 * is DELIVERY AGENT (name + hub + Tel/Email) @302,531.5. Pin has "By:" form
 * label only (no For/By org) — signatureBy null. Invented Printed By must stay
 * cleared. Keep agent contact above EXPORTING CARRIER (~508) / below label
 * @542.5 and right of V 298.5. Doc/BL chips @780.2 are not addressLines.
 */
export function normalizeHblDraftFormat87BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_87$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 362,
    y: 702,
    width: 149.14,
    height: 72,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @302,531.5).
  const company: ReportBrandingBox = {
    x: 302,
    y: 531.5,
    width: 250,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤540 so pad cannot overlap label @542.5.
  // Never include Doc/BL chip glyphs @780.2.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 302,
      y: 522.1,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 302,
      y: 512.8,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

export function normalizeHblDraftFormat86BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_86$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 324,
    y: 686,
    width: 248.57,
    height: 120,
  };
  // Party-to-contact value stack (pin DUBAI UAE @325,575.5).
  const company: ReportBrandingBox = {
    x: 325,
    y: 575.5,
    width: 245,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤584 so pad cannot overlap label @586.5.
  // Never include BL chip @464,777.5 or top letterhead invent @353,812.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 325,
      y: 566.1,
      width: 245,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 325,
      y: 556.5,
      width: 245,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @399,51.5.
  const signatureBy: ReportBrandingBox = {
    x: 399,
    y: 51.5,
    width: 170,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_85 (rpm_ref_1020 / DRAFT for Ocean or Combined Transport):
 * pin HAS logo @408×760 (124.29×60). Measured company @408,749 + addressLines on
 * B/L chip PLMAAJEA @739.5 / "(5) B/L NUMBER" @722.5 collide under logo; invented
 * Printed By @ y≈22. Org chrome is "(8) FOR DELIVERY OF GOODS APPLY TO" cell
 * (name + hub + Tel/Email) @311,570.5 — pin has no FRESA DEMO there and no For/By
 * org signature (only "as agent…Deep Blue…" crumb). Keep agent contact above
 * routing floor (H 540.5) / below label @585.5 and right of ~x 301. Left 4G
 * letterhead is Fresa demo (skipped when bound). issuer null; empty footer.
 */
export function normalizeHblDraftFormat85BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_85$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 408,
    y: 760,
    width: 124.29,
    height: 60,
  };
  // FOR DELIVERY value stack (pin empty under label @585.5).
  const company: ReportBrandingBox = {
    x: 311,
    y: 570.5,
    width: 250,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤580 so pad cannot overlap label @585.5.
  // Never include Doc/BL chip glyphs @739.5/722.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 311,
      y: 560.1,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 311,
      y: 549.8,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_84 (rpm_ref_1019 / DRAFT HBL):
 * pin HAS logo @343×662 (184.36×89) filling CARRIER cell (no issuer under logo).
 * Org chrome is DESTINATION AGENT (name + hub + Tel/Email) @311,634.5.
 * Measured addressLines wrongly included PLACE OF RECEIPT @568.5; issuerCompany
 * duplicated Destination Agent; invented Printed By @ y≈22; pin has no For/By
 * org signature (only "(as agents on behalf of carrier)" @254,26.5). Keep agent
 * contact above Place of Receipt floor (H 576.5) / below label @646.5 and right
 * of V 300.5.
 */
export function normalizeHblDraftFormat84BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_84$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 343,
    y: 662,
    width: 184.36,
    height: 89,
  };
  // DESTINATION AGENT value stack (pin FRESA DEMO DUBAI UAE LLC @311,634.5).
  const company: ReportBrandingBox = {
    x: 311,
    y: 634.5,
    width: 250,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤643 so pad cannot overlap label @646.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 311,
      y: 625.1,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 311,
      y: 615.8,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_83 (rpm_ref_1001 / MULTI-MODAL TRANSPORT DOCUMENT):
 * pin has NO logo image. Org chrome is mid-right Delivery Agent (name + hub +
 * Tel/Email) @304,555.5 under label @566.5. Measured addressLines wrongly
 * included Route / Place of Transshipment @445,494.5; signature "For FRESA…"
 * @444.4,109.5; DRAFT @534.4,156.1; mid-right Taken-in-charge above agent
 * (H 646.5 / H 603.5). Keep agent contact above H 503.5 / below label @566.5
 * and right of V 299.5. issuer null; empty footer (no invented Printed By).
 */
export function normalizeHblDraftFormat83BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_83$/i.test(slots.code || '')) return slots;

  // Pin has no logo image — never invent a letterhead mark.
  const logo = null;
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @304,555.5).
  const company: ReportBrandingBox = {
    x: 304,
    y: 555.5,
    width: 250,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤564 so pad cannot overlap label @566.5.
  // Never include Route / Place of Transshipment @445,494.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 304,
      y: 544.7,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 534,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @444.4,109.5.
  const signatureBy: ReportBrandingBox = {
    x: 444.4,
    y: 109.5,
    width: 160,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_77 (rpm_ref_1225 / MULTIMODAL TRANSPORT DOCUMENT):
 * pin HAS logo @331×656 (236.14×114) mid-right above Taken-in-charge. Org
 * chrome is left Delivery Agent Details (name + hub + Tel/Email). Measured
 * logo null; company @353,812 + addressLines on title/MTD/BOOKING chips
 * (crowds letterhead); invented Printed By; signature "FOR FRESA…" @457.8,90.5.
 * Keep agent contact above H 20 / below label @90.5 and left of V 327.5.
 */
export function normalizeHblDraftFormat77BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_77$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 331,
    y: 656,
    width: 236.14,
    height: 114,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @30,76.5).
  const company: ReportBrandingBox = {
    x: 30,
    y: 76.5,
    width: 260,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤88 so pad cannot overlap label @90.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 30,
      y: 65.7,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 30,
      y: 55,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "FOR FRESA DEMO INDIA PVT LTD" @457.8,90.5.
  const signatureBy: ReportBrandingBox = {
    x: 457.8,
    y: 90.5,
    width: 160,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_75 (rpm_ref_962 / Bill of lading multimodal):
 * pin HAS logo @388×714 (111.9×54) under B/L chips (pin also paints a
 * duplicate @388×659 — use primary only). Org chrome is DESTINATION AGENT
 * (name + hub + Tel/Email) @302,624.5. Measured issuerCompany duplicated
 * Destination Agent; invented Printed By @ y≈22; empty SHIPPERS REFERENCE /
 * crowded B/L when bound; Arimo RECEIVED legal overflow; signature
 * "For FRESA… (as carrier)" @303,33.6. Keep agent contact above H 574.5 /
 * below label @635.8 and right of V 299.5.
 */
export function normalizeHblDraftFormat75BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_75$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 388,
    y: 714,
    width: 111.9,
    height: 54,
  };
  // DESTINATION AGENT value stack (pin FRESA DEMO DUBAI UAE LLC @302,624.5).
  const company: ReportBrandingBox = {
    x: 302,
    y: 624.5,
    width: 250,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤633 so pad cannot overlap label @635.8.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 302,
      y: 613.7,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 302,
      y: 603,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD (as carrier)" @303,33.6.
  const signatureBy: ReportBrandingBox = {
    x: 303,
    y: 33.6,
    width: 250,
    height: 10,
    size: 10,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_72 (rpm_ref_943 / BILL OF LADING):
 * pin HAS a small logo @21×793 (58×28) top-left + barcode @25×20 (clear).
 * Org chrome is FOR DELIVERY OF GOODS… (name + hub + Tel/Email) mid-right.
 * Measured addressLines wrongly included DOMESTIC ROUTING @554.5; barcode kept;
 * footer printedDateValue on DATE sample; empty BOOKING/BL when bound; Arimo
 * RECEIVED legal overflow. Keep agent contact above H 564.5 / below label
 * @632.5 and right of V 298.5. Pin has BY/AS CARRIER — no For/By org invent.
 */
export function normalizeHblDraftFormat72BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_72$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 21,
    y: 793,
    width: 58,
    height: 28,
  };
  // FOR DELIVERY value stack (pin FRESA DEMO DUBAI UAE LLC @303,620.5).
  const company: ReportBrandingBox = {
    x: 303,
    y: 620.5,
    width: 260,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — never wipe DOMESTIC ROUTING @554.5.
  // Keep wipe tops ≤630 so pad cannot overlap FOR DELIVERY label @632.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 303,
      y: 609.7,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 303,
      y: 588.3,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    barcode: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_70 (rpm_ref_933 / MULTIMODAL TRANSPORT DOCUMENT):
 * pin has NO logo. Org chrome is left Delivery Agent (name + hub + Tel/Email).
 * Measured company @353,812 + addressLines on BL/MTD chips (crowds title);
 * invented Printed By; mid-right Taken-in-charge cramped under Arimo;
 * BL Status DRAFT @300,151.6; signature "For FRESA…" @460.1,97.5.
 * Keep agent contact above H 33 / below label @97.5 and left of V 298.5.
 */
export function normalizeHblDraftFormat70BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_70$/i.test(slots.code || '')) return slots;

  // Pin has 0 images — never invent a letterhead logo.
  const logo = null;
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @24,82.5).
  const company: ReportBrandingBox = {
    x: 24,
    y: 82.5,
    width: 260,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — keep wipe tops ≤95 so pad cannot overlap label @97.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 24,
      y: 73.1,
      width: 260,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 24,
      y: 63.8,
      width: 260,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @460.1,97.5.
  const signatureBy: ReportBrandingBox = {
    x: 460.1,
    y: 97.5,
    width: 130,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_69 (rpm_ref_931 / MULTIMODAL OR PORT TO PORT):
 * pin HAS a logo @300×612.95 (271×128.05) mid-right above Place of Receipt.
 * Org chrome is left Delivery Agent (name + hub + Tel/Email) — no issuer under
 * logo. Measured logo null; company @353,812 + addressLines on title/DRAFT;
 * invented Printed By; hblNo fieldSlot on Bill of Lading Number label;
 * shipper fieldSlot on cargo @370.4. Signature "For :FRESA…" @441.1,72.5.
 * Keep agent contact above Freight H 113.5 / below label @180.4 and left of
 * V 298.5.
 */
export function normalizeHblDraftFormat69BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_69$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 300,
    y: 612.95,
    width: 271,
    height: 128.05,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @23,166.4).
  const company: ReportBrandingBox = {
    x: 23,
    y: 166.4,
    width: 270,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — never wipe Freight band @113.5.
  // Keep wipe tops ≤178 so pad cannot overlap label "Delivery Agent" @180.4.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 23,
      y: 155.7,
      width: 270,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 23,
      y: 134.3,
      width: 270,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For :FRESA DEMO INDIA PVT LTD" @441.1,72.5.
  const signatureBy: ReportBrandingBox = {
    x: 441.1,
    y: 72.5,
    width: 130,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_67 (rpm_ref_915 / MULTIMODAL TRANSPORT DOCUMENT):
 * pin HAS a logo @318×656 (236×114) above mid-right Taken-in-charge + Delivery
 * Agent. Org chrome is Delivery Agent (name + hub + Tel/Email) — no issuer under
 * logo. Measured logo null; invent Printed By; shipper fieldSlot on Particulars
 * @145.5; referenceNo on Shipment Reference label. Signature "FOR FRESA…"
 * @440.5,97.5. Keep agent contact above Ocean Vessel @538.5 / below label
 * @566.5 and right of V 299.5.
 */
export function normalizeHblDraftFormat67BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_67$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 318,
    y: 656,
    width: 236,
    height: 114,
  };
  // Delivery Agent value stack (pin FRESA DEMO @304,555.5).
  const company: ReportBrandingBox = {
    x: 304,
    y: 555.5,
    width: 260,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + TEL/EMAIL — never wipe Ocean Vessel / Port labels @538.5/510.4.
  // Keep wipe tops ≤562 so pad cannot overlap label "Delivery Agent" @566.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 304,
      y: 544.7,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 534,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "FOR FRESA DEMO INDIA PVT LTD" @440.5,97.5.
  const signatureBy: ReportBrandingBox = {
    x: 440.5,
    y: 97.5,
    width: 130,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_65 (rpm_ref_913 / MULTI-MODAL TRANSPORT DOCUMENT):
 * pin HAS a logo @350×660 (182.3×88) above mid-right Taken-in-charge legal +
 * Delivery Agent. Org chrome is Delivery Agent (name + city + Tel/Email) — no
 * issuer under logo. Measured addressLines wrongly included Mode/Means + Route
 * @520.5; issuerCompany duplicated company; invented Printed By; shipper
 * fieldSlot on Particulars; hblNo fieldSlot past HBL chip. Signature "For
 * FRESA…" @343,85.5. DRAFT @474,132.7. Keep agent contact above Mode @520.5 /
 * below label @590.5 and right of V 299.5.
 */
export function normalizeHblDraftFormat65BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_65$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 350,
    y: 660,
    width: 182.3,
    height: 88,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI @306,577.5).
  const company: ReportBrandingBox = {
    x: 306,
    y: 577.5,
    width: 250,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email only — never wipe Mode / Means @520.5 or Route label.
  // Keep wipe tops ≤586 so pad cannot overlap label "Delivery Agent" @590.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 306,
      y: 566.7,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 306,
      y: 545.3,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @343,85.5.
  const signatureBy: ReportBrandingBox = {
    x: 343,
    y: 85.5,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_64 (rpm_ref_909 / Jasper 64 / Bill of Lading):
 * pin HAS a logo @384×741 (107.7×52). Org chrome is Delivery Agent (name + city
 * + Tel/Email) — no issuer under logo (Bill of Lading title + ICC clauses live
 * there). Measured addressLines wrongly included "Place of issue" @570.7 — that
 * wipe erases the routing label. Invented Printed By @ y≈22 nicks outer H 31 /
 * As agents only. Signature is "by FRESA DEMO…" @324,33.3. Same family as
 * Format-41 with lower freight/signature band (H 161 / 84.5).
 */
export function normalizeHblDraftFormat64BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_64$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 384,
    y: 741,
    width: 107.7,
    height: 52,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI @302,638.5).
  const company: ReportBrandingBox = {
    x: 302,
    y: 638.5,
    width: 250,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // City + Tel/Email only — never wipe Place of issue @570.7.
  // Keep wipe tops ≤646 so pad cannot overlap label "Delivery Agent" @650.7.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 302,
      y: 629.1,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 302,
      y: 619.8,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "by FRESA DEMO INDIA PVT LTD" @324,33.3.
  const signatureBy: ReportBrandingBox = {
    x: 324,
    y: 33.3,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_63 (rpm_ref_895 / Bill of Lading OR COMBINED TRANSPORT):
 * pin HAS a logo @322×632.8 (251×121.2) above Delivery apply-to, DRAFT @214,175.4,
 * NON-NEGOTIABLE @426,168, BL NO PLMAAJEA @424,782.7, NAFL legal mid-right,
 * As Agents for the Carrier (no For/By org). Measured logo null; invented Printed
 * By; hblNo fieldSlot on title. Keep agent contact above H 555 / below label
 * @605.5 and right of V 320.5.
 */
export function normalizeHblDraftFormat63BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_63$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 322,
    y: 632.8,
    width: 251,
    height: 121.2,
  };
  const company: ReportBrandingBox = {
    x: 323,
    y: 594.5,
    width: 240,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [
    {
      x: 323,
      y: 585.1,
      width: 240,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 323,
      y: 575.8,
      width: 240,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_61 (rpm_ref_887 / BILL OF LADING): pin HAS a large logo
 * @303×618 (265.1×128) above Delivery Agent, DRAFT @459.7,775.6, BL chip
 * (PLMAAJEA @500,760.5) + Shipment Reference row, Delivery Agent @303,607.5,
 * LAW AND JURISDICTION left footer. Measured logo null; addressLines included
 * Mode/Means + Number of Original; invented Printed By; signatureBy null on pin
 * (do not invent By/For); empty BL when mis-stamped. Keep agent contact above
 * Mode/Means @544.5 / below label @607.5 and right of V 299.5.
 */
export function normalizeHblDraftFormat61BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_61$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 303,
    y: 618,
    width: 265.1,
    height: 128,
  };
  const company: ReportBrandingBox = {
    x: 303,
    y: 597.5,
    width: 260,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email only — never wipe Mode/Means @544.5 or Number of Original.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 303,
      y: 588.1,
      width: 260,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 303,
      y: 578.8,
      width: 260,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_60 (rpm_ref_881 / COMBINED TRANSPORT DOCUMENT BILL OF
 * LADING): pin HAS a logo @341×675 (192.6×93) under BL/Reference chips, DRAFT
 * @483.2,799.2, Delivery Agent mid-right (FRESA DEMO @317,580.5), RECEIVED legal,
 * signature "For FRESA…" @333,93.5. Measured issuerCompany duplicated agent;
 * invented Printed By; empty Reference/BL when bound (hblNo on title). Keep
 * agent contact above H 514.5 / below label @592.5 and right of V 313.5.
 */
export function normalizeHblDraftFormat60BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_60$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 341,
    y: 675,
    width: 192.64,
    height: 93,
  };
  const company: ReportBrandingBox = {
    x: 317,
    y: 580.5,
    width: 240,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  const addressLines: ReportBrandingBox[] = [
    {
      x: 317,
      y: 571.1,
      width: 240,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 317,
      y: 561.8,
      width: 240,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  const signatureBy: ReportBrandingBox = {
    x: 333,
    y: 93.5,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_59 (rpm_ref_872 / MULTIMODAL TRANSPORT DOCUMENT):
 * pin HAS a logo @386×705 (101.5×49), issuer under logo (Fresa Mumbai crumbs on
 * pin), DRAFT @473.2,792.1, MTD/Shipment Reference chips, Taken-in-charge legal,
 * Delivery Agent LEFT under Other Particulars (FRESA DEMO @22,84.5), signature
 * "FOR FRESA…" @439.5,97.5 + Authorised Signatory. Measured addressLines sat on
 * MUMBAI/INDIA; invented Printed By; empty Ref chips when bound; signature used
 * By. Keep Delivery Agent contact above H 31 / below label @84.5; issuer Tel
 * above Taken-in-charge (~620).
 */
export function normalizeHblDraftFormat59BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_59$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 386,
    y: 705,
    width: 101.5,
    height: 49,
  };
  // Issuer under logo (pin Fresa branch crumbs wiped; stamp org name).
  const issuerCompany: ReportBrandingBox = {
    x: 386,
    y: 694,
    width: 180,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  // Tel / Email under issuer — stay above Taken-in-charge / MTO band (~625).
  const issuerAddressLines: ReportBrandingBox[] = [
    {
      x: 386,
      y: 682,
      width: 180,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 386,
      y: 670,
      width: 180,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Delivery Agent value stack under restamped "DELIVERY AGENT :" @84.5.
  const company: ReportBrandingBox = {
    x: 22,
    y: 73.7,
    width: 270,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email — keep tops ≤80 so pad cannot overlap Delivery Agent @84.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 22,
      y: 63,
      width: 270,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 22,
      y: 52.5,
      width: 270,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  // Clear Fresa MTO/DGS crumb under logo (issuer slots wipe MUMBAI/INDIA/Ph).
  const issuerSampleWipes: ReportBrandingBox[] = [
    {
      x: 305,
      y: 618,
      width: 265,
      height: 22,
      size: 9,
      color: '#000000',
    },
  ];
  // Pin "FOR FRESA DEMO INDIA PVT LTD" @439.5,97.5.
  const signatureBy: ReportBrandingBox = {
    x: 439.5,
    y: 97.5,
    width: 160,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, ...issuerSampleWipes],
    issuerCompany,
    issuerAddressLines,
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_56 (rpm_ref_838 / BILL OF LADING NOT NEGOTIABLE):
 * pin HAS a logo @321×631 (232.8×110) mid-right above H 624 (7th Sea mark —
 * no issuer under logo), DRAFT @414.7,554, Delivery Agent LEFT (FRESA DEMO
 * @23,82.5), signature "By" @301,34.7 under Signed as Agents of the Carrier,
 * Singapore LAW + RECEIVED legal. Measured logo null (default fallback + org
 * logo → layered 7th Sea/Zoyan); company @353,812 + addressLines on BL chips;
 * invented Printed By; Delivery Agent blank. Keep agent contact above H 20 /
 * below label @95.5 and left of V 298.5.
 */
export function normalizeHblDraftFormat56BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_56$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 321,
    y: 631,
    width: 232.8,
    height: 110,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @23,82.5).
  const company: ReportBrandingBox = {
    x: 23,
    y: 82.5,
    width: 270,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email — keep tops ≤90 so pad cannot overlap Delivery Agent @95.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 23,
      y: 73.1,
      width: 270,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 23,
      y: 63.7,
      width: 270,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "By" label @301,34.7 — stamp `By {org}` over it.
  const signatureBy: ReportBrandingBox = {
    x: 301,
    y: 34.7,
    width: 250,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_55 (rpm_ref_824 / MULTIMODAL TRANSPORT DOCUMENT /
 * BILL OF LADING): pin HAS a large logo @332×547.2 (242×116.8) in the mid-right
 * letterhead cell (no issuer text under logo), For Delivery Apply to LEFT
 * (DUBAI UAE @84,123.5 + TEL @114.1), signature "For FRESA…" @460.1,85.5 +
 * Authorised Signatory @505.1,63.5. Measured logo null; company @353,812 +
 * addressLines on title/MTD/Ref (layered letterhead); invented Printed By;
 * signature used By. Keep For Delivery contact above H 50 / below label @136.5
 * and left of V 331.5. Pin Date of Period of Delivery sample is JEBEL ALI
 * (same as Place of Delivery) — not a live date field.
 */
export function normalizeHblDraftFormat55BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_55$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 332,
    y: 547.2,
    width: 242,
    height: 116.8,
  };
  // For Delivery Apply to value stack (pin DUBAI UAE @84,123.5).
  const company: ReportBrandingBox = {
    x: 84,
    y: 123.5,
    width: 230,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email — keep tops ≤130 so pad cannot overlap label @136.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 84,
      y: 114.1,
      width: 230,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 84,
      y: 104.7,
      width: 230,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @460.1,85.5.
  const signatureBy: ReportBrandingBox = {
    x: 460.1,
    y: 85.5,
    width: 160,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_54 (rpm_ref_821 / BILL OF LADING MULTIMODAL OR PORT TO PORT):
 * pin HAS a logo @362×647 (150.3×71) filling the mid-right letterhead cell above
 * H 646.5 (no issuer text under logo — measured company @362,636 crowded For
 * Delivery), For Delivery Please apply to @303,637.5 (city+TEL on pin),
 * signature "For FRESA…" @302,56.5, Jurisdiction legal right of charges.
 * Invented Printed By @ y≈22. Keep For Delivery contact above routing floor
 * (H 536.5) and right of V 299.5; wipe tops ≤635 so pad cannot overlap label.
 */
export function normalizeHblDraftFormat54BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_54$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 362,
    y: 647,
    width: 150.3,
    height: 71,
  };
  // For Delivery value stack (pin DUBAI UAE @303,623.4) — stamp org name here.
  const company: ReportBrandingBox = {
    x: 303,
    y: 623.4,
    width: 250,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email — keep tops ≤635 so pad cannot overlap For Delivery @637.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 303,
      y: 611.3,
      width: 250,
      height: 9,
      size: 9,
      color: '#000000',
      align: 'left',
    },
    {
      x: 303,
      y: 599.3,
      width: 250,
      height: 9,
      size: 9,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @302,56.5.
  const signatureBy: ReportBrandingBox = {
    x: 302,
    y: 56.5,
    width: 250,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

export function normalizeHblDraftFormat53BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_53$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 332,
    y: 547.2,
    width: 242,
    height: 116.8,
  };
  // For Delivery Apply to value stack (pin FRESA DEMO DUBAI UAE LLC @84,112.4).
  const company: ReportBrandingBox = {
    x: 84,
    y: 112.4,
    width: 230,
    height: 9,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email — keep tops ≤120 so pad cannot overlap label @126.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 84,
      y: 100.3,
      width: 230,
      height: 9,
      size: 9,
      color: '#000000',
      align: 'left',
    },
    {
      x: 84,
      y: 88.3,
      width: 230,
      height: 9,
      size: 9,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @444.4,73.5.
  const signatureBy: ReportBrandingBox = {
    x: 444.4,
    y: 73.5,
    width: 160,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_52 (rpm_ref_804 / BILL OF LADING MULTI-MODAL):
 * pin HAS a logo @395×695 (84.9×41), issuer under logo (FRESA DEMO @380.1,685.7),
 * Destination Agent @303,613.7 (city+TEL only on pin), DRAFT @545.9,797.7,
 * signature "For FRESA…" @460,82.7. Measured company duplicated issuer;
 * addressLines included FMC @635.4; wide phone wipe @315.5×655; invented
 * Printed By @ y≈22. Keep Destination Agent contact above routing floor
 * (H 574.5) and right of V 299.5; issuer Tel/Email above Destination Agent.
 */
export function normalizeHblDraftFormat52BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_52$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 395,
    y: 695,
    width: 84.9,
    height: 41,
  };
  // Issuer under logo (pin FRESA DEMO INDIA PVT LTD @380.1,685.7).
  const issuerCompany: ReportBrandingBox = {
    x: 380.1,
    y: 685.7,
    width: 185,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Tel / Email under issuer — stay above Destination Agent band (H 622.5).
  const issuerAddressLines: ReportBrandingBox[] = [
    {
      x: 380.1,
      y: 672,
      width: 185,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 380.1,
      y: 662,
      width: 185,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Destination Agent value stack under restamped label @610.
  const company: ReportBrandingBox = {
    x: 303,
    y: 600,
    width: 250,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email — keep tops ≤607 so pad cannot overlap Destination Agent @610.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 303,
      y: 591,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 303,
      y: 582,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Clear Fresa phone / MTO / FMC crumbs (pin @655→635) — not issuer Tel @672.
  const issuerSampleWipes: ReportBrandingBox[] = [
    {
      x: 310,
      y: 630,
      width: 255,
      height: 28,
      size: 7,
      color: '#000000',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @460,82.7.
  const signatureBy: ReportBrandingBox = {
    x: 460,
    y: 82.7,
    width: 160,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, ...issuerSampleWipes],
    issuerCompany,
    issuerAddressLines,
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_51 (rpm_ref_790 / MULTIMODAL TRANSPORT DOCUMENT):
 * pin HAS a logo @352×660 (167.8×81) under DRAFT / above Received legal,
 * Delivery Agent (FRESA DEMO DUBAI @304,556.5) mid-right, MTD/Ref chips,
 * signature "FOR FRESA DEMO…" @455.8,98.5 + Authorised Signatory + AS AGENTS.
 * Measured addressLines wrongly included Mode/Means @511.5 / Route @441 /
 * FCL @498.5. Invented Printed By @ y≈22 nicks AS AGENTS. Keep agent contact
 * above Place of Delivery / Mode floor (H 519.5) and right of V 300.5.
 */
export function normalizeHblDraftFormat51BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_51$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 352,
    y: 660,
    width: 167.8,
    height: 81,
  };
  // Org under restamped Delivery Agent @561 — nudged ~4pt below pin @556.5.
  const company: ReportBrandingBox = {
    x: 304,
    y: 552,
    width: 250,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email only — never wipe Mode/Means @511.5 / FCL @498.5.
  // Keep wipe tops ≤558 so pad cannot overlap restamped "Delivery Agent" @561.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 304,
      y: 543,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 304,
      y: 534,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "FOR FRESA DEMO INDIA PVT LTD" @455.8,98.5.
  const signatureBy: ReportBrandingBox = {
    x: 455.8,
    y: 98.5,
    width: 160,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_46 (rpm_ref_781 / Combined Transport BILL OF LADING):
 * pin HAS a logo @341×675 (192.6×93) under the BL chip, Delivery Agent
 * (FRESA DEMO DUBAI @317,580.5) in the mid-right cell, DRAFT @483.2,799.2, and
 * signature "For FRESA DEMO…" @333,93.5. Measured issuerCompany wrongly
 * duplicated the agent name. Invented Printed By @ y≈22 nicks CARRIER'S
 * RECEIPT / For line. Keep agent contact above Place of Delivery floor
 * (H 514.5) and right of V 313.5.
 */
export function normalizeHblDraftFormat46BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_46$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 341,
    y: 675,
    width: 192.64,
    height: 93,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI UAE LLC @317,580.5).
  const company: ReportBrandingBox = {
    x: 317,
    y: 580.5,
    width: 240,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Hub + Tel/Email only — never wipe Place of Delivery @506.5.
  // Keep wipe tops ≤590 so pad cannot overlap label "Delivery Agent" @592.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 317,
      y: 571.1,
      width: 240,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 317,
      y: 561.8,
      width: 240,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "For FRESA DEMO INDIA PVT LTD" @333,93.5.
  const signatureBy: ReportBrandingBox = {
    x: 333,
    y: 93.5,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_43 (rpm_ref_754 / Jasper 43 SGSIN / BILL OF LADING):
 * pin HAS a logo @363×702 (149.1×72) above mid-right legal. Org chrome is
 * Delivery Agent at BOTTOM LEFT (FRESA DEMO DUBAI @23,156.1) — measured
 * `company` wrongly sat under the logo @363,691 (would invent chrome into the
 * legal gap). Invented Printed By @ y≈22 nicks Singapore LAW / Note body.
 * Keep agent contact above Place and Date floor (H 129.5) and left of V 383.5.
 */
export function normalizeHblDraftFormat43BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_43$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 363,
    y: 702,
    width: 149.1,
    height: 72,
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI @23,156.1) — left column.
  const company: ReportBrandingBox = {
    x: 23,
    y: 156.1,
    width: 350,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // City + Tel/Email only — never wipe Place and Date @120.5 / AS CARRIER @93.5.
  // Keep wipe tops ≤162 so pad cannot overlap label "Delivery Agent" @165.5.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 23,
      y: 146.8,
      width: 350,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 23,
      y: 137.4,
      width: 350,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_42 (rpm_ref_745 / Jasper 42 / BILL OF LADING FOR):
 * pin HAS a left issuer letterhead (FRESA DEMO INDIA @22,814.4 + logo
 * @121×771 72.5×35) AND Delivery Agent chrome (FRESA DEMO DUBAI @301,706.5).
 * Measured addressLines wrongly included "Country of Origin" @654.4 / INDIA
 * @640.5 — those wipes erase the origin label. Invented Printed By @ y≈22
 * nicks bottom H 20.5. Pin has no By/For signature line. Keep agent contact
 * above Country of Origin floor (H 662.5).
 */
export function normalizeHblDraftFormat42BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_42$/i.test(slots.code || '')) return slots;

  // Pin logo sits under left issuer name (pdfjs CTM 72.5×35 @121,771).
  const logo: ReportBrandingBox = {
    x: 121,
    y: 771,
    width: 72.5,
    height: 35,
  };
  // Left issuer name only (no Tel/Email under it on the pin).
  // Clamp width left of logo @121 so long org names cannot paint into the mark.
  const issuerCompany: ReportBrandingBox = {
    x: 22,
    y: 814.4,
    width: Math.max(40, logo.x - 22 - 4),
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Delivery Agent value stack (pin FRESA DEMO DUBAI @301,706.5).
  const company: ReportBrandingBox = {
    x: 301,
    y: 706.5,
    width: 250,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // City + Tel/Email only — never wipe Country of Origin @654.4.
  // Keep wipe tops ≤716 so pad cannot overlap label "Delivery Agent" @721.4.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 301,
      y: 695.7,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 301,
      y: 685,
      width: 250,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [issuerCompany, company, ...addressLines],
    issuerCompany,
    issuerAddressLines: [],
    signatureBy: null,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_41 (rpm_ref_721 / Jasper 41 / Bill of Lading):
 * pin HAS a logo @357×723 (145×70). Org chrome is Delivery Agent (name + city
 * + Tel/Email) — there is no issuer letterhead under the logo (Bill of Lading
 * title + ICC clauses live there). Measured addressLines wrongly included
 * "Place of issue" @570.7 — that wipe erases the routing label. Invented
 * Printed By @ y≈22 nicks outer H 31 / As agents only. Signature is
 * "by FRESA DEMO…" @324,43.3.
 */
export function normalizeHblDraftFormat41BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_41$/i.test(slots.code || '')) return slots;

  const logo = slots.logo
    ? {
        x: 357,
        y: 723,
        width: 145,
        height: 70,
      }
    : null;
  // Delivery Agent value stack (pin FRESA DEMO DUBAI @302,638.5).
  const company: ReportBrandingBox = {
    x: 302,
    y: 638.5,
    width: 250,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // City + Tel/Email only — never wipe Place of issue @570.7.
  // Keep wipe tops ≤646 so pad cannot overlap label "Delivery Agent" @650.7.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 302,
      y: 629.1,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 302,
      y: 619.8,
      width: 250,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  // Pin "by FRESA DEMO INDIA PVT LTD" @324,43.3.
  const signatureBy: ReportBrandingBox = {
    x: 324,
    y: 43.3,
    width: 220,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    // Do not set issuerCompany — same box as `company` would double-stamp.
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_36 (rpm_ref_703 / Jasper 36 / BILL OF LADDING):
 * pin HAS a logo @301.3×623.4 with issuer company ABOVE it (FRESA DEMO INDIA
 * @309.4,712.5) and contact stack to the right (@421.7, 682→621). Measured
 * `company` wrongly sat under the logo @612.4; addressLines were legal-text
 * glyph crumbs @590.6 that wipe the multimodal clauses; invented Printed By
 * @ y≈22 is not on the pin; signature leaves "INDIA PVT LTD" after skipping
 * "For FRESA DEMO". Keep chrome above legal floor (H 604.5).
 */
export function normalizeHblDraftFormat36BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_36$/i.test(slots.code || '')) return slots;

  const logo = slots.logo
    ? {
        x: 301.3,
        y: 623.4,
        width: 96.4,
        height: 62.4,
      }
    : null;
  // Issuer name above the logo (pin FRESA DEMO INDIA PVT LTD @309.4,712.5).
  const company: ReportBrandingBox = {
    x: 309.4,
    y: 712.5,
    width: 260,
    height: 14,
    size: 14,
    color: '#000000',
    align: 'left',
  };
  // Hub / phone / email — right of logo, above legal floor (H 604.5).
  const addressLines: ReportBrandingBox[] = [
    {
      x: 421.7,
      y: 682.4,
      width: 155,
      height: 9,
      size: 9,
      color: '#000000',
      align: 'left',
    },
    {
      x: 421.7,
      y: 662,
      width: 155,
      height: 9,
      size: 9,
      color: '#000000',
      align: 'left',
    },
    {
      x: 421.7,
      y: 641.6,
      width: 155,
      height: 9,
      size: 9,
      color: '#000000',
      align: 'left',
    },
  ];
  // Clear pin Registered No. label+value under contact (Fresa MTO id).
  const registeredWipe: ReportBrandingBox = {
    x: 421.7,
    y: 621.2,
    width: 155,
    height: 20,
    size: 9,
    color: '#000000',
    align: 'left',
  };
  // Pin "For FRESA DEMO" @448.1,131.3 + "INDIA PVT LTD" @458.6,114.9.
  const signatureBy: ReportBrandingBox = {
    x: 448.1,
    y: 131.3,
    width: 130,
    height: 14,
    size: 14,
    color: '#000000',
    align: 'left',
  };
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines, registeredWipe],
    // Do not set issuerCompany — same box as `company` would double-stamp the name.
    issuerCompany: null,
    issuerAddressLines: [],
    signatureBy,
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * HBL_DRAFT_REPORT_FORMAT_25 (rpm_ref_643 / Jasper 25): pin HAS a top-right
 * logo. Org chrome is Delivery Agent (name + city + Tel/Email). Measured
 * addressLines wrongly included cargo WEIGHT / MEASUREMENT headers @ y≈496.7 —
 * those wipes erase particulars labels and nick H 506/491. Pin has no Printed
 * By / Printed Date (y≈22 is the combined-transport footnote).
 */
export function normalizeHblDraftFormat25BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_25$/i.test(slots.code || '')) return slots;

  const logo = slots.logo
    ? {
        x: 365,
        y: 751,
        width: 145,
        height: 70,
      }
    : null;
  const company: ReportBrandingBox = {
    x: 303,
    y: 551.5,
    width: 160,
    height: 7,
    size: 7,
    color: '#000000',
    align: 'left',
  };
  // Keep agent contact above particulars header (H 506 / PARTICULARS @509).
  const addressLines: ReportBrandingBox[] = [
    {
      x: 303,
      y: 542.1,
      width: 160,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
    {
      x: 303,
      y: 532.8,
      width: 205,
      height: 7,
      size: 7,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: null,
      poweredByWipe: null,
    },
  };
}

/**
 * FG_HBL_FORMAT_20 (rpm_ref_613): pin has NO logo. Org chrome is Destination
 * Agent (name + city + phone/email only). The measured addressLines wrongly
 * included the tariff disclaimer @ y≈536.8 — that wipe nicks routing H 544.5.
 * Footer is page-label only (no Printed By / Printed Date on the pin).
 */
/**
 * FG_HBL_MAGICLOGISYS / FG_HBL_FORMAT_10 (Jasper 10): pin letterhead under logo
 * is company @380,736.3 + street @329.8,727.3 + city @420,718.2. Measured
 * addressLines only kept the 32pt "MUMBAI" slot — live org address looked half
 * missing. Expand address slots to the full right column above H 662 / legal.
 */
export function normalizeFgHblMagiclogisysBrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^(FG_HBL_MAGICLOGISYS|FG_HBL_FORMAT_10)$/i.test(slots.code || '')) return slots;

  const logo: ReportBrandingBox = {
    x: 374,
    y: 743,
    width: 126.4,
    height: 61,
  };
  // Full right-column width under logo — long org names (e.g. KingFisher Wings
  // Logistics) must not mid-char clip in the 180pt slot.
  const company: ReportBrandingBox = {
    x: 330,
    y: 736.3,
    width: 230,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Street + continuation + hub — pin street baseline 727.3, city 718.2; leave
  // room above legal "Taken in charge…" @655.8 / H 662.
  const addressLines: ReportBrandingBox[] = [
    {
      x: 329.8,
      y: 727.3,
      width: 230,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 329.8,
      y: 718.2,
      width: 230,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 329.8,
      y: 709.2,
      width: 230,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 329.8,
      y: 700.2,
      width: 230,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo: slots.logo || logo,
    // Bound chrome owns the under-logo issuer name+address (stamps name last).
    // Keep company null so applyBranding does not paint a name that the address
    // wipe then erases — looks like a truncated company letterhead.
    company: null,
    addressLines: [],
    companyWipes: [company, ...addressLines],
    // Bound chrome owns issuer under logo. issuerCompany would wipe the address
    // band and paint Tel/Email over it (looks like a truncated address).
    issuerCompany: null,
    issuerAddressLines: [],
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: slots.footer?.pageLabel || null,
      poweredByWipe: null,
    },
  };
}

export function normalizeFgHblFormat20BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^FG_HBL_FORMAT_20$/i.test(slots.code || '')) return slots;

  // Destination Agent cell — pin density (name + hub + TEL/EMAIL). Wide enough
  // that live org address does not mid-char clip before H 544.5.
  const company: ReportBrandingBox = {
    x: 302,
    y: 599.5,
    width: 260,
    height: 8,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  // Keep agent contact above Notify/routing floor (H 544.5).
  const addressLines: ReportBrandingBox[] = [
    {
      x: 302,
      y: 588.7,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 302,
      y: 578,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 302,
      y: 567,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 302,
      y: 556,
      width: 260,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
  ];
  return {
    ...slots,
    logo: null,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
    footer: {
      printedByLabel: null,
      printedByValue: null,
      printedDateLabel: null,
      printedDateValue: null,
      pageLabel: slots.footer?.pageLabel || {
        x: 518.8,
        y: 25.1,
        width: 22.2,
        height: 7,
        size: 7,
        color: '#000000',
      },
      poweredByWipe: null,
    },
  };
}

/**
 * FG_HBL_FORMAT_1: pin rpm_ref_388 has NO logo image (0 paint ops). Keep org
 * company text only in Issuing Carrier Agent, above Agent's IATA Code (~y 581).
 */
export function normalizeFgHblFormat1BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^FG_HBL_FORMAT_1$/i.test(slots.code || '')) return slots;

  // Pin layout (rpm_ref_388):
  //   Agent name label @ y≈628.5 → value band → H 589 → IATA/Account @ y≈581.5.
  // Org chrome stays in the value band only (above IATA floor).
  const iataFloor = 590;
  const companyX = 13;
  const company: ReportBrandingBox = {
    x: companyX,
    y: 616,
    width: 250,
    height: 9,
    size: 9,
    color: '#0F4D96',
    align: 'left',
  };
  const addressY = Math.max(iataFloor, round(company.y - 12));
  const addressLines: ReportBrandingBox[] =
    addressY >= iataFloor
      ? [
          {
            x: companyX,
            y: addressY,
            width: 250,
            height: 7,
            size: 7,
            color: '#000000',
            align: 'left',
          },
        ]
      : [];

  return {
    ...slots,
    logo: null,
    company,
    addressLines,
    companyWipes: [],
  };
}

/**
 * Guarantee logo + company + footer chrome so every measured PDF paints
 * Fresa-aligned letterhead. Ocean HBL never invents a top-left logo (Shipper).
 */
export function ensureReportBrandingChrome(
  slots: ReportBrandingSlots | undefined,
  face: Pick<OfficialMeasuredFace, 'code' | 'widthPt' | 'heightPt' | 'rotateDeg'>,
): ReportBrandingSlots {
  const rotateDeg = Number(face.rotateDeg) || 0;
  const isHbl = /^(HBL_|FG_HBL_)/i.test(face.code);
  let base: ReportBrandingSlots = slots
    ? {
        ...slots,
        addressLines: slots.addressLines || [],
        companyWipes: slots.companyWipes || [],
        footer: slots.footer || emptyFooter(),
      }
    : {
        code: face.code,
        logo: null,
        company: null,
        addressLines: [],
        companyWipes: [],
        headerBand: null,
        footer: emptyFooter(),
      };
  base = normalizeHblDraftFormat29BrandingSlots(base);
  base = normalizeHblDraftFormat25BrandingSlots(base);
  base = normalizeHblDraftFormat26BrandingSlots(base);
  base = normalizeHblDraftFormat27BrandingSlots(base);
  base = normalizeHblDraftFormat36BrandingSlots(base);
  base = normalizeHblDraftFormat40BrandingSlots(base);
  base = normalizeHblDraftFormat41BrandingSlots(base);
  base = normalizeHblDraftFormat42BrandingSlots(base);
  base = normalizeHblDraftFormat43BrandingSlots(base);
  base = normalizeHblDraftFormat44BrandingSlots(base);
  base = normalizeHblDraftFormat45BrandingSlots(base);
  base = normalizeHblDraftFormat46BrandingSlots(base);
  base = normalizeHblDraftFormat47BrandingSlots(base);
  base = normalizeHblDraftFormat48BrandingSlots(base);
  base = normalizeHblDraftFormat49BrandingSlots(base);
  base = normalizeHblDraftFormat50BrandingSlots(base);
  base = normalizeHblDraftFormat51BrandingSlots(base);
  base = normalizeHblDraftFormat52BrandingSlots(base);
  base = normalizeHblDraftFormat53BrandingSlots(base);
  base = normalizeHblDraftFormat54BrandingSlots(base);
  base = normalizeHblDraftFormat55BrandingSlots(base);
  base = normalizeHblDraftFormat56BrandingSlots(base);
  base = normalizeHblDraftFormat59BrandingSlots(base);
  base = normalizeHblDraftFormat60BrandingSlots(base);
  base = normalizeHblDraftFormat61BrandingSlots(base);
  base = normalizeHblDraftFormat63BrandingSlots(base);
  base = normalizeHblDraftFormat64BrandingSlots(base);
  base = normalizeHblDraftFormat65BrandingSlots(base);
  base = normalizeHblDraftFormat66BrandingSlots(base);
  base = normalizeHblDraftFormat67BrandingSlots(base);
  base = normalizeHblDraftFormat69BrandingSlots(base);
  base = normalizeHblDraftFormat70BrandingSlots(base);
  base = normalizeHblDraftFormat72BrandingSlots(base);
  base = normalizeHblDraftFormat75BrandingSlots(base);
  base = normalizeHblDraftFormat77BrandingSlots(base);
  base = normalizeHblDraftFormat83BrandingSlots(base);
  base = normalizeHblDraftFormat84BrandingSlots(base);
  base = normalizeHblDraftFormat85BrandingSlots(base);
  base = normalizeHblDraftFormat86BrandingSlots(base);
  base = normalizeHblDraftFormat87BrandingSlots(base);
  base = normalizeHblDraftFormat88BrandingSlots(base);
  base = normalizeHblDraftFormat89BrandingSlots(base);
  base = normalizeHblDraftFormat90BrandingSlots(base);
  base = normalizeHblDraftFormat92BrandingSlots(base);
  base = normalizeHblDraftFormat95BrandingSlots(base);
  base = normalizeHblDraftFormat96BrandingSlots(base);
  base = normalizeHblDraftFormat97BrandingSlots(base);
  base = normalizeHblDraftFormat99BrandingSlots(base);
  base = normalizeHblDraftFormat100BrandingSlots(base);
  base = normalizeHblDraftFormat101BrandingSlots(base);
  base = normalizeHblDraftFormat102BrandingSlots(base);
  base = normalizeHblDraftFormat107BrandingSlots(base);
  base = normalizeHblDraftFormat109BrandingSlots(base);
  base = normalizeHblDraftFormat114BrandingSlots(base);
  base = normalizeHblDraftFormat116BrandingSlots(base);
  base = normalizeHblDraftFormat117BrandingSlots(base);
  base = normalizeHblDraftFormat118BrandingSlots(base);
  base = normalizeHblDraftFormat120BrandingSlots(base);
  base = normalizeHblDraftFormat122BrandingSlots(base);
  base = normalizeHblDraftFormat127BrandingSlots(base);
  base = normalizeHblDraftFormat128BrandingSlots(base);
  base = normalizeHblDraftFormat129BrandingSlots(base);
  base = normalizeHblDraftFormat130BrandingSlots(base);
  base = normalizeHblDraftFormat132BrandingSlots(base);
  base = normalizeHblDraftFormat134BrandingSlots(base);
  base = normalizeHblDraftFormat135BrandingSlots(base);
  base = normalizeHblDraftFormat136BrandingSlots(base);
  base = normalizeHblDraftFormat137BrandingSlots(base);
  base = normalizeHblDraftFormat138BrandingSlots(base);
  base = normalizeHblDraftFormat139BrandingSlots(base);
  base = normalizeHblDraftFormat140BrandingSlots(base);
  base = normalizeHblDraftFormat141BrandingSlots(base);
  base = normalizeHblDraftFormat142BrandingSlots(base);
  base = normalizeHblDraftFormat143BrandingSlots(base);
  base = normalizeHblDraftFormat144BrandingSlots(base);
  base = normalizeHblDraftFormat145BrandingSlots(base);
  base = normalizeHblDraftFormat146BrandingSlots(base);
  base = normalizeHblDraftFormat147BrandingSlots(base);
  base = normalizeHblDraftFormat148BrandingSlots(base);
  base = normalizeHblDraftFormat149BrandingSlots(base);
  base = normalizeFgHblFormat1BrandingSlots(base);
  base = normalizeFgHblMagiclogisysBrandingSlots(base);
  base = normalizeFgHblFormat20BrandingSlots(base);
  base = normalizeInvoiceFormat1BrandingSlots(base);
  base = normalizeInvoiceFormat2BrandingSlots(base);
  base = normalizeInvoiceFormat3BrandingSlots(base);
  base = normalizeInvoiceFormat4BrandingSlots(base);
  base = normalizeInvoiceFormat5BrandingSlots(base);
  base = normalizeInvoiceFormat6BrandingSlots(base);
  base = normalizeInvoiceFormat7BrandingSlots(base);
  base = normalizeInvoiceFormat8BrandingSlots(base);
  base = normalizeInvoiceFormat9BrandingSlots(base);
  base = normalizeInvoiceFormat10BrandingSlots(base);
  base = normalizeInvoiceFormat11BrandingSlots(base);
  base = normalizeInvoiceFormat12BrandingSlots(base);
  base = normalizeInvoiceFormat13BrandingSlots(base);
  base = normalizeInvoiceFormat14BrandingSlots(base);
  base = normalizeFgInvoiceFormat6BrandingSlots(base);
  base = normalizeFgRpmInvoiceEmptyLetterheadSlots(base);
  base = normalizeFgRpmInvoiceFormat1StackSlots(base);
  base = normalizeFgTaxInvoiceIndiaFormat5BrandingSlots(base);
  base = normalizeInvoiceFormat16BrandingSlots(base);
  base = normalizeInvoiceFormat18BrandingSlots(base);
  base = normalizePurchaseInvoiceFormat1BrandingSlots(base);
  base = normalizePurchaseInvoiceFormat2BrandingSlots(base);

  if (!base.logo && !isHbl) {
    base = {
      ...base,
      logo: defaultFresaLogoSlot(face.widthPt, face.heightPt, rotateDeg),
    };
  }

  if (!base.company && !isHbl) {
    base = {
      ...base,
      company: defaultFresaCompanySlot(
        face.widthPt,
        face.heightPt,
        rotateDeg,
        base.logo,
      ),
    };
  }

  // FORMAT_25 / 26 / 27 / 36 / 40–56 / 59 / 60 pins have no Printed By / Date / Page — empty footer is intentional.
  if (
    !footerHasChrome(base.footer) &&
    !/^HBL_DRAFT_REPORT_FORMAT_25$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_26$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_27$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_36$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_40$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_41$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_42$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_43$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_44$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_45$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_46$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_47$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_48$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_49$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_50$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_51$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_52$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_53$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_54$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_55$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_56$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_59$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_60$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_61$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_63$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_64$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_65$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_66$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_67$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_69$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_70$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_72$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_75$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_77$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_83$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_84$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_85$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_86$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_87$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_88$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_89$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_90$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_92$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_95$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_96$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_97$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_99$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_100$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_101$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_102$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_107$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_109$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_114$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_116$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_117$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_118$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_120$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_122$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_127$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_128$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_129$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_130$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_132$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_134$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_135$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_136$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_137$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_138$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_139$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_140$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_141$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_142$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_143$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_144$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_145$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_146$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_147$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_148$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_149$/i.test(base.code || '')
  ) {
    base = {
      ...base,
      footer:
        rotateDeg === 90 || rotateDeg === 270
          ? emptyFooter()
          : defaultFresaFooterSlots(face.widthPt),
    };
  }

  return base;
}

/** @deprecated Prefer ensureReportBrandingChrome — kept for call-site compatibility. */
export function ensureBrandingLogoSlot(
  slots: ReportBrandingSlots | undefined,
  face: Pick<OfficialMeasuredFace, 'code' | 'widthPt' | 'heightPt' | 'rotateDeg'>,
): ReportBrandingSlots {
  return ensureReportBrandingChrome(slots, face);
}

const ALIAS_STRIP =
  /(_REF|_BOOKING_CONFIRMATION|_XLSX|_COPY|_V\d+|_(?:RPM_)?REF_\d+)$/i;

function aliasCandidates(code: string): string[] {
  const raw = code.trim().toUpperCase();
  const out = new Set<string>([raw]);
  let cursor = raw;
  for (let i = 0; i < 4; i += 1) {
    const next = cursor.replace(ALIAS_STRIP, '');
    if (next === cursor) break;
    out.add(next);
    cursor = next;
  }
  // BOOKING_CONFIRMATION_REPORT_FORMAT_1_BOOKING_CONFIRMATION → FORMAT_1
  const doubled = raw.match(/^(.*_FORMAT_\d+)_\1$/);
  if (doubled) out.add(doubled[1]);
  const formatDup = raw.match(/^(.*?_FORMAT_\d+)_[A-Z0-9_]+$/);
  if (formatDup) out.add(formatDup[1]);
  // CONTAINER_LOAD_PLAN_REPORT_20FORMAT → CONTAINER_LOAD_PLAN_REPORT_FORMAT
  const twentyFmt = raw.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twentyFmt) out.add(`${twentyFmt[1]}_FORMAT`);
  // DELIVERY_ORDER_FORMAT16_HOUSE_… → DELIVERY_ORDER_REPORT_FORMAT_16
  const doFmt = raw.match(/^DELIVERY_ORDER_FORMAT_?(\d+)/);
  if (doFmt) out.add(`DELIVERY_ORDER_REPORT_FORMAT_${Number(doFmt[1])}`);
  // FG_DELIVERY_ORDER_AIR_FORMAT1_… → FG_DELIVERY_ORDER_AIR_FORMAT_1
  const fgAir = raw.match(/^(FG_DELIVERY_ORDER_AIR_FORMAT)_?(\d+)/);
  if (fgAir) out.add(`${fgAir[1]}_${Number(fgAir[2])}`);
  // ADVANCE_SHIPPING_NOTE_LOCATION_* → ADVANCE_SHIPPING_NOTE
  if (raw.startsWith('ADVANCE_SHIPPING_NOTE')) out.add('ADVANCE_SHIPPING_NOTE');
  return [...out];
}

function longestPrefixMatch(code: string): ReportBrandingSlots | undefined {
  let best: ReportBrandingSlots | undefined;
  let bestLen = 0;
  for (const row of REPORT_BRANDING_SLOTS) {
    const key = row.code.toUpperCase();
    if (code.startsWith(key) || key.startsWith(code)) {
      const len = Math.min(code.length, key.length);
      if (len > bestLen && len >= 16) {
        best = row;
        bestLen = len;
      }
    }
  }
  return best;
}

export function getReportBrandingSlots(code: string): ReportBrandingSlots | undefined {
  let hit: ReportBrandingSlots | undefined;
  for (const candidate of aliasCandidates(code)) {
    hit = BY_CODE.get(candidate);
    if (hit) break;
  }
  if (!hit) hit = longestPrefixMatch(code.trim().toUpperCase());
  // Jasper 10 shares the Magiclogisys measured face — seed Magic slots when FORMAT_10
  // has no generated branding row (otherwise ensureReportBrandingChrome starts empty).
  if (!hit && /^FG_HBL_FORMAT_10$/i.test(code)) {
    const magic = BY_CODE.get('FG_HBL_MAGICLOGISYS');
    if (magic) hit = { ...magic, code: 'FG_HBL_FORMAT_10' };
  }
  if (!hit) return undefined;
  // FORMAT_129 is applied flat (no new nesting) — each normalizer only matches its own code.
  hit = normalizeHblDraftFormat129BrandingSlots(hit);
  // FORMAT_130 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat130BrandingSlots(hit);
  // FORMAT_132 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat132BrandingSlots(hit);
  // FORMAT_134 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat134BrandingSlots(hit);
  // FORMAT_135 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat135BrandingSlots(hit);
  // FORMAT_136 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat136BrandingSlots(hit);
  // FORMAT_137 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat137BrandingSlots(hit);
  // FORMAT_138 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat138BrandingSlots(hit);
  // FORMAT_139 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat139BrandingSlots(hit);
  // FORMAT_140 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat140BrandingSlots(hit);
  // FORMAT_141 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat141BrandingSlots(hit);
  // FORMAT_142 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat142BrandingSlots(hit);
  // FORMAT_143 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat143BrandingSlots(hit);
  // FORMAT_144 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat144BrandingSlots(hit);
  // FORMAT_145 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat145BrandingSlots(hit);
  // FORMAT_146 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat146BrandingSlots(hit);
  // FORMAT_147 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat147BrandingSlots(hit);
  // FORMAT_148 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat148BrandingSlots(hit);
  // FORMAT_149 is applied flat too (own-code match only).
  hit = normalizeHblDraftFormat149BrandingSlots(hit);
  // Magic / Jasper 10: flat (own-code match only) — FORMAT_10 has no generated slots row.
  hit = normalizeFgHblMagiclogisysBrandingSlots(hit);
  // Nested normalizers (outer → inner). Keep paren count exact when adding formats.
  return normalizePurchaseInvoiceFormat2BrandingSlots(
  normalizePurchaseInvoiceFormat1BrandingSlots(
  normalizeInvoiceFormat18BrandingSlots(
  normalizeInvoiceFormat16BrandingSlots(
  normalizeFgTaxInvoiceIndiaFormat5BrandingSlots(
  normalizeFgRpmInvoiceFormat1StackSlots(
  normalizeFgRpmInvoiceEmptyLetterheadSlots(
  normalizeFgInvoiceFormat6BrandingSlots(
  normalizeInvoiceFormat14BrandingSlots(
  normalizeInvoiceFormat13BrandingSlots(
  normalizeInvoiceFormat12BrandingSlots(
  normalizeInvoiceFormat11BrandingSlots(
  normalizeInvoiceFormat10BrandingSlots(
  normalizeInvoiceFormat9BrandingSlots(
  normalizeInvoiceFormat8BrandingSlots(
  normalizeInvoiceFormat6BrandingSlots(
  normalizeInvoiceFormat5BrandingSlots(
  normalizeInvoiceFormat4BrandingSlots(
  normalizeInvoiceFormat3BrandingSlots(
  normalizeInvoiceFormat2BrandingSlots(
    normalizeInvoiceFormat1BrandingSlots(
      normalizeFgHblFormat20BrandingSlots(
        normalizeFgHblFormat1BrandingSlots(
          normalizeHblDraftFormat128BrandingSlots(
          normalizeHblDraftFormat127BrandingSlots(
          normalizeHblDraftFormat122BrandingSlots(
          normalizeHblDraftFormat120BrandingSlots(
          normalizeHblDraftFormat118BrandingSlots(
          normalizeHblDraftFormat117BrandingSlots(
          normalizeHblDraftFormat116BrandingSlots(
          normalizeHblDraftFormat114BrandingSlots(
          normalizeHblDraftFormat109BrandingSlots(
          normalizeHblDraftFormat107BrandingSlots(
          normalizeHblDraftFormat102BrandingSlots(
          normalizeHblDraftFormat101BrandingSlots(
          normalizeHblDraftFormat100BrandingSlots(
          normalizeHblDraftFormat99BrandingSlots(
          normalizeHblDraftFormat97BrandingSlots(
          normalizeHblDraftFormat96BrandingSlots(
          normalizeHblDraftFormat95BrandingSlots(
          normalizeHblDraftFormat92BrandingSlots(
          normalizeHblDraftFormat90BrandingSlots(
          normalizeHblDraftFormat89BrandingSlots(
          normalizeHblDraftFormat88BrandingSlots(
          normalizeHblDraftFormat87BrandingSlots(
          normalizeHblDraftFormat86BrandingSlots(
          normalizeHblDraftFormat85BrandingSlots(
          normalizeHblDraftFormat84BrandingSlots(
          normalizeHblDraftFormat83BrandingSlots(
          normalizeHblDraftFormat77BrandingSlots(
          normalizeHblDraftFormat75BrandingSlots(
          normalizeHblDraftFormat72BrandingSlots(
          normalizeHblDraftFormat70BrandingSlots(
          normalizeHblDraftFormat69BrandingSlots(
          normalizeHblDraftFormat67BrandingSlots(
            normalizeHblDraftFormat66BrandingSlots(
              normalizeHblDraftFormat65BrandingSlots(
                normalizeHblDraftFormat64BrandingSlots(
                  normalizeHblDraftFormat63BrandingSlots(
                    normalizeHblDraftFormat61BrandingSlots(
                      normalizeHblDraftFormat60BrandingSlots(
                        normalizeHblDraftFormat59BrandingSlots(
                          normalizeHblDraftFormat56BrandingSlots(
                            normalizeHblDraftFormat55BrandingSlots(
                              normalizeHblDraftFormat54BrandingSlots(
                                normalizeHblDraftFormat53BrandingSlots(
                                  normalizeHblDraftFormat52BrandingSlots(
                                    normalizeHblDraftFormat51BrandingSlots(
                                      normalizeHblDraftFormat50BrandingSlots(
                                        normalizeHblDraftFormat49BrandingSlots(
                                          normalizeHblDraftFormat48BrandingSlots(
                                            normalizeHblDraftFormat47BrandingSlots(
                                              normalizeHblDraftFormat46BrandingSlots(
                                                normalizeHblDraftFormat45BrandingSlots(
                                                  normalizeHblDraftFormat44BrandingSlots(
                                                    normalizeHblDraftFormat43BrandingSlots(
                                                      normalizeHblDraftFormat42BrandingSlots(
                                                        normalizeHblDraftFormat41BrandingSlots(
                                                          normalizeHblDraftFormat40BrandingSlots(
                                                            normalizeHblDraftFormat36BrandingSlots(
                                                              normalizeHblDraftFormat27BrandingSlots(
                                                                normalizeHblDraftFormat26BrandingSlots(
                                                                  normalizeHblDraftFormat25BrandingSlots(
                                                                    normalizeHblDraftFormat29BrandingSlots(
                                                                      hit,
                                                                    ),
                                                                  ),
                                                                ),
                                                              ),
                                                            ),
                                                          ),
                                                        ),
                                                      ),
                                                    ),
                                                  ),
                                                ),
                                              ),
                                            ),
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
          ),
        ),
        ),
        ),
      ),
    ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  ),
  );
}

export function listReportBrandingSlots(): readonly ReportBrandingSlots[] {
  return REPORT_BRANDING_SLOTS;
}
