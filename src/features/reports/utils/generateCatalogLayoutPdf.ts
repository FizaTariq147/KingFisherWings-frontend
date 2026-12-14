import type { InvoiceFormatPreview } from '../types/invoiceFormatPreview.types';
import { isHblFormatCode, getHblFormatSpec } from '../constants/hblFormatCatalog';
import { isHawbFormatCode, getHawbFormatSpec } from '../constants/hawbFormatCatalog';
import { resolveAnyFormatUiLayout } from '../data/resolveAnyFormatUiLayout';
import { generateHblFamilyClassicPdf } from '@/features/shared/bl-draft/generateHblFamilyClassicPdf';
import {
  generateHblJasperPilotPdf,
  isHblJasperPilotCode,
} from '../templates/hbl/jasperPilot';
import { isOfficialHawbFormatCode } from './officialFormatGovernance';
import { generateHblSamplePdf, hasHblSamplePdf } from './generateHblSamplePdf';
import { generateHawbSamplePdf, hasHawbSamplePdf } from './generateHawbSamplePdf';
import {
  generateHawbOfficialPdf,
  isHawbOfficialNativeCode,
} from '../templates/hawb/official';
import {
  generateCatalogOfficialSamplePdf,
  hasDoOrWmsOfficialSamplePdf,
} from './generateCatalogOfficialSamplePdf';
import { isDeliveryOrderFormatCode } from '../constants/deliveryOrderFormatCatalog';
import { isWmsFormatCode } from '../constants/wmsFormatCatalog';
import {
  generateInvoiceFormatLayoutPdf,
  type InvoiceFormatPdfData,
} from './generateInvoiceFormatLayoutPdf';
import {
  renderTemplateV2Pdf,
  supportsTemplateV2,
} from '../engines/preview/renderTemplateV2Pdf';
import { getReportEnrichment } from '../registry';
import {
  allowsFresaSamplePdf,
  resolveReportPdfWorkflow,
  type ReportPdfWorkflow,
  REPORT_PDF_WORKFLOW,
} from './reportPdfWorkflow';
import {
  generateOfficialMeasuredPdf,
  isOfficialMeasuredNativeCode,
} from '../templates/official';
import { coalesceCompanyName } from '../templates/official/officialBranding';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { isMawbDraftMeasuredCode } from '../templates/official/mawb/mawbDraftStamp';
import { mapMawbToOfficialFaceData } from '../templates/official/mawb/mapMawbToOfficialFaceData';
import { isHblDraftFormat6Code } from '../templates/official/hblDraftFormat6/hblDraftFormat6.types';
import { mapHblDraftFormat6FaceData } from '../templates/official/hblDraftFormat6/mapHblDraftFormat6FaceData';
import { isFgHblHkgCode } from '../templates/official/fgHblHkg/fgHblHkg.types';
import { mapFgHblHkgFaceData } from '../templates/official/fgHblHkg/mapFgHblHkgFaceData';
import { isFgHblFormat1Code } from '../templates/official/fgHblFormat1/fgHblFormat1.types';
import { mapFgHblFormat1FaceData } from '../templates/official/fgHblFormat1/mapFgHblFormat1FaceData';
import { isFgHblMagiclogisysCode } from '../templates/official/fgHblMagiclogisys/fgHblMagiclogisys.types';
import { mapFgHblMagiclogisysFaceData } from '../templates/official/fgHblMagiclogisys/mapFgHblMagiclogisysFaceData';
import { isFgHblFormat14Code } from '../templates/official/fgHblFormat14/fgHblFormat14.types';
import { mapFgHblFormat14FaceData } from '../templates/official/fgHblFormat14/mapFgHblFormat14FaceData';
import { appendHblDraftFormat6ReversePdf } from '../templates/official/hblDraftFormat6/appendHblDraftFormat6ReversePdf';
import { shouldAppendCustomerTermsPage } from './shouldAppendCustomerTermsPage';
import {
  generateReferenceAccuratePdf,
  isReferenceAccuratePdfCode,
} from '../templates/referenceAccurate';
import { fetchHawbDraft2PlaywrightPdf } from '../engines/pdf/playwrightHtml/hawbDraft2PrintClient';
import { tryHtmlCssPilotPdf } from '../engines/pdf/reportRendererAdapter';
import { renderInvoiceV2InBrowser } from '../engine/invoiceV2Gate';
import {
  generateDebitNoteReportFormatPdf,
  isDebitNoteReportFormatCode,
} from './generateDebitNoteReportFormatPdf';
import {
  generateFreightManifestLclExportsPdf,
  isFreightManifestLclExportsCode,
} from './generateFreightManifestLclExportsPdf';
import {
  generateFreightManifestGroupageImportsPdf,
  isFreightManifestGroupageImportsCode,
} from './generateFreightManifestGroupageImportsPdf';
import {
  generateShipmentFreightManifestPdf,
  isShipmentFreightManifestCode,
} from './generateShipmentFreightManifestPdf';
import {
  generateAirFreightAtdConfirmationPdf,
  isAirFreightAtdConfirmationCode,
} from './generateAirFreightAtdConfirmationPdf';
import {
  generateImportCargoManifestPdf,
  isImportCargoManifestCode,
} from './generateImportCargoManifestPdf';
import {
  generateRiderSheetExportManifestPdf,
  isRiderSheetExportManifestCode,
} from './generateRiderSheetExportManifestPdf';
import {
  generateCargoManifestAirHousePdf,
  isCargoManifestAirHouseCode,
} from './generateCargoManifestAirHousePdf';
import {
  generateCargoManifestAirJasperPdf,
  isCargoManifestAirJasperCode,
} from './generateCargoManifestAirJasperPdf';
import {
  generateCargoManifestAirLcJasperPdf,
  isCargoManifestAirLcJasperCode,
} from './generateCargoManifestAirLcJasperPdf';
import {
  generateBookingConfirmationAirPdf,
  isBookingConfirmationAirCode,
} from './generateBookingConfirmationAirPdf';
import {
  generateBarcodeAwbPdf,
  isBarcodeAwbCode,
} from './generateBarcodeAwbPdf';
import {
  generateAirShipmentProfitAndLossPdf,
  isAirShipmentProfitAndLossCode,
} from './generateAirShipmentProfitAndLossPdf';
import {
  generateCargoArrivalNoticeAirPdf,
  isCargoArrivalNoticeAirCode,
} from './generateCargoArrivalNoticeAirPdf';
import {
  generateCargoArrivalNoticeAirWithoutChargesPdf,
  isCargoArrivalNoticeAirWithoutChargesCode,
} from './generateCargoArrivalNoticeAirWithoutChargesPdf';
import {
  generateDeliveryOrderAirJasperPdf,
  isDeliveryOrderAirJasperCode,
} from './generateDeliveryOrderAirJasperPdf';
import {
  generateDeliveryOrderFormat15Pdf,
  isDeliveryOrderFormat15Code,
} from './generateDeliveryOrderFormat15Pdf';
import {
  generateCargoArrivalNoticeSeaFormat6Pdf,
  isCargoArrivalNoticeSeaFormat6Code,
} from './generateCargoArrivalNoticeSeaFormat6Pdf';
import {
  generateCargoArrivalNoticeSeaFormat7Pdf,
  isCargoArrivalNoticeSeaFormat7Code,
} from './generateCargoArrivalNoticeSeaFormat7Pdf';
import {
  generateCargoArrivalNoticeSeaFormat8Pdf,
  isCargoArrivalNoticeSeaFormat8Code,
} from './generateCargoArrivalNoticeSeaFormat8Pdf';
import {
  generateCargoArrivalNoticeSeaFormat9Pdf,
  isCargoArrivalNoticeSeaFormat9Code,
} from './generateCargoArrivalNoticeSeaFormat9Pdf';
import {
  generateCargoArrivalNoticeSeaFormat10Pdf,
  isCargoArrivalNoticeSeaFormat10Code,
} from './generateCargoArrivalNoticeSeaFormat10Pdf';
import {
  generateSeaArrivalNoticeLclVietnamPdf,
  isSeaArrivalNoticeLclVietnamCode,
} from './generateSeaArrivalNoticeLclVietnamPdf';
import {
  generateCargoArrivalNoticeSeaFormat3Pdf,
  isCargoArrivalNoticeSeaFormat3Code,
} from './generateCargoArrivalNoticeSeaFormat3Pdf';
import {
  generateCargoArrivalNoticeSeaFormat1Pdf,
  isCargoArrivalNoticeSeaFormat1Code,
} from './generateCargoArrivalNoticeSeaFormat1Pdf';
import {
  generateCargoArrivalNoticeSeaFormat2Pdf,
  isCargoArrivalNoticeSeaFormat2Code,
} from './generateCargoArrivalNoticeSeaFormat2Pdf';
import {
  generateCargoArrivalNoticeSeaWithoutChargesFormat1Pdf,
  isCargoArrivalNoticeSeaWithoutChargesFormat1Code,
} from './generateCargoArrivalNoticeSeaWithoutChargesFormat1Pdf';
import {
  generateCargoArrivalNoticeSeaWithoutChargesPdf,
  isCargoArrivalNoticeSeaWithoutChargesCode,
} from './generateCargoArrivalNoticeSeaWithoutChargesPdf';
import {
  generateCargoArrivalNoticeReportFormat1Pdf,
  isCargoArrivalNoticeReportFormat1Code,
} from './generateCargoArrivalNoticeReportFormat1Pdf';

/**
 * Arrival Confirmation / Information measured faces shred title + meta.
 * Prefer html2canvas JSON shells (pins 152 / 732 / 839).
 */
function prefersArrivalHtmlShell(code: string): boolean {
  const c = code.trim().toUpperCase();
  return (
    c === 'ARRIVAL_CONFIRMATION' ||
    c === 'ARRIVAL_CONFIRMATION_FORMAT_1' ||
    c === 'ARRIVAL_CONFIRMATION_FORMAT1_RPM_REF_732' ||
    c === 'ARRIVAL_CONFIRMATION_RPM_REF_152' ||
    c === 'ARRIVAL_INFORMATION' ||
    c === 'ARRIVAL_INFORMATION_RPM_REF_839' ||
    c === 'FG_ARRIVAL_INFORMATION' ||
    c === 'FG_ARRIVAL_INFORMATION_RPM_REF_871'
  );
}

/** @deprecated Use prefersArrivalHtmlShell */
const prefersArrivalConfirmationHtmlShell = prefersArrivalHtmlShell;

async function generateArrivalConfirmationHtmlShellPdf(
  code: string,
  data: InvoiceFormatPdfData,
  options: GenerateCatalogLayoutPdfOptions,
): Promise<{ blob: Blob; preview: InvoiceFormatPreview } | null> {
  const layout = resolveAnyFormatUiLayout(code);
  if (!layout) return null;
  const preview: InvoiceFormatPreview = {
    code: layout.code,
    formatNumber: layout.formatNumber || 0,
    name: layout.name || layout.code,
    samplePdfUrl: null,
    layoutKind: 'generic',
    paper: layout.paper,
    orientation: layout.orientation,
    appendCustomerTerms: layout.appendCustomerTerms,
    rtl: layout.rtl,
    sections: [],
  };
  const blob = await generateInvoiceFormatLayoutPdf(preview, data, {
    appendCustomerTerms: options.appendCustomerTerms,
    logoUrl: options.logoUrl || data.logoUrl,
  });
  return { blob, preview };
}

/**
 * Client layout PDF for catalogue codes when backend pack is unavailable.
 * Never replaces POST /invoices|quotations/:id/pdf.
 *
 * Phase 3+ priority (in-app):
 * 1. freightnest_generate — measured / native / template-v2 / JSON only (never a Fresa CDN sample)
 * 2. backend_pack — entity-bound pack via POST /reports/generate (caller / Generate panel)
 * Fresa public samples exist for external layout comparison only; allowsFresaSamplePdf is always false.
 *
 * Preview/download must reuse the single Blob returned here.
 */
export type GenerateCatalogLayoutPdfOptions = {
  appendCustomerTerms?: boolean;
  logoUrl?: string;
  hblMode?: 'sample' | 'classic';
  preferTemplateV2?: boolean;
  preferHawbOfficial?: boolean;
  /**
   * Phase 3 workflow. Defaults from entityBound / purpose.
   * Generate panel must use freightnest_generate (or omit and pass entityBound / purpose:'generate').
   */
  workflow?: ReportPdfWorkflow;
  /** Alias for workflow resolution when workflow omitted. */
  purpose?: 'browse' | 'generate';
};

function hblPreviewMeta(code: string): InvoiceFormatPreview {
  const spec = getHblFormatSpec(code);
  return {
    code: spec?.code || code,
    formatNumber: spec?.sortOrder || 0,
    name: spec?.name || code,
    samplePdfUrl: spec?.samplePdfUrl || null,
    layoutKind: 'generic',
    paper: 'A4',
    appendCustomerTerms: true,
    rtl: false,
    sections: [],
  };
}

function hawbPreviewMeta(code: string): InvoiceFormatPreview {
  const spec = getHawbFormatSpec(code);
  return {
    code: spec?.code || code,
    formatNumber: spec?.sortOrder || 0,
    name: spec?.name || code,
    samplePdfUrl: spec?.samplePdfUrl || null,
    layoutKind: 'generic',
    paper: 'A4',
    appendCustomerTerms: true,
    rtl: false,
    sections: [],
  };
}

function enrichmentPreviewMeta(code: string): InvoiceFormatPreview {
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

/**
 * Dev spec drawer. Geometry comes from reports/specs/<code>.json.
 * Live fields replace demo text. A missing spec or a stopped dev server falls through.
 */
async function tryMeasuredSpecPdf(
  code: string,
  data: InvoiceFormatPdfData,
): Promise<Blob | null> {
  if (!import.meta.env.DEV) return null;
  const lines = (data.lines || []).map((line) => ({
    description: line.description,
    quantity: line.qty,
    unit_price: line.rate,
    line_total: line.amount,
    tax_amount: line.taxAmount,
    currency_code: line.currency || data.currencyCode,
  }));
  try {
    const blob = await renderInvoiceV2InBrowser({
      code,
      organization: {
        display_name: data.companyName,
        name: data.companyName,
        address: data.companyAddress,
        phone: data.companyPhone,
        email: data.companyEmail,
        website: data.companyWeb,
      },
      invoice: {
        invoice_number: data.invoiceNumber,
        invoice_date: data.invoiceDate,
        due_date: data.dueDate,
        currency_code: data.currencyCode,
        subtotal: data.subtotal,
        tax_total: data.tax,
        total_amount: data.total,
        party_name: data.billToName,
        remarks: data.referenceNo,
        lines,
      },
      job: {
        job_number: data.jobNumber,
        shipment_number: data.shipmentNumber,
        client_reference_no: data.referenceNo,
        origin_port_code: data.pol,
        dest_port_code: data.pod,
        vessel_name: data.vesselFlight,
        shipper_name: data.shipperLines?.[0],
        consignee_name: data.consigneeLines?.[0],
        etd: data.etd,
        eta: data.eta,
        hbl_number: data.hblNo,
        sea_fcl_details: data.hblNo ? { hbl_number: data.hblNo } : undefined,
        air_details:
          data.hawbNo || data.mawbNo
            ? { hawb_number: data.hawbNo, mawb_number: data.mawbNo }
            : undefined,
        pieces: data.pieces,
        gross_weight: data.grossWeight,
        volume_cbm: data.measurement,
        primary_container_number: data.containerNo,
      },
      party: {
        name: data.billToName,
        address: data.billToAddress,
        phone: data.billToPhone,
        email: data.billToEmail,
      },
    });
    if (!blob || blob.size < 400) return null;
    return blob;
  } catch {
    return null;
  }
}

async function tryTemplateV2(
  code: string,
  data: InvoiceFormatPdfData,
  options: GenerateCatalogLayoutPdfOptions,
): Promise<{ blob: Blob; preview: InvoiceFormatPreview } | null> {
  if (!supportsTemplateV2(code)) return null;
  try {
    const blob = await renderTemplateV2Pdf(code, data, {
      logoUrl: options.logoUrl,
      formatName: getReportEnrichment(code)?.templateType,
    });
    if (!blob) return null;
    return { blob, preview: enrichmentPreviewMeta(code) };
  } catch {
    return null;
  }
}

export async function generateCatalogLayoutPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: GenerateCatalogLayoutPdfOptions = {},
): Promise<{ blob: Blob; preview: InvoiceFormatPreview } | null> {
  const workflow =
    options.workflow ??
    resolveReportPdfWorkflow({
      entityBound: data.entityBound,
      purpose: options.purpose,
    });
  const allowSample = allowsFresaSamplePdf(workflow);

  // Debit Note Report Format-1…10: no Fresa pin — classic KingFisher debit-note
  // face (dynamic logo + company header/footer, no html2canvas collapse).
  if (isDebitNoteReportFormatCode(code)) {
    const blob = await generateDebitNoteReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const n = Number(code.match(/(\d+)$/)?.[1] || 0);
      return {
        blob,
        preview: {
          code,
          formatNumber: n,
          name: `Debit Note Report Format-${n || ''}`.replace(/-$/, '') || code,
          samplePdfUrl: null,
          layoutKind: 'generic',
          sections: [],
        },
      };
    }
  }

  // Freight Manifest LCL Exports: dynamic landscape face (larger logo, page-1
  // job meta only, Charges column next to Volume). Skips pin/measured redraw.
  if (isFreightManifestLclExportsCode(code)) {
    const blob = await generateFreightManifestLclExportsPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 10,
          name: 'Freight Manifest LCL Exports Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'landscape',
          sections: [],
        },
      };
    }
  }

  // Freight Manifest Groupage Imports LCL: dynamic landscape face with blue
  // title, meta grid, container strip, and growing table rows (fixes pin overlap).
  if (isFreightManifestGroupageImportsCode(code)) {
    const blob = await generateFreightManifestGroupageImportsPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 3,
          name: 'Freight Manifest For Groupage Imports LCL Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'landscape',
          sections: [],
        },
      };
    }
  }

  // Shipment Freight Manifest: dynamic landscape face (cargo + charges tables,
  // growing party/goods cells — skips measured pin truncate/overlap).
  if (isShipmentFreightManifestCode(code)) {
    const blob = await generateShipmentFreightManifestPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 48,
          name: 'Shipment Freight Manifest Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'landscape',
          sections: [],
        },
      };
    }
  }

  // Air Freight ATD Confirmation: dynamic portrait grid (growing party cells,
  // full cyan title — skips measured branding wipe / fixed-slot clip).
  if (isAirFreightAtdConfirmationCode(code)) {
    const blob = await generateAirFreightAtdConfirmationPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 42,
          name: 'Air Freight ATD Confirmation Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Import Cargo Manifest: dynamic landscape face (routing + container + cargo
  // tables with whole-row page breaks — skips measured mid-row slice/overlap).
  if (isImportCargoManifestCode(code)) {
    const blob = await generateImportCargoManifestPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 15,
          name: 'Import Cargo Manifest Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'landscape',
          sections: [],
        },
      };
    }
  }

  // Rider Sheet for Export Manifest: dynamic portrait face (meta + container
  // table with growing rows — skips measured letterhead clip).
  if (isRiderSheetExportManifestCode(code)) {
    const blob = await generateRiderSheetExportManifestPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 18,
          name: 'Rider Sheet For Export Manifest Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Air Shipment Profit & Loss: dynamic portrait face (paired parties, cargo +
  // P&L tables with growing cells — skips measured pin truncate/overlap).
  if (isAirShipmentProfitAndLossCode(code)) {
    const blob = await generateAirShipmentProfitAndLossPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 49,
          name: 'Air Shipment Profit And Loss Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice Air: dynamic portrait face (cyan HAWB title, paired
  // parties/meta, goods + charges tables — skips measured pin truncate).
  if (isCargoArrivalNoticeAirCode(code)) {
    const blob = await generateCargoArrivalNoticeAirPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 12,
          name: 'Cargo Arrival Notice Air Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice Air Without Charges: same chrome, 6-col goods, no
  // charges — skips measured pin truncate.
  if (isCargoArrivalNoticeAirWithoutChargesCode(code)) {
    const blob = await generateCargoArrivalNoticeAirWithoutChargesPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 20,
          name: 'Cargo Arrival Notice Air Without Charges Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Delivery Order Air Jasper: dynamic black-line face (ORIGINAL+DUPLICATE) with
  // growing cells — skips measured pin / template-v2 truncate.
  if (isDeliveryOrderAirJasperCode(code)) {
    const blob = await generateDeliveryOrderAirJasperPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 14,
          name: 'Delivery Order AIR Jasper Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice Report Format-1 (FORMAT-1 JASPER JSON shell): org
  // letterhead + colorful footer, letter body, 3-col parties, growing cells.
  if (isCargoArrivalNoticeReportFormat1Code(code)) {
    const blob = await generateCargoArrivalNoticeReportFormat1Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 1,
          name: 'Cargo Arrival Notice Report Format-1',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice SEA Without Charges (rpm_ref_251): HBL title,
  // Client|Shipper + Consignee|Notify1, goods only.
  if (isCargoArrivalNoticeSeaWithoutChargesCode(code)) {
    const blob = await generateCargoArrivalNoticeSeaWithoutChargesPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 30,
          name: 'Cargo Arrival Notice –Sea Without Charges',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice SEA Without Charges Format-1: navy title, Shipper|
  // Consignee + Notify1, goods only, PP/CC, short terms.
  if (isCargoArrivalNoticeSeaWithoutChargesFormat1Code(code)) {
    const blob = await generateCargoArrivalNoticeSeaWithoutChargesFormat1Pdf(
      code,
      data,
      { logoUrl: options.logoUrl || data.logoUrl },
    );
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 27,
          name: 'Cargo Arrival Notice SEA Without Charges Format-1',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice SEA Format-2: navy title, Consignee|Shipper, goods +
  // charges, multi-page terms (skips measured pin truncate).
  if (isCargoArrivalNoticeSeaFormat2Code(code)) {
    const blob = await generateCargoArrivalNoticeSeaFormat2Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 24,
          name: 'Cargo Arrival Notice SEA Format-2',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice SEA Format-1: navy title, Shipper|Consignee + Notify1,
  // goods + charges, short terms (skips measured pin truncate).
  if (isCargoArrivalNoticeSeaFormat1Code(code)) {
    const blob = await generateCargoArrivalNoticeSeaFormat1Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 26,
          name: 'Cargo Arrival Notice SEA Format-1',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice SEA Format-3 / FG SEA rpm_ref_1172: bold labels,
  // growing wrap cells (skips measured pin truncate).
  if (isCargoArrivalNoticeSeaFormat3Code(code)) {
    const blob = await generateCargoArrivalNoticeSeaFormat3Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const is1172 = /RPM_REF_1172|FG_CARGO_ARRIVAL_NOTICE_SEA$/i.test(code);
      return {
        blob,
        preview: {
          code,
          formatNumber: is1172 ? 23 : 25,
          name: is1172
            ? 'FG Cargo Arrival Notice SEA'
            : 'Cargo Arrival Notice SEA Format-3',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice SEA Format-6: dynamic face (Consignee|Shipper, container
  // + charges tables, bold labels — skips measured pin truncate).
  if (isCargoArrivalNoticeSeaFormat6Code(code)) {
    const blob = await generateCargoArrivalNoticeSeaFormat6Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 6,
          name: 'Arrival Notice Report Format-6 Cargo Arrival Notice SEA',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice SEA Format-7: Shipper|Consignee + Notify1, same tables.
  if (isCargoArrivalNoticeSeaFormat7Code(code)) {
    const blob = await generateCargoArrivalNoticeSeaFormat7Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 7,
          name: 'Arrival Notice Report Format-7 Cargo Arrival Notice SEA',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice SEA Format-8 Without Charges: same parties/goods, no
  // charges table — PP/CC label, bold growing cells.
  if (isCargoArrivalNoticeSeaFormat8Code(code)) {
    const blob = await generateCargoArrivalNoticeSeaFormat8Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 8,
          name: 'Arrival Notice Report Format-8 Cargo Arrival Notice SEA Without Charges',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice SEA Format-9 Without Charges: Client|Shipper,
  // Consignee|Notify1, HBL in title, goods only.
  if (isCargoArrivalNoticeSeaFormat9Code(code)) {
    const blob = await generateCargoArrivalNoticeSeaFormat9Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 9,
          name: 'Arrival Notice Report Format-9 Cargo Arrival Notice SEA Without Charges',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Arrival Notice SEA Format-10 FCL Vietnam: bilingual labels, cargo +
  // charges (USD/VND), growing wrap cells.
  if (isCargoArrivalNoticeSeaFormat10Code(code)) {
    const blob = await generateCargoArrivalNoticeSeaFormat10Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 10,
          name: 'Arrival Notice Report Format-10 SEA Arrival Notice FCL Vietnam',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // SEA Arrival Notice LCL Vietnam (rpm_ref_422): navy bilingual title, LCL
  // cargo headers (WAREHOUSE), growing wrap cells — skips measured pin truncate.
  if (isSeaArrivalNoticeLclVietnamCode(code)) {
    const blob = await generateSeaArrivalNoticeLclVietnamPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 28,
          name: 'SEA Arrival Notice LCL Vietnam',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Delivery Order Format-15: dynamic sea DO (vessel meta + marks/packages/cargo
  // table with growing cells — skips measured pin truncate).
  if (isDeliveryOrderFormat15Code(code)) {
    const blob = await generateDeliveryOrderFormat15Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 28,
          name: 'Delivery Order Report Format-15',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Barcode AWB: landscape sticker with dual Code128 + info grid (measured
  // face had branding only / empty body).
  if (isBarcodeAwbCode(code)) {
    const blob = await generateBarcodeAwbPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 43,
          name: 'Barcode AWB Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'landscape',
          sections: [],
        },
      };
    }
  }

  // Booking Confirmation Air: same sample UI/colors with growing cells so
  // title + consignments are not truncated (skips measured pin).
  if (isBookingConfirmationAirCode(code)) {
    const blob = await generateBookingConfirmationAirPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 44,
          name: 'Booking Confirmation Air Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Manifest Air House: dynamic portrait face (HAWB title, party/meta
  // grids, goods table with growing cells — skips measured pin truncate).
  if (isCargoManifestAirHouseCode(code)) {
    const blob = await generateCargoManifestAirHousePdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 45,
          name: 'Cargo Manifest Air House Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Manifest Air Jasper: dynamic portrait face (larger logo, meta grid,
  // 7-col cargo table with growing cells — skips measured pin truncate).
  if (isCargoManifestAirJasperCode(code)) {
    const blob = await generateCargoManifestAirJasperPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 46,
          name: 'Cargo Manifest Air Jasper Report format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Manifest Air LC Jasper: same sample UI with growing cells so
  // shipper/notify/consolidator text is not truncated (skips measured pin).
  if (isCargoManifestAirLcJasperCode(code)) {
    const blob = await generateCargoManifestAirLcJasperPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 47,
          name: 'Cargo Manifest Air LC Jasper Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Arrival Confirmation Format-1 / RPM REF 732 → pin 152 HTML shell (skip shredded measured).
  if (!allowSample && prefersArrivalConfirmationHtmlShell(code)) {
    const htmlShell = await generateArrivalConfirmationHtmlShellPdf(code, data, options);
    if (htmlShell) return htmlShell;
  }

  // Pinned spec geometry for every code that has reports/specs/<code>.json.
  // Dedicated faces keep their own measured drawers — never DEV measured pin
  // (fixed slots clip "CARGO ARRIVAL NOTICE" → "CARGO ARRIV", "Terms" → "T erms").
  const dedicatedFace =
    isReferenceAccuratePdfCode(code) ||
    isOfficialMeasuredNativeCode(code) ||
    isHblJasperPilotCode(code) ||
    isHawbOfficialNativeCode(code) ||
    prefersDedicatedClientPdfOverPack(code);
  if (!allowSample && !dedicatedFace && !prefersArrivalConfirmationHtmlShell(code)) {
    const measured = await tryMeasuredSpecPdf(code, data);
    if (measured) return { blob: measured, preview: enrichmentPreviewMeta(code) };
  }

  // Hybrid HTML pilots stay off the measured FRESA reference forms.
  // Those codes already draw from the pinned sample geometry; the HTML faces
  // are a simplified fallback only when no reference-accurate builder exists.
  if (!allowSample && !isReferenceAccuratePdfCode(code)) {
    const htmlPilot = await tryHtmlCssPilotPdf(code, {
      ...data,
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (htmlPilot) {
      return { blob: htmlPilot, preview: enrichmentPreviewMeta(code) };
    }
  }

  // MAWB Draft (IATA AWB): measured vector face with its own live-data mapper.
  // From-job / entity-bound → single ORIGINAL 3 page (not the full 9-copy set).
  // Catalogue browse keeps all 9 designation pages to match the Fresa pin.
  if (isMawbDraftMeasuredCode(code) && isOfficialMeasuredNativeCode(code)) {
    const { blob } = await generateOfficialMeasuredPdf(
      code,
      mapMawbToOfficialFaceData({ ...data, logoUrl: options.logoUrl || data.logoUrl }),
      data.entityBound || workflow === REPORT_PDF_WORKFLOW.FREIGHTNEST_GENERATE
        ? { maxPages: 1 }
        : undefined,
    );
    return { blob, preview: enrichmentPreviewMeta(code) };
  }

  // Independent reference-accurate forms (FCL Quotation, Tax Invoice India, HBL /
  // Arrival Jasper) before the generic measured drawer — FCL still has a measured
  // face entry, but that path keeps pin HTML title leftovers and empty footer.
  if (!allowSample && isReferenceAccuratePdfCode(code)) {
    return generateReferenceAccuratePdf(code, {
      ...data,
      logoUrl:
        options.logoUrl ||
        data.logoUrl ||
        resolveCommercialPdfLogoUrl() ||
        undefined,
    });
  }

  // Measured Fresa faces first (invoices/HBL/etc.).
  // Official HAWB stays on dense React faces — measured stamp slots still collide
  // with pin labels (routing/currency/destination overlap). See PROGRESS.md.
  // Dedicated dynamic freight faces must never fall through to measured pin
  // (fixed slots clip Shipper/Consignee/Charges and break table borders).
  if (
    isOfficialMeasuredNativeCode(code) &&
    !prefersArrivalConfirmationHtmlShell(code) &&
    !isHblJasperPilotCode(code) &&
    !isHawbOfficialNativeCode(code) &&
    !isReferenceAccuratePdfCode(code) &&
    !isFreightManifestLclExportsCode(code) &&
    !isFreightManifestGroupageImportsCode(code) &&
    !isShipmentFreightManifestCode(code) &&
    !isAirFreightAtdConfirmationCode(code) &&
    !isImportCargoManifestCode(code) &&
    !isRiderSheetExportManifestCode(code) &&
    !isCargoManifestAirHouseCode(code) &&
    !isCargoManifestAirJasperCode(code) &&
    !isCargoManifestAirLcJasperCode(code) &&
    !isBookingConfirmationAirCode(code) &&
    !isBarcodeAwbCode(code) &&
    !isAirShipmentProfitAndLossCode(code) &&
    !isCargoArrivalNoticeAirCode(code) &&
    !isCargoArrivalNoticeAirWithoutChargesCode(code) &&
    !isDeliveryOrderAirJasperCode(code) &&
    !isDeliveryOrderFormat15Code(code) &&
    !isCargoArrivalNoticeSeaFormat1Code(code) &&
    !isCargoArrivalNoticeSeaWithoutChargesCode(code) &&
    !isCargoArrivalNoticeSeaWithoutChargesFormat1Code(code) &&
    !isCargoArrivalNoticeReportFormat1Code(code) &&
    !isCargoArrivalNoticeSeaFormat2Code(code) &&
    !isCargoArrivalNoticeSeaFormat3Code(code) &&
    !isCargoArrivalNoticeSeaFormat6Code(code) &&
    !isCargoArrivalNoticeSeaFormat7Code(code) &&
    !isCargoArrivalNoticeSeaFormat8Code(code) &&
    !isCargoArrivalNoticeSeaFormat9Code(code) &&
    !isCargoArrivalNoticeSeaFormat10Code(code)
  ) {
    // Generate panel / catalogue: always merge org chrome for measured faces so
    // letterhead is never blank after pin FRESA wipes (Format-10/11 Generate).
    let branded = data;
    if (workflow === REPORT_PDF_WORKFLOW.FREIGHTNEST_GENERATE) {
      try {
        const orgChrome = await resolveReportOrgChrome();
        branded = {
          ...data,
          companyName: coalesceCompanyName(data.companyName, orgChrome.company),
          companyAddress: data.companyAddress || orgChrome.address,
          companyWeb: data.companyWeb || orgChrome.web,
          companyPhone: data.companyPhone || orgChrome.phone,
          companyEmail: data.companyEmail || orgChrome.email,
          logoUrl:
            options.logoUrl ||
            data.logoUrl ||
            orgChrome.logoUrl ||
            resolveCommercialPdfLogoUrl() ||
            undefined,
        };
      } catch {
        branded = {
          ...data,
          companyName: coalesceCompanyName(data.companyName),
          logoUrl:
            options.logoUrl ||
            data.logoUrl ||
            resolveCommercialPdfLogoUrl() ||
            undefined,
        };
      }
    }
    data = branded;
    const isBlOrAwb =
      /^(HBL_|FG_HBL_|HAWB_|MAWB_|LEFTOVER_HBL)/i.test(code) ||
      /\bHBL\b|\bHAWB\b|\bMAWB\b/i.test(code);
    const isInvoiceFamily =
      /^INVOICE_REPORT_FORMAT_|^PURCHASE_INVOICE_REPORT_FORMAT_|^PROFORMA_INVOICE_|^FG_INVOICE_/i.test(
        code,
      );
    // Prefer explicit consignee/party lines. Drop route·commodity pseudo-addresses
    // (job hydrate used to jam "POL → POD · goods" into Bill To and overlap meta).
    const rawBillAddress = String(data.billToAddress || '').trim();
    const billAddressLooksLikeRoute =
      /→|<-|->/.test(rawBillAddress) ||
      (/\s·\s/.test(rawBillAddress) &&
        /port|pol|pod|vessel|flight|cbm|kgs?/i.test(rawBillAddress));
    const billToLines = (
      data.consigneeLines?.length
        ? data.consigneeLines
        : [data.billToName, billAddressLooksLikeRoute ? '' : rawBillAddress]
    )
      .map((part) => String(part || '').trim())
      .filter(Boolean);
    // Invoices: never copy Bill To into Shipper — letterhead org fills via stamp.
    // Never for BL/AWB — bill-to/org must not land in the Shipper cell.
    const shipperLines =
      data.shipperLines?.length
        ? data.shipperLines
        : !isBlOrAwb && !isInvoiceFamily && billToLines.length
          ? billToLines
          : undefined;
    const consigneeLines =
      data.consigneeLines?.length
        ? data.consigneeLines
        : !isBlOrAwb && billToLines.length
          ? billToLines
          : undefined;
    const nature =
      data.commodity ||
      [data.tableRows?.[0]?.[2], data.tableRows?.[0]?.[1]].filter(Boolean).join(' ') ||
      undefined;
    // Format-6: measured face page 1 only, then append pin Forwarder reverse (not Carrier T&C).
    const isHblDraft6 = isHblDraftFormat6Code(code);
    const partyBundle = {
      ...data,
      shipperLines,
      consigneeLines,
      notifyLines: data.notifyLines,
    };
    const resolvedLogoUrl =
      options.logoUrl || data.logoUrl || resolveCommercialPdfLogoUrl() || undefined;
    const logoOpt = { logoUrl: resolvedLogoUrl };
    const faceData = isHblDraft6
      ? mapHblDraftFormat6FaceData(
          {
            ...partyBundle,
            pageLabel: data.pageLabel || 'Page 1 of 2',
          },
          logoOpt,
        )
      : isFgHblHkgCode(code)
        ? mapFgHblHkgFaceData(partyBundle, logoOpt)
        : isFgHblFormat1Code(code)
          ? mapFgHblFormat1FaceData(partyBundle, logoOpt)
          : isFgHblMagiclogisysCode(code)
            ? mapFgHblMagiclogisysFaceData(partyBundle, logoOpt)
            : isFgHblFormat14Code(code)
              ? mapFgHblFormat14FaceData(partyBundle, logoOpt)
              : {
                  companyName: data.companyName,
                  companyAddress: data.companyAddress,
                  companyPhone: data.companyPhone,
                  companyEmail: data.companyEmail,
                  companyWeb: data.companyWeb,
                  logoUrl: resolvedLogoUrl,
                  printedBy: data.printedBy || data.companyEmail || data.companyName,
                  printedDate: data.printedDate,
                  entityBound: data.entityBound,
                  shipperLines,
                  consigneeLines,
                  notifyLines: data.notifyLines,
                  billToLines: billToLines.length ? billToLines : undefined,
                  jobNumber: data.jobNumber,
                  referenceNo: data.referenceNo,
                  bookingNo: data.bookingNo,
                  voyageNo: data.voyageNo,
                  invoiceNumber: data.invoiceNumber,
                  hawbNo: data.hawbNo || (isBlOrAwb ? data.hblNo : undefined),
                  hblNo: data.hblNo,
                  mawbNo: data.mawbNo,
                  pieces: data.pieces,
                  grossWeight: data.grossWeight,
                  chargeableWeight: data.measurement,
                  nature,
                  packagesLine: data.pieces
                    ? `TOTAL : (${data.pieces}) PACKAGES ONLY`
                    : undefined,
                  marks: data.marks || data.handling,
                  containerNo:
                    [data.containerNo, data.sealNo ? `SEAL NO. : ${data.sealNo}` : '']
                      .filter(Boolean)
                      .join(' / ') || data.containerNo,
                  containerType: data.containerType,
                  containersInWords: data.containersInWords,
                  sealNo: data.sealNo,
                  netWeight: data.netWeight,
                  loadType: data.loadType,
                  shippedOnBoardDate: data.shippedOnBoardDate || data.onBoardDate,
                  freightPayableAt: data.freightPayableAt,
                  freightTermsNote: data.freightTermsNote,
                  handling: data.handling,
                  placeOfReceipt: data.placeOfReceipt || data.pol,
                  portOfLoading: data.portOfLoading || data.pol,
                  placeOfDelivery: data.placeOfDelivery || data.pod,
                  portOfDischarge: data.portOfDischarge || data.pod,
                  departure: data.pol,
                  destination: data.pod,
                  flightDate: data.vesselFlight,
                  carrier: data.carrier || data.vesselFlight,
                  byCarrier: data.carrier || data.vesselFlight,
                  currency: data.currencyCode,
                  currencyCode: data.currencyCode,
                  prepaidMark: data.incoterm,
                  numberOfBls:
                    data.numberOfBls ||
                    (data as { noOfOriginals?: string; blOriginals?: string; originals?: string })
                      .noOfOriginals ||
                    (data as { blOriginals?: string }).blOriginals ||
                    (data as { originals?: string }).originals,
                  executedOn: data.executedOn || data.invoiceDate,
                  executedAt: data.executedAt,
                  declaredCarriage: data.declaredCarriage,
                  declaredCustoms: data.declaredCustoms,
                  insurance: data.insurance,
                  // Invoice catalogue meta + charges (measured stamp / wipe path).
                  dueDate: data.dueDate,
                  invoiceDate: data.invoiceDate,
                  shipmentNumber: data.shipmentNumber,
                  etd: data.etd,
                  eta: data.eta,
                  pol: data.pol,
                  pod: data.pod,
                  vesselFlight: data.vesselFlight,
                  commodity: data.commodity,
                  incoterm: data.incoterm,
                  measurement: data.measurement,
                  remarks: data.remarks,
                  boeNo: data.boeNo,
                  igmNo: data.igmNo,
                  subtotal: data.subtotal,
                  tax: data.tax,
                  total: data.total,
                  bankName: data.bankName,
                  bankAccountName: data.bankAccountName,
                  bankAccountNumber: data.bankAccountNumber,
                  bankIban: data.bankIban,
                  bankSwift: data.bankSwift,
                  bankAddress: data.bankAddress,
                  lines: data.lines,
                };
    const { blob: faceBlob } = await generateOfficialMeasuredPdf(
      code,
      faceData,
      isHblDraft6 ? { maxPages: 1 } : undefined,
    );
    let blob = faceBlob;
    if (isHblDraft6) {
      const appendReverse =
        typeof options.appendCustomerTerms === 'boolean'
          ? options.appendCustomerTerms
          : shouldAppendCustomerTermsPage(code);
      if (appendReverse) {
        blob = await appendHblDraftFormat6ReversePdf(faceBlob);
      }
    }
    return { blob, preview: enrichmentPreviewMeta(code) };
  }

  // HBL Jasper pilot — Freightnest native only (no Fresa sample fallback on generate).
  if (isHblJasperPilotCode(code)) {
    try {
      const { blob } = await generateHblJasperPilotPdf(data, {
        appendCustomerTerms: options.appendCustomerTerms,
        showPlaceholders: !data.entityBound,
      });
      return { blob, preview: hblPreviewMeta(code) };
    } catch (pilotErr) {
      if (allowSample) {
        try {
          const { blob } = await generateHblSamplePdf(code, {
            appendCustomerTerms: options.appendCustomerTerms,
            skipOrgStamp: true,
          });
          return { blob, preview: hblPreviewMeta(code) };
        } catch {
          /* fall through */
        }
      }
      const classic = await generateHblFamilyClassicPdf(code, data, {
        appendCustomerTerms: options.appendCustomerTerms,
      }).catch(() => null);
      if (classic) return { blob: classic.blob, preview: hblPreviewMeta(code) };
      throw pilotErr;
    }
  }

  if (isHblFormatCode(code)) {
    // Phase 3: sample mode only for reference_browse. Generate always classic/v2.
    const wantSample =
      allowSample &&
      (options.hblMode === 'sample' || (!options.hblMode && !data.entityBound));

    if (wantSample && hasHblSamplePdf(code)) {
      try {
        const { blob } = await generateHblSamplePdf(code, {
          appendCustomerTerms: options.appendCustomerTerms,
          skipOrgStamp: true,
        });
        return { blob, preview: hblPreviewMeta(code) };
      } catch {
        const v2 = await tryTemplateV2(code, data, options);
        if (v2) return v2;
        const { blob } = await generateHblFamilyClassicPdf(code, data, {
          appendCustomerTerms: options.appendCustomerTerms,
        });
        return { blob, preview: hblPreviewMeta(code) };
      }
    }

    const v2 = await tryTemplateV2(code, data, options);
    if (v2) return v2;
    const { blob } = await generateHblFamilyClassicPdf(code, data, {
      appendCustomerTerms: options.appendCustomerTerms,
    });
    return { blob, preview: hblPreviewMeta(code) };
  }

  // HAWB Draft 2 uses the Playwright print of its own face.
  // The html2canvas capture below remains for the other four official HAWB codes,
  // and for Draft 2 only when this print service is not running.
  if (
    !allowSample &&
    code.trim().toUpperCase() === 'HAWB_DRAFT_REPORT_FORMAT_2' &&
    (data.entityBound ||
      options.preferHawbOfficial ||
      workflow === REPORT_PDF_WORKFLOW.FREIGHTNEST_GENERATE)
  ) {
    const printed = await fetchHawbDraft2PlaywrightPdf({
      ...data,
      logoUrl: options.logoUrl || data.logoUrl,
      // Print service merges catalogue fixture when !entityBound.
    });
    if (printed) return { blob: printed, preview: hawbPreviewMeta(code) };
  }

  // Official HAWB native layouts — Freightnest generate (entity-bound or preferHawbOfficial).
  if (
    isHawbOfficialNativeCode(code) &&
    (data.entityBound ||
      options.preferHawbOfficial ||
      workflow === REPORT_PDF_WORKFLOW.FREIGHTNEST_GENERATE) &&
    !options.preferTemplateV2
  ) {
    try {
      const { blob } = await generateHawbOfficialPdf(code, data, {
        appendCustomerTerms: options.appendCustomerTerms,
        showPlaceholders: !data.entityBound,
      });
      return { blob, preview: hawbPreviewMeta(code) };
    } catch {
      // Fall through.
    }
  }

  // HAWB Fresa CDN sample — reference browse only (unmodified artwork).
  if (allowSample && isHawbFormatCode(code) && hasHawbSamplePdf(code) && !data.entityBound) {
    try {
      const { blob } = await generateHawbSamplePdf(code, {
        appendCustomerTerms: options.appendCustomerTerms,
        skipOrgStamp: true,
      });
      return { blob, preview: hawbPreviewMeta(code) };
    } catch {
      if (isHawbOfficialNativeCode(code)) {
        try {
          const { blob } = await generateHawbOfficialPdf(code, data, {
            appendCustomerTerms: options.appendCustomerTerms,
            showPlaceholders: true,
          });
          return { blob, preview: hawbPreviewMeta(code) };
        } catch {
          /* continue */
        }
      }
      const v2 = await tryTemplateV2(code, data, options);
      if (v2) return v2;
    }
  }

  // DO / WMS official samples — reference browse only.
  if (
    allowSample &&
    !data.entityBound &&
    hasDoOrWmsOfficialSamplePdf(code) &&
    (isDeliveryOrderFormatCode(code) || isWmsFormatCode(code))
  ) {
    try {
      const { blob, samplePdfUrl } = await generateCatalogOfficialSamplePdf(code, {
        appendCustomerTerms: options.appendCustomerTerms,
        skipOrgStamp: true,
      });
      return {
        blob,
        preview: {
          ...enrichmentPreviewMeta(code),
          samplePdfUrl,
          layoutKind: 'generic',
        },
      };
    } catch {
      // Fall through to template-v2 / JSON.
    }
  }

  const layoutEarly = resolveAnyFormatUiLayout(code);
  const skipEarlyV2ForOfficialHawbJson =
    isOfficialHawbFormatCode(code) && Boolean(layoutEarly) && !options.preferTemplateV2;

  if (
    (options.preferTemplateV2 || supportsTemplateV2(code)) &&
    !skipEarlyV2ForOfficialHawbJson
  ) {
    const v2 = await tryTemplateV2(code, data, options);
    if (v2) return v2;
  }

  const layout = layoutEarly;
  if (!layout) {
    return tryTemplateV2(code, data, options);
  }

  const preview: InvoiceFormatPreview = {
    code: layout.code,
    formatNumber: layout.formatNumber || 0,
    name: layout.name || layout.code,
    samplePdfUrl: null,
    layoutKind: 'generic',
    paper: layout.paper,
    orientation: layout.orientation,
    appendCustomerTerms: layout.appendCustomerTerms,
    rtl: layout.rtl,
    sections: [],
  };

  const enrichment = getReportEnrichment(code);
  const hawbUsesDistinctJsonShell =
    enrichment?.templateFamily === 'hawb' &&
    isOfficialHawbFormatCode(code) &&
    Boolean(layout);
  const preferV2Family =
    enrichment &&
    !hawbUsesDistinctJsonShell &&
    (enrichment.templateFamily === 'arrival_notice' ||
      enrichment.templateFamily === 'delivery_order' ||
      enrichment.templateFamily === 'cargo_manifest' ||
      enrichment.templateFamily === 'ops_list' ||
      enrichment.templateFamily === 'ledger' ||
      enrichment.templateFamily === 'voucher' ||
      enrichment.templateFamily === 'financial_statement' ||
      enrichment.templateFamily === 'hawb' ||
      enrichment.templateFamily === 'hbl');

  if (preferV2Family) {
    const v2 = await tryTemplateV2(code, data, options);
    if (v2) return v2;
  }

  const blob = await generateInvoiceFormatLayoutPdf(preview, data, {
    appendCustomerTerms: options.appendCustomerTerms,
    logoUrl: options.logoUrl || data.logoUrl,
  });
  return { blob, preview };
}

/**
 * Dedicated pdf-lib faces that must win over a shared backend pack
 * (e.g. sea.arrival_notice). Packs clip titles/labels and collapse formats.
 */
export function prefersDedicatedClientPdfOverPack(code: string): boolean {
  if (isFreightManifestLclExportsCode(code)) return true;
  if (isFreightManifestGroupageImportsCode(code)) return true;
  if (isShipmentFreightManifestCode(code)) return true;
  if (isAirFreightAtdConfirmationCode(code)) return true;
  if (isImportCargoManifestCode(code)) return true;
  if (isRiderSheetExportManifestCode(code)) return true;
  if (isCargoManifestAirHouseCode(code)) return true;
  if (isCargoManifestAirJasperCode(code)) return true;
  if (isCargoManifestAirLcJasperCode(code)) return true;
  if (isBookingConfirmationAirCode(code)) return true;
  if (isBarcodeAwbCode(code)) return true;
  if (isAirShipmentProfitAndLossCode(code)) return true;
  if (isCargoArrivalNoticeAirCode(code)) return true;
  if (isCargoArrivalNoticeAirWithoutChargesCode(code)) return true;
  if (isDeliveryOrderAirJasperCode(code)) return true;
  if (isDeliveryOrderFormat15Code(code)) return true;
  if (isCargoArrivalNoticeSeaFormat1Code(code)) return true;
  if (isCargoArrivalNoticeSeaWithoutChargesCode(code)) return true;
  if (isCargoArrivalNoticeSeaWithoutChargesFormat1Code(code)) return true;
  if (isCargoArrivalNoticeReportFormat1Code(code)) return true;
  if (isCargoArrivalNoticeSeaFormat2Code(code)) return true;
  if (isCargoArrivalNoticeSeaFormat3Code(code)) return true;
  if (isCargoArrivalNoticeSeaFormat6Code(code)) return true;
  if (isCargoArrivalNoticeSeaFormat7Code(code)) return true;
  if (isCargoArrivalNoticeSeaFormat8Code(code)) return true;
  if (isCargoArrivalNoticeSeaFormat9Code(code)) return true;
  if (isCargoArrivalNoticeSeaFormat10Code(code)) return true;
  if (isSeaArrivalNoticeLclVietnamCode(code)) return true;
  if (isDebitNoteReportFormatCode(code)) return true;
  return false;
}

export function hasCatalogLayoutPdf(code: string): boolean {
  if (isOfficialMeasuredNativeCode(code)) return true;
  if (prefersDedicatedClientPdfOverPack(code)) return true;
  if (isHblFormatCode(code) && hasHblSamplePdf(code)) return true;
  if (isHawbFormatCode(code) && hasHawbSamplePdf(code)) return true;
  if (isHawbOfficialNativeCode(code)) return true;
  if (supportsTemplateV2(code)) return true;
  return Boolean(resolveAnyFormatUiLayout(code));
}

/** True when Freightnest can generate without a Fresa sample PDF. */
export function hasFreightnestGeneratePath(code: string): boolean {
  if (isHblJasperPilotCode(code)) return true;
  if (isHawbOfficialNativeCode(code)) return true;
  if (isOfficialMeasuredNativeCode(code)) return true;
  if (prefersDedicatedClientPdfOverPack(code)) return true;
  if (supportsTemplateV2(code)) return true;
  if (resolveAnyFormatUiLayout(code)) return true;
  if (isHblFormatCode(code)) return true; // classic family
  return false;
}
