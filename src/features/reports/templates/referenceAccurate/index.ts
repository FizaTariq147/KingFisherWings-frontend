import type { InvoiceFormatPreview } from '../../types/invoiceFormatPreview.types';
import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import { getOfficialMeasuredFace } from '../official/officialFaceRegistry';
import { getReportEnrichment } from '../../registry';
import {
  drawReferenceFormPdf,
  stackLines,
  type PlacedText,
  type ReferenceBarcodeBox,
} from './drawReferenceForm';
import { isFresaIdentityText } from '../official/officialBranding';
import {
  ARRIVAL_JASPER_REFERENCE_CODE,
  arrivalHeadingBold,
  arrivalJasperFields,
  arrivalLabelX,
  keepArrivalJasperLabel,
} from './arrivalNoticeJasperReference';
import {
  ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE,
  arrivalFormat2HeadingBold,
  arrivalFormat2LabelX,
  arrivalJasperFormat2Fields,
  keepArrivalJasperFormat2Label,
} from './arrivalNoticeFormat2JasperReference';
import {
  ARRIVAL_NOTICE_USA_REFERENCE_CODE,
  arrivalNoticeUsaFields,
  arrivalNoticeUsaHeadingBold,
  arrivalNoticeUsaLabelX,
  keepArrivalNoticeUsaLabel,
} from './arrivalNoticeFormat3UsaReference';
import {
  ARRIVAL_NOTICE_USA_FORMAT4_REFERENCE_CODE,
  arrivalNoticeUsaFormat4Fields,
  arrivalNoticeUsaFormat4HeadingBold,
  keepArrivalNoticeUsaFormat4Label,
} from './arrivalNoticeFormat4UsaReference';
import {
  ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_CODE,
  arrivalNoticeSeaFormat5Fields,
  arrivalNoticeSeaFormat5HeadingBold,
  keepArrivalNoticeSeaFormat5Label,
} from './arrivalNoticeFormat5SeaReference';
import {
  AIR_QUOTATION_REFERENCE_CODE,
  AIR_QUOTATION_WITH_AIRLINE_REFERENCE_CODE,
  airQuotationChrome,
  airQuotationFields,
  airQuotationWithAirlineFields,
  isAirQuotationReferenceCode,
  keepAirQuotationLabel,
  skipAirQuotationFaceFill,
  skipAirQuotationFaceLine,
} from './airQuotationReference';
import { resolveCommercialPdfLogoUrl } from '../../constants/reportBranding.constants';
import {
  FCL_QUOTATION_REFERENCE_CODE,
  fclQuotationFields,
  fclQuotationHeadingBold,
  keepFclQuotationLabel,
} from './fclQuotationReference';
import {
  HBL_JASPER_REFERENCE_CODE,
  hblHeadingBold,
  hblJasperFields,
  keepHblJasperLabel,
} from './hblJasperReference';
import {
  INVOICE_INDIA_REFERENCE_CODE,
  invoiceHeadingBold,
  invoiceIndiaChargeGridLines,
  invoiceIndiaFields,
  invoiceIndiaLetterhead,
  keepInvoiceIndiaLabel,
  skipInvoiceIndiaChargeRowLine,
} from './invoiceIndiaReference';
import { ACTIVITY_COMPLETED_JOBS_CODE } from './activityCompletedJobsWorkbook';
import { HAWB_DRAFT2_LAYOUT } from '../hawb/official/layouts/hawbDraft2.layout';
import { getReportBrandingSlots } from '../official/brandingSlots';
import { officialCompanyName } from '../official/officialBranding';

export const REFERENCE_ACCURATE_PDF_CODES = [
  HBL_JASPER_REFERENCE_CODE,
  INVOICE_INDIA_REFERENCE_CODE,
  FCL_QUOTATION_REFERENCE_CODE,
  AIR_QUOTATION_REFERENCE_CODE,
  AIR_QUOTATION_WITH_AIRLINE_REFERENCE_CODE,
  ARRIVAL_JASPER_REFERENCE_CODE,
  ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE,
  ARRIVAL_NOTICE_USA_REFERENCE_CODE,
  ARRIVAL_NOTICE_USA_FORMAT4_REFERENCE_CODE,
  ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_CODE,
] as const;

const BUILDERS = {
  [HBL_JASPER_REFERENCE_CODE]: { keepLabel: keepHblJasperLabel, fields: hblJasperFields },
  [INVOICE_INDIA_REFERENCE_CODE]: { keepLabel: keepInvoiceIndiaLabel, fields: invoiceIndiaFields },
  [FCL_QUOTATION_REFERENCE_CODE]: { keepLabel: keepFclQuotationLabel, fields: fclQuotationFields },
  [AIR_QUOTATION_REFERENCE_CODE]: { keepLabel: keepAirQuotationLabel, fields: airQuotationFields },
  [AIR_QUOTATION_WITH_AIRLINE_REFERENCE_CODE]: {
    keepLabel: keepAirQuotationLabel,
    fields: airQuotationWithAirlineFields,
  },
  [ARRIVAL_JASPER_REFERENCE_CODE]: { keepLabel: keepArrivalJasperLabel, fields: arrivalJasperFields },
  [ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE]: {
    keepLabel: keepArrivalJasperFormat2Label,
    fields: arrivalJasperFormat2Fields,
  },
  [ARRIVAL_NOTICE_USA_REFERENCE_CODE]: {
    keepLabel: keepArrivalNoticeUsaLabel,
    fields: arrivalNoticeUsaFields,
  },
  [ARRIVAL_NOTICE_USA_FORMAT4_REFERENCE_CODE]: {
    keepLabel: keepArrivalNoticeUsaFormat4Label,
    fields: arrivalNoticeUsaFormat4Fields,
  },
  [ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_CODE]: {
    keepLabel: keepArrivalNoticeSeaFormat5Label,
    fields: arrivalNoticeSeaFormat5Fields,
  },
} as const;

export function isReferenceAccuratePdfCode(code: string): boolean {
  return Object.prototype.hasOwnProperty.call(BUILDERS, code.trim().toUpperCase());
}

/**
 * Six-template status. Visual acceptance stays open until a raster compare
 * matches the reference. Generating a PDF does not flip that flag.
 */
export const REFERENCE_ACCURATE_STATUS = [
  {
    code: HAWB_DRAFT2_LAYOUT.code,
    referenceFile: HAWB_DRAFT2_LAYOUT.referenceFile,
    page: '595×845 pt portrait',
    implementation: 'independent_hawb_face',
    visualValidation: 'compared_not_accepted',
    note: 'Existing Draft 2 face, printed by the local Playwright route when the dev server is running. The html2canvas capture remains for the other four HAWB codes and when that route is absent.',
  },
  {
    code: HBL_JASPER_REFERENCE_CODE,
    referenceFile: 'hbl-draft-report-fomat-jasper.pdf',
    page: '595×842 pt portrait',
    implementation: 'independent_reference_form',
    visualValidation: 'not_accepted',
    note: 'Boxes and labels from the reference. Sample parties and cargo are not copied. Legal lines are still clipped by the measured text cap.',
  },
  {
    code: INVOICE_INDIA_REFERENCE_CODE,
    referenceFile: 'invoice-report-format-1-tax-invoice-india.pdf',
    page: '594×841.9 pt portrait',
    implementation: 'independent_reference_form',
    visualValidation: 'not_accepted',
    note: 'GST grid and terms kept. Sample invoice amounts and bank account numbers are omitted.',
  },
  {
    code: FCL_QUOTATION_REFERENCE_CODE,
    referenceFile: 'fcl-quotation-report-format.pdf',
    page: '594×841.9 pt portrait',
    implementation: 'independent_reference_form',
    visualValidation: 'not_accepted',
    note: 'Quotation sections kept. Sample quote number, rates and the Fresa footer are omitted.',
  },
  {
    code: AIR_QUOTATION_REFERENCE_CODE,
    referenceFile: 'air-quotation-report-format.pdf',
    page: '594×842 pt portrait',
    implementation: 'independent_reference_form',
    visualValidation: 'not_accepted',
    note: 'Inset padding, left logo, dynamic charges; catalogue browse seeds demo charge rows.',
  },
  {
    code: AIR_QUOTATION_WITH_AIRLINE_REFERENCE_CODE,
    referenceFile: 'air-quotation-with-airline-report-format.pdf',
    page: '594×842 pt portrait',
    implementation: 'independent_reference_form',
    visualValidation: 'not_accepted',
    note: 'Same Air Quotation chrome with AIRLINE title variant.',
  },
  {
    code: ARRIVAL_JASPER_REFERENCE_CODE,
    referenceFile: 'arrival-notice-report-format-1-cargo-arrival-notice-jasper.pdf',
    page: '595×842 pt portrait',
    implementation: 'independent_reference_form',
    visualValidation: 'not_accepted',
    note: 'Notice sections kept. The cheque line uses the organization name only when that name is present.',
  },
  {
    code: ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE,
    referenceFile: 'arrival-notice-report-format-2-cargo-arrival-notice-jasper.pdf',
    page: '595×842 pt portrait',
    implementation: 'independent_reference_form',
    visualValidation: 'not_accepted',
    note: 'CARGO ARRIVAL NOTICE; ETD/ETA split; Service Type / Item / CFS; Seal (no Pallets).',
  },
  {
    code: ARRIVAL_NOTICE_USA_REFERENCE_CODE,
    referenceFile: 'arrival-notice-report-format-3-arrival-notice-usa.pdf',
    page: '595×842 pt portrait',
    implementation: 'independent_reference_form',
    visualValidation: 'not_accepted',
    note: 'USA arrival notice grid with broker/to blocks, preserved box geometry, and amount-only charges column.',
  },
  {
    code: ARRIVAL_NOTICE_USA_FORMAT4_REFERENCE_CODE,
    referenceFile: 'arrival-notice-report-format-4-arrival-notice-usa.pdf',
    page: '595×842 pt portrait',
    implementation: 'independent_reference_form',
    visualValidation: 'not_accepted',
    note: 'ARRIVAL NOTICE & INVOICE USA grid; goods/packages table; Particulars/Charges; terms + Powered By.',
  },
  {
    code: ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_CODE,
    referenceFile: 'arrival-notice-report-format-5-cargo-arrival-notice-sea.pdf',
    page: '594×841.9 pt portrait',
    implementation: 'independent_reference_form',
    visualValidation: 'not_accepted',
    note: 'SEA cargo arrival; Client/Shipper/Consignee/Notify/Forwarder; cargo+charges grids; 6 terms; colorful User/Powered footer.',
  },
  {
    code: ACTIVITY_COMPLETED_JOBS_CODE,
    referenceFile: 'activity-completed-jobs-list-report-format.xlsx',
    page: 'sheet Activity Completed Jobs List_LI',
    implementation: 'independent_workbook',
    visualValidation: 'headers_matched_rows_not_sample',
    note: 'Header order matches the reference. Cell values come only from the caller. Sample job numbers are not copied.',
  },
] as const;

function letterheadFor(code: string, data: InvoiceFormatPdfData): PlacedText[] {
  const name = officialCompanyName(data.companyName);
  if (!name || isFresaIdentityText(name)) return [];
  const slots = getReportBrandingSlots(code);
  // FCL Quotation: pin letterhead is top-right (company @352.9,811.7 + city/WEB under).
  // brandingSlots.addressLines also mis-captures the title band — do not use them.
  // Right-align to the pin margin so long org names/addresses are not clipped.
  if (
    code === FCL_QUOTATION_REFERENCE_CODE ||
    isAirQuotationReferenceCode(code) ||
    code === ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_CODE
  ) {
    const size =
      slots?.company?.size ||
      (isAirQuotationReferenceCode(code)
        ? 15.5
        : code === ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_CODE
          ? 15.8
          : 15.8);
    const right = 568;
    const companyY =
      code === ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_CODE
        ? 811.7
        : isAirQuotationReferenceCode(code)
          ? slots?.company?.y ?? 814.1
          : slots?.company?.y ?? 811.7;
    const web = String(data.companyWeb || '').trim();
    const phone = String(data.companyPhone || '').trim();
    const contact = [
      data.companyAddress,
      web ? (web.startsWith('WEB') ? web : `WEB : ${web}`) : phone || undefined,
    ].filter(Boolean) as string[];
    const contactY =
      code === ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_CODE
        ? 800.4
        : isAirQuotationReferenceCode(code)
          ? 802.8
          : 800.4;
    return [
      {
        text: name,
        x: right,
        y: companyY,
        size,
        bold: true,
        align: 'right',
      },
      ...stackLines(contact, right, contactY, 7.9, 9, 3, 'right'),
    ];
  }
  // Arrival Jasper Format-1 / Format-2: small left logo + right-aligned company / address / WEB.
  if (
    code === ARRIVAL_JASPER_REFERENCE_CODE ||
    code === ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE ||
    code === ARRIVAL_NOTICE_USA_REFERENCE_CODE ||
    code === ARRIVAL_NOTICE_USA_FORMAT4_REFERENCE_CODE
  ) {
    const right = 568;
    const web = String(data.companyWeb || '').trim();
    const contact = [
      data.companyAddress,
      web ? (web.startsWith('WEB') ? web : `WEB : ${web}`) : data.companyPhone || undefined,
      !web ? data.companyEmail || undefined : undefined,
    ].filter(Boolean) as string[];
    return [
      {
        text: name,
        x: right,
        y: 804,
        size: 12,
        bold: true,
        align: 'right',
      },
      ...stackLines(contact, right, 790, 7.5, 9, 4, 'right'),
    ];
  }
  if (code === INVOICE_INDIA_REFERENCE_CODE) {
    // Pin packing: company @811.7 + hub/phone/email @800.4→782.3 (not one long address @798).
    // Must run before slots.company — Format-1 branding slots exist but dump the full address.
    return invoiceIndiaLetterhead(data);
  }
  if (slots?.company) {
    const size = slots.company.size || 12;
    const alignRight = slots.company.align === 'right';
    // Right-aligned Fresa header: place text so its right edge matches the slot.
    const x = alignRight
      ? Math.max(8, slots.company.x + (slots.company.width || 200) - name.length * size * 0.5)
      : slots.company.x;
    const contact = [data.companyAddress, data.companyPhone, data.companyEmail, data.companyWeb]
      .map((part) => (part || '').trim())
      .filter((part) => part && !isFresaIdentityText(part));
    const addressX = alignRight ? slots.company.x : slots.company.x;
    return [
      { text: name, x, y: slots.company.y, size, bold: true },
      ...stackLines(contact, addressX, slots.company.y - 12, 7.5, 9, 4),
    ];
  }
  if (code === HBL_JASPER_REFERENCE_CODE) {
    return [{ text: name, x: 330, y: 77.7, size: 8, bold: true }];
  }
  return [{ text: name, x: 360, y: 760, size: 9, bold: true }];
}

/** Bottom-left origin, same convention as pdf-lib and the pinned sample images. */
export const REFERENCE_LOGO_BOX = {
  [INVOICE_INDIA_REFERENCE_CODE]: { x: 27.4, y: 784.6, maxWidth: 82, maxHeight: 40 },
  [FCL_QUOTATION_REFERENCE_CODE]: { x: 28, y: 784.6, maxWidth: 82, maxHeight: 40 },
  // Left header corner, inset from outer border.
  [AIR_QUOTATION_REFERENCE_CODE]: { x: 28, y: 784.7, maxWidth: 82, maxHeight: 39.5 },
  [AIR_QUOTATION_WITH_AIRLINE_REFERENCE_CODE]: { x: 28, y: 784.6, maxWidth: 82, maxHeight: 39.5 },
  [HBL_JASPER_REFERENCE_CODE]: { x: 360, y: 627, maxWidth: 155, maxHeight: 75 },
  // Pin logo slot top-left (not the full letterhead band).
  [ARRIVAL_JASPER_REFERENCE_CODE]: { x: 27, y: 770, maxWidth: 78, maxHeight: 40 },
  [ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE]: { x: 27, y: 770, maxWidth: 78, maxHeight: 40 },
  [ARRIVAL_NOTICE_USA_REFERENCE_CODE]: { x: 28, y: 776, maxWidth: 92, maxHeight: 42 },
  [ARRIVAL_NOTICE_USA_FORMAT4_REFERENCE_CODE]: { x: 28, y: 776, maxWidth: 92, maxHeight: 42 },
  [ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_CODE]: { x: 28, y: 784.6, maxWidth: 82, maxHeight: 40 },
} as const;

export const REFERENCE_BARCODE_BOX = {
  [HBL_JASPER_REFERENCE_CODE]: { x: 380, y: 795, width: 194, height: 17 },
  [ARRIVAL_JASPER_REFERENCE_CODE]: { x: 350, y: 211, width: 220, height: 35 },
  [ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE]: { x: 354, y: 167, width: 220, height: 35 },
} as const;

function barcodeFor(
  code: keyof typeof BUILDERS,
  data: InvoiceFormatPdfData,
): ReferenceBarcodeBox | undefined {
  if (code === HBL_JASPER_REFERENCE_CODE) {
    const value = (data.hblNo || data.referenceNo || '').trim();
    if (!value) return undefined;
    return { value, ...REFERENCE_BARCODE_BOX[code] };
  }
  if (code === ARRIVAL_JASPER_REFERENCE_CODE || code === ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE) {
    const value = (
      code === ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE
        ? data.hblNo || data.shipmentNumber || data.referenceNo
        : data.shipmentNumber || data.referenceNo
    )?.trim();
    if (!value) return undefined;
    return { value, ...REFERENCE_BARCODE_BOX[code] };
  }
  return undefined;
}

function previewFor(code: string): InvoiceFormatPreview {
  const enrichment = getReportEnrichment(code);
  return {
    code,
    formatNumber: 0,
    name: enrichment?.templateType || code,
    samplePdfUrl: enrichment?.reference?.samplePdfUrl || null,
    layoutKind: 'generic',
    paper: enrichment?.page.size || 'A4',
    orientation: enrichment?.page.orientation,
    appendCustomerTerms: false,
    rtl: false,
    sections: [],
  };
}

export async function generateReferenceAccuratePdf(
  code: string,
  data: InvoiceFormatPdfData = {},
): Promise<{ blob: Blob; preview: InvoiceFormatPreview }> {
  const key = code.trim().toUpperCase() as keyof typeof BUILDERS;
  const builder = BUILDERS[key];
  if (!builder) throw new Error(`${code} is not one of the reference-accurate PDF templates`);
  const face = getOfficialMeasuredFace(key);
  if (!face) throw new Error(`${code} has no measured reference geometry`);
  const airFace = isAirQuotationReferenceCode(key);
  const airChrome = airFace ? airQuotationChrome(data) : undefined;
  const arrivalBarcodeKey =
    key === ARRIVAL_JASPER_REFERENCE_CODE || key === ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE
      ? (key as keyof typeof REFERENCE_BARCODE_BOX)
      : null;
  const arrivalBarcodeWipe = arrivalBarcodeKey
    ? [
        {
          x: REFERENCE_BARCODE_BOX[arrivalBarcodeKey].x,
          y: REFERENCE_BARCODE_BOX[arrivalBarcodeKey].y,
          width: REFERENCE_BARCODE_BOX[arrivalBarcodeKey].width,
          height: REFERENCE_BARCODE_BOX[arrivalBarcodeKey].height,
          r: 255,
          g: 255,
          b: 255,
        },
      ]
    : [];
  const bytes = await drawReferenceFormPdf({
    face,
    data,
    keepLabel: builder.keepLabel,
    labelText:
      key === INVOICE_INDIA_REFERENCE_CODE
        ? (text) => {
            const live = String(data.currencyCode || '').trim().toUpperCase();
            if (!/^[A-Z]{3}$/.test(live) || live === 'INR') return text;
            return text.replace(/\(INR\)/g, `(${live})`).replace(/\bINR\b/g, live);
          }
        : undefined,
    fields: builder.fields(data),
    letterhead: letterheadFor(key, data),
    logoUrl: data.logoUrl || resolveCommercialPdfLogoUrl() || undefined,
    logoBox: REFERENCE_LOGO_BOX[key as keyof typeof REFERENCE_LOGO_BOX],
    headingBold:
      key === INVOICE_INDIA_REFERENCE_CODE
        ? invoiceHeadingBold
        : key === HBL_JASPER_REFERENCE_CODE
          ? hblHeadingBold
          : key === FCL_QUOTATION_REFERENCE_CODE
            ? fclQuotationHeadingBold
            : key === ARRIVAL_JASPER_REFERENCE_CODE
              ? arrivalHeadingBold
              : key === ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE
                ? arrivalFormat2HeadingBold
                : key === ARRIVAL_NOTICE_USA_REFERENCE_CODE
                  ? arrivalNoticeUsaHeadingBold
                  : key === ARRIVAL_NOTICE_USA_FORMAT4_REFERENCE_CODE
                    ? arrivalNoticeUsaFormat4HeadingBold
                    : key === ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_CODE
                      ? arrivalNoticeSeaFormat5HeadingBold
                      : undefined,
    labelX:
      key === ARRIVAL_JASPER_REFERENCE_CODE
        ? arrivalLabelX
        : key === ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE
          ? arrivalFormat2LabelX
          : key === ARRIVAL_NOTICE_USA_REFERENCE_CODE
            ? arrivalNoticeUsaLabelX
            : undefined,
    barcode: barcodeFor(key, data),
    chromeRects: [...(airChrome?.rects || []), ...arrivalBarcodeWipe],
    chromeLines: [
      ...(airChrome?.lines || []),
      ...(key === INVOICE_INDIA_REFERENCE_CODE ? invoiceIndiaChargeGridLines(data) : []),
    ],
    skipFaceFill: airFace ? skipAirQuotationFaceFill : undefined,
    skipFaceLine: airFace
      ? skipAirQuotationFaceLine
      : key === INVOICE_INDIA_REFERENCE_CODE && (data.lines || []).length
        ? skipInvoiceIndiaChargeRowLine
        : undefined,
  });
  const blob = new Blob([bytes], { type: 'application/pdf' });
  return { blob, preview: previewFor(key) };
}
