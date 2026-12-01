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
  if (!/^INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA$/i.test(slots.code || '')) {
    return slots;
  }
  const band = slots.headerBand;
  if (!band) return slots;
  // Pin outer left ≈20; band.x≈22. Leave room for rotate-90 footprint toward -X.
  const frameLeft = 20;
  const logoHeight = 26;
  const logoWidth = 46;
  const logoX = Math.max(frameLeft + logoHeight + 3, (band.x || 22) + logoHeight + 2);
  const logoY = Math.max((band.y || 28) + 8, 36);
  const logo: ReportBrandingBox = {
    x: round(logoX),
    y: round(logoY),
    width: logoWidth,
    height: logoHeight,
  };
  const companyX = Math.max(slots.company?.x ?? 36, logo.x + 2);
  const company: ReportBrandingBox | null = slots.company
    ? {
        ...slots.company,
        x: round(companyX),
        width: Math.min(slots.company.width || 716, Math.max(120, 820 - logoY)),
      }
    : null;
  const addressLines: ReportBrandingBox[] = (slots.addressLines || []).map((line, i) => ({
    ...line,
    x: round(Math.max(line.x, companyX + 10 + i * 9)),
  }));
  return {
    ...slots,
    logo,
    company,
    addressLines,
    companyWipes: company ? [company, ...addressLines] : [],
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
  if (!/^INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA$/i.test(slots.code || '')) {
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
  return {
    ...slots,
    company,
    addressLines,
    companyWipes: [company, ...addressLines],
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
export function normalizeFgHblFormat20BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^FG_HBL_FORMAT_20$/i.test(slots.code || '')) return slots;

  const company: ReportBrandingBox = {
    x: 302,
    y: 599.5,
    width: 160,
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
      width: 160,
      height: 8,
      size: 8,
      color: '#000000',
      align: 'left',
    },
    {
      x: 302,
      y: 578,
      width: 217.4,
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
  base = normalizeFgHblFormat1BrandingSlots(base);
  base = normalizeFgHblFormat20BrandingSlots(base);
  base = normalizeInvoiceFormat1BrandingSlots(base);
  base = normalizeInvoiceFormat2BrandingSlots(base);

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

  // FORMAT_25 / 26 / 27 / 36 / 40 / 41 / 42 pins have no Printed By / Date / Page — empty footer is intentional.
  if (
    !footerHasChrome(base.footer) &&
    !/^HBL_DRAFT_REPORT_FORMAT_25$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_26$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_27$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_36$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_40$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_41$/i.test(base.code || '') &&
    !/^HBL_DRAFT_REPORT_FORMAT_42$/i.test(base.code || '')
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
  if (!hit) return undefined;
  return normalizeInvoiceFormat2BrandingSlots(
    normalizeInvoiceFormat1BrandingSlots(
      normalizeFgHblFormat20BrandingSlots(
        normalizeFgHblFormat1BrandingSlots(
          normalizeHblDraftFormat42BrandingSlots(
            normalizeHblDraftFormat41BrandingSlots(
              normalizeHblDraftFormat40BrandingSlots(
                normalizeHblDraftFormat36BrandingSlots(
                  normalizeHblDraftFormat27BrandingSlots(
                    normalizeHblDraftFormat26BrandingSlots(
                      normalizeHblDraftFormat25BrandingSlots(
                        normalizeHblDraftFormat29BrandingSlots(hit),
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
