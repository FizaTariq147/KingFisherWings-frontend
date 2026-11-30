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
 * HBL Draft Format-29 pin title glyphs were mis-extracted as addressLines
 * (many ~7pt boxes on y≈810.5). Stamping org address there overlaps the
 * MULTIMODAL title. Replace with a right-column stack under the company slot
 * (matches Grace issuer band on draft_hbl_html_format29_rpm_ref_660).
 */
export function normalizeHblDraftFormat29BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^HBL_DRAFT_REPORT_FORMAT_29$/i.test(slots.code || '')) return slots;

  const company = slots.company
    ? { ...slots.company, x: Math.max(slots.company.x, 320), align: 'right' as const }
    : {
        x: 352,
        y: 811.9,
        width: 220,
        height: 12,
        size: 11,
        color: '#000000',
        align: 'right' as const,
      };

  // Distinct baselines under company — never the title row (~810.5).
  const addressLines: ReportBrandingBox[] = [0, 1, 2, 3].map((i) => ({
    x: 330,
    y: round(798 - i * 11),
    width: 220,
    height: 9,
    size: 7.5,
    color: '#000000',
    align: 'right' as const,
  }));

  // Pin Grace block (right of Consignee) — issuer name + contact.
  const issuerCompany: ReportBrandingBox = {
    x: 330,
    y: 730,
    width: 220,
    height: 9,
    size: 8,
    color: '#000000',
    align: 'left',
  };
  const issuerAddressLines: ReportBrandingBox[] = [
    { x: 330, y: 718, width: 220, height: 8, size: 7, color: '#000000' },
    { x: 330, y: 707, width: 220, height: 8, size: 7, color: '#000000' },
  ];

  return {
    ...slots,
    company,
    addressLines,
    companyWipes: addressLines,
    issuerCompany,
    issuerAddressLines,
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
 * FG_HBL_FORMAT_1: keep org chrome in Issuing Carrier Agent but above the
 * Agent's IATA Code / Account No. row (~y 581) so those labels stay visible.
 */
export function normalizeFgHblFormat1BrandingSlots(
  slots: ReportBrandingSlots,
): ReportBrandingSlots {
  if (!/^FG_HBL_FORMAT_1$/i.test(slots.code || '')) return slots;

  // Pin: "Agent's IATA Code" @ y≈581.5 — chrome must sit entirely above this.
  const iataFloor = 588;
  const logoHeight = 26;
  const logoX = 17;
  const logoY = Math.max(iataFloor, slots.logo?.y ?? iataFloor);
  const logo: ReportBrandingBox = {
    x: logoX,
    y: logoY,
    width: 60,
    height: logoHeight,
  };
  const company: ReportBrandingBox = {
    x: round(logoX + logo.width + 6),
    y: round(logoY + logoHeight - 8),
    width: 190,
    height: 9,
    size: 9,
    color: '#0F4D96',
    align: 'left',
  };
  // One short line under company, still above the IATA floor.
  const addressY = Math.max(iataFloor, round(company.y - 10));
  const addressLines: ReportBrandingBox[] =
    addressY >= iataFloor
      ? [
          {
            x: company.x,
            y: addressY,
            width: 190,
            height: 7,
            size: 7,
            color: '#000000',
            align: 'left',
          },
        ]
      : [];

  return {
    ...slots,
    logo,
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
  base = normalizeFgHblFormat1BrandingSlots(base);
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

  if (!footerHasChrome(base.footer)) {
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
      normalizeFgHblFormat1BrandingSlots(
        normalizeHblDraftFormat29BrandingSlots(hit),
      ),
    ),
  );
}

export function listReportBrandingSlots(): readonly ReportBrandingSlots[] {
  return REPORT_BRANDING_SLOTS;
}
