import type { InvoiceFormatPreview } from '../types/invoiceFormatPreview.types';
import { getRegistryByCode } from '../data/fresaReportRegistry';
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
  generateCreditNoteReportFormatPdf,
  isCreditNoteReportFormatCode,
} from './generateCreditNoteReportFormatPdf';
import { generateVietnamInvoicePdf } from './generateVietnamInvoicePdf';
import { accountsFaceFor, generateAccountsFacePdf } from '../accounts/generateAccountsFacePdf';
import { catalogueFaceFor, generateCatalogueFacePdf } from '../catalogue/generateCatalogueFacePdf';
import { generateMyReportListPdf, myReportListFor } from '../myReports/myReportLayout';
import { generateMyReportFormPdf, generateMyReportPlainPdf, isMyReportForm } from '../myReports/myReportForms';
import { isMyReportPlain } from '../myReports/myReportPlain';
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
import { shouldAppendCustomerTermsPage } from './shouldAppendCustomerTermsPage';
import { maybeAppendOfficialCustomerTermsPdf } from './appendOfficialCustomerTermsPdf';
import { resolveCustomerTermsKind } from './resolveCustomerTermsKind';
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
  generateArrivalConfirmationFamilyPdf,
  isArrivalConfirmationFamilyCode,
  resolveArrivalConfirmationFamilyVariant,
} from './generateArrivalConfirmationFamilyPdf';
import {
  generateFgArrivalInformationPdf,
  isFgArrivalInformationCode,
} from './generateFgArrivalInformationPdf';
import {
  generateFgConsignmentDeliveryNoteFamilyPdf,
  isFgConsignmentDeliveryNoteFamilyCode,
  resolveFgConsignmentDeliveryNoteVariant,
} from './generateFgConsignmentDeliveryNoteFamilyPdf';
import {
  generateFgDeliveryNocLetterPdf,
  isFgDeliveryNocLetterCode,
} from './generateFgDeliveryNocLetterPdf';
import {
  generateFgDeliveryNotePdf,
  isFgDeliveryNoteCode,
} from './generateFgDeliveryNotePdf';
import {
  generateFgDeliveryNoteFormatFamilyPdf,
  isFgDeliveryNoteFormatFamilyCode,
  resolveFgDeliveryNoteFormatVariant,
} from './generateFgDeliveryNoteFormatFamilyPdf';
import {
  generateFgNoticeOfDeliveryPdf,
  isFgNoticeOfDeliveryCode,
} from './generateFgNoticeOfDeliveryPdf';
import {
  generateCargoManifestReportFormatPdf,
  isCargoManifestReportFormatBaseCode,
} from './generateCargoManifestReportFormatPdf';
import {
  generateCartingConfirmationReportFormatPdf,
  isCartingConfirmationReportFormatCode,
} from './generateCartingConfirmationReportFormatPdf';
import {
  generateConsolIgmFillingLetterJasperPdf,
  isConsolIgmFillingLetterJasperCode,
} from './generateConsolIgmFillingLetterJasperPdf';
import {
  generateContainerMovementFacilitationCellNotePdf,
  isContainerMovementFacilitationCellNoteCode,
} from './generateContainerMovementFacilitationCellNotePdf';
import { generateContainerVgmFormPdf, isContainerVgmFormCode } from './generateContainerVgmFormPdf';
import {
  generateDeliveryConfirmationOsaPdf,
  isDeliveryConfirmationOsaCode,
} from './generateDeliveryConfirmationOsaPdf';
import {
  generateDeliveryConfirmationReportFormatPdf,
  isDeliveryConfirmationReportFormatCode,
} from './generateDeliveryConfirmationReportFormatPdf';
import {
  generateExchangeLetterToCarrierAgentPdf,
  isExchangeLetterToCarrierAgentCode,
} from './generateExchangeLetterToCarrierAgentPdf';
import {
  generateFcrDocumentReportFormatPdf,
  isFcrDocumentReportFormatCode,
} from './generateFcrDocumentReportFormatPdf';
import {
  generateImportSecurityFillingJasperAmsPdf,
  isImportSecurityFillingJasperAmsCode,
} from './generateImportSecurityFillingJasperAmsPdf';
import {
  generateImportTallySheetReportFormatPdf,
  isImportTallySheetReportFormatCode,
} from './generateImportTallySheetReportFormatPdf';
import {
  generateIsfFilingDocumentFamilyPdf,
  isIsfFilingDocumentFamilyCode,
  resolveIsfFilingDocumentVariant,
} from './generateIsfFilingDocumentFamilyPdf';
import {
  generateLetterOfGuaranteeReportFormatPdf,
  isLetterOfGuaranteeReportFormatCode,
} from './generateLetterOfGuaranteeReportFormatPdf';
import {
  generatePickupConfirmationReportFormatPdf,
  isPickupConfirmationReportFormatCode,
} from './generatePickupConfirmationReportFormatPdf';
import {
  generatePrealertUsaJasperReportFormatPdf,
  isPrealertUsaJasperReportFormatCode,
} from './generatePrealertUsaJasperReportFormatPdf';
import {
  generateProofOfDeliveryReportFormatPdf,
  isProofOfDeliveryReportFormatCode,
} from './generateProofOfDeliveryReportFormatPdf';
import {
  generateSailingConfirmationReportFormatPdf,
  isSailingConfirmationReportFormatCode,
} from './generateSailingConfirmationReportFormatPdf';
import {
  generateQuotationReportFormat1to15FamilyPdf,
  isQuotationReportFormat1to15Code,
  resolveQuotationReportFormat1to15Number,
} from './generateQuotationReportFormat1to15FamilyPdf';
import {
  generateNamedCommercialQuotationFormatsPdf,
  isNamedCommercialQuotationFormatCode,
} from './generateNamedCommercialQuotationFormatsPdf';
import {
  generateWmsFamilyPdf,
  isWmsFamilyPdfCode,
} from './generateWmsFamilyPdf';
import {
  generateFgHblFormat14Pdf,
  isFgHblFormat14Code as isFgHblFormat14DedicatedCode,
} from './generateFgHblFormat14Pdf';
import {
  generateFgHblFormat1Pdf,
  isFgHblFormat1Code as isFgHblFormat1DedicatedCode,
} from './generateFgHblFormat1Pdf';
import {
  generateHblCmaCgmShippingInstructionsPdf,
  isHblCmaCgmShippingInstructionsCode,
} from './generateHblCmaCgmShippingInstructionsPdf';
import {
  generateHblSeaWaybillPdf,
  isHblSeaWaybillCode,
} from './generateHblSeaWaybillPdf';
import {
  generateHblKingfisherWingsPdf,
  isHblKingfisherWingsCode,
} from './generateHblKingfisherWingsPdf';
import {
  generateHblKingfisherWingsDraft11Pdf,
  isHblKingfisherWingsDraft11Code,
} from './generateHblKingfisherWingsDraft11Pdf';
import {
  generateHawbKingfisherWingsPdf,
  isHawbKingfisherWingsCode,
} from './generateHawbKingfisherWingsPdf';
import {
  generateHblDraftFormat147FamilyPdf,
  isHblDraft147FamilyCode,
  resolveHblDraft147FamilyVariant,
} from './generateHblDraftFormat147FamilyPdf';
import {
  generateHblDraftFormat151FamilyPdf,
  isHblDraft151FamilyCode,
  resolveHblDraft151FamilyVariant,
} from './generateHblDraftFormat151FamilyPdf';
import {
  generateHblDraftFormat245FamilyPdf,
  isHblDraft245FamilyCode,
  resolveHblDraft245FamilyVariant,
} from './generateHblDraftFormat245FamilyPdf';
import {
  generateHblDraftFormat678FamilyPdf,
  isHblDraft678FamilyCode,
  resolveHblDraft678FamilyVariant,
} from './generateHblDraftFormat678FamilyPdf';
import {
  generateHblDraftFormat912FamilyPdf,
  isHblDraft912FamilyCode,
  resolveHblDraft912FamilyVariant,
} from './generateHblDraftFormat912FamilyPdf';
import {
  generateHblDraftFormat1315FamilyPdf,
  isHblDraft1315FamilyCode,
  resolveHblDraft1315FamilyVariant,
} from './generateHblDraftFormat1315FamilyPdf';
import {
  generateHblDraftFormat1618FamilyPdf,
  isHblDraft1618FamilyCode,
  resolveHblDraft1618FamilyVariant,
} from './generateHblDraftFormat1618FamilyPdf';
import {
  generateHblDraftFormat1920JasperOriginalFamilyPdf,
  isHblDraft1920JasperOriginalFamilyCode,
  resolveHblDraft1920JasperOriginalVariant,
} from './generateHblDraftFormat1920JasperOriginalFamilyPdf';
import {
  generateShipmentStatusConfirmationReportFormatPdf,
  isShipmentStatusConfirmationReportFormatCode,
} from './generateShipmentStatusConfirmationReportFormatPdf';
import {
  generateShippingInstructionReportFormatPdf,
  isShippingInstructionReportFormatCode,
} from './generateShippingInstructionReportFormatPdf';
import {
  generateStuffingReportFamilyPdf,
  isStuffingReportFamilyCode,
  resolveStuffingReportVariant,
} from './generateStuffingReportFamilyPdf';
import {
  generateSurrenderedLetterReportFormatPdf,
  isSurrenderedLetterReportFormatCode,
} from './generateSurrenderedLetterReportFormatPdf';
import {
  generateTerminalDepartureReportTdrPdf,
  isTerminalDepartureReportTdrCode,
} from './generateTerminalDepartureReportTdrPdf';
import {
  generateTruckCargoPickupRequestReportFormatPdf,
  isTruckCargoPickupRequestReportFormatCode,
} from './generateTruckCargoPickupRequestReportFormatPdf';
import {
  generateCargoReceiptNoteForExportCfsPdf,
  isCargoReceiptNoteForExportCfsCode,
} from './generateCargoReceiptNoteForExportCfsPdf';
import {
  generateShipmentProfitAndLossReportFormatPdf,
  isShipmentProfitAndLossReportFormatCode,
} from './generateShipmentProfitAndLossReportFormatPdf';
import {
  generateRiderSheetExportManifestPdf,
  isRiderSheetExportManifestCode,
} from './generateRiderSheetExportManifestPdf';
import {
  generateJobHousesRecordListPdf,
  isJobHousesRecordListCode,
} from './generateJobHousesRecordListPdf';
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
  generateDeliveryOrderFormat1Pdf,
  isDeliveryOrderFormat1Code,
} from './generateDeliveryOrderFormat1Pdf';
import {
  generateDeliveryOrderFormat17Pdf,
  isDeliveryOrderFormat17Code,
} from './generateDeliveryOrderFormat17Pdf';
import {
  generateDeliveryOrderFormat18Pdf,
  isDeliveryOrderFormat18Code,
} from './generateDeliveryOrderFormat18Pdf';
import {
  generateDeliveryOrderReportFormatSeaBatchPdf,
  isDeliveryOrderReportFormatSeaBatchCode,
} from './generateDeliveryOrderReportFormatSeaBatchPdf';
import {
  generateDeliveryOrderFormat16HousePdf,
  isDeliveryOrderFormat16HouseCode,
} from './generateDeliveryOrderFormat16HousePdf';
import {
  generateFgDeliveryOrderAbuDhabiPdf,
  isFgDeliveryOrderAbuDhabiCode,
} from './generateFgDeliveryOrderAbuDhabiPdf';
import {
  generateFgDeliveryOrderAirFormat1Pdf,
  isFgDeliveryOrderAirFormat1Code,
} from './generateFgDeliveryOrderAirFormat1Pdf';
import {
  generateFgDeliveryOrderAirFormat2Pdf,
  isFgDeliveryOrderAirFormat2Code,
} from './generateFgDeliveryOrderAirFormat2Pdf';
import {
  generateFgDeliveryOrderAirUsaPdf,
  isFgDeliveryOrderAirUsaCode,
} from './generateFgDeliveryOrderAirUsaPdf';
import {
  generateFgDeliveryOrderForTruckerPdf,
  isFgDeliveryOrderForTruckerCode,
} from './generateFgDeliveryOrderForTruckerPdf';
import {
  generateFgDeliveryOrderFormat8Pdf,
  isFgDeliveryOrderFormat8Code,
} from './generateFgDeliveryOrderFormat8Pdf';
import {
  generateFgDeliveryOrderFormat16Pdf,
  isFgDeliveryOrderFormat16Code,
} from './generateFgDeliveryOrderFormat16Pdf';
import {
  generateFgDeliveryOrderSeaFormat1Pdf,
  generateFgDeliveryOrderSeaFormat3Pdf,
  generateFgDeliveryOrderSeaFormat5Pdf,
  generateFgDeliveryOrderSeaFormat6Pdf,
  generateFgDeliveryOrderSeaFormat7Pdf,
  generateFgDeliveryOrderSeaFormat10Pdf,
  isFgDeliveryOrderSeaFormat1Code,
  isFgDeliveryOrderSeaFormat3Code,
  isFgDeliveryOrderSeaFormat5Code,
  isFgDeliveryOrderSeaFormat6Code,
  isFgDeliveryOrderSeaFormat7Code,
  isFgDeliveryOrderSeaFormat10Code,
} from './generateFgDeliveryOrderSeaFamilyPdf';
import {
  generateFgEDeliveryOrderPdf,
  generateFgEDeliveryOrderSeaFormat1Pdf,
  generateFgExportDeliveryOrderPdf,
  isFgEDeliveryOrderCode,
  isFgEDeliveryOrderSeaFormat1Code,
  isFgExportDeliveryOrderCode,
} from './generateFgEDeliveryOrderFamilyPdf';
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
  generateFgCargoArrivalNoticePdf,
  isFgCargoArrivalNoticeCode,
} from './generateFgCargoArrivalNoticePdf';
import {
  generateExportContainerReleaseOrderFormat1Pdf,
  isExportContainerReleaseOrderFormat1Code,
} from './generateExportContainerReleaseOrderFormat1Pdf';
import {
  generateFgArrivalNoticeFamilyPdf,
  isFgArrivalNoticeFamilyCode,
} from './generateFgArrivalNoticeFamilyPdf';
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
 * Arrival Confirmation / Information (incl. FG) use dedicated pdf-lib faces.
 * Never prefer the html2canvas JSON shell for these codes.
 */
function prefersArrivalHtmlShell(code: string): boolean {
  void code;
  return false;
}

/** @deprecated Use prefersArrivalHtmlShell */
const prefersArrivalConfirmationHtmlShell = prefersArrivalHtmlShell;

/**
 * Append official BL / Airway T&C after a dedicated face when the code maps to
 * a terms kind. Nested classic/sample/pilot paths append themselves — do not
 * wrap those returns with this helper.
 */
async function withOptionalCustomerTerms(
  code: string,
  result: { blob: Blob; preview: InvoiceFormatPreview },
  options: GenerateCatalogLayoutPdfOptions,
): Promise<{ blob: Blob; preview: InvoiceFormatPreview }> {
  const blob = await maybeAppendOfficialCustomerTermsPdf(
    result.blob,
    code,
    options.appendCustomerTerms,
  );
  return { blob, preview: result.preview };
}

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

  // Accounts formats validated against their own Fresa reference. Any other code
  // (Air, Sea, unvalidated Accounts formats) continues to its existing renderer.
  const accountsFace = accountsFaceFor(code);
  if (accountsFace) {
    const blob = await generateAccountsFacePdf(accountsFace, {
      ...data,
      logoUrl: options.logoUrl || data.logoUrl,
    });
    return { blob, preview: enrichmentPreviewMeta(code) };
  }

  // Delivery orders, arrival notices and the pre-printed MAWB measured from their own reference.
  const catalogueFace = catalogueFaceFor(code);
  if (catalogueFace) {
    const blob = await generateCatalogueFacePdf(catalogueFace, { ...data, logoUrl: options.logoUrl || data.logoUrl });
    // Listed by Fresa as a house record list, but the document is an air waybill.
    const termsCode = /^JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1$/i.test(code) ? 'MAWB_DRAFT_REPORT_FORMAT' : code;
    return withOptionalCustomerTerms(termsCode, { blob, preview: enrichmentPreviewMeta(code) }, options);
  }

  // MY REPORTS lists: the Fresa reference is a workbook. Drawn from live records only.
  if (myReportListFor(code)) {
    return { blob: await generateMyReportListPdf(code, data), preview: enrichmentPreviewMeta(code) };
  }
  // MY REPORTS forms: measured from their Fresa reference, filled from the open job or shipment.
  if (isMyReportForm(code)) {
    return { blob: await generateMyReportFormPdf(code, data, data.myReportForms, options.logoUrl || data.logoUrl), preview: enrichmentPreviewMeta(code) };
  }

  // MY REPORTS entries without a reference: their own layout, one document per shipment, live values only.
  const plainLayout = isMyReportPlain(code) ? resolveAnyFormatUiLayout(code) : undefined;
  if (plainLayout) {
    const name = `${plainLayout.name.replace(/\d+$/, '')}${/\d+$/.exec(code.trim())![0]}`;
    const preview: InvoiceFormatPreview = { code: plainLayout.code, formatNumber: plainLayout.formatNumber || 0, name, samplePdfUrl: null, layoutKind: 'generic', paper: plainLayout.paper, orientation: plainLayout.orientation, rtl: plainLayout.rtl, sections: [] };
    return { blob: await generateMyReportPlainPdf({ ...plainLayout, name }, data, data.myReportForms, options.logoUrl || data.logoUrl), preview };
  }

  // Vietnam Invoice has no official Fresa sample. Draw a live pdf-lib face
  // instead of the browser-only layout capture, and do not alias Format-19.
  if (/^LEFTOVER_VIETNAM_INVOICE$/i.test(code)) {
    const blob = await generateVietnamInvoicePdf({
      ...data,
      logoUrl: options.logoUrl || data.logoUrl,
    });
    return { blob, preview: enrichmentPreviewMeta(code) };
  }

  // Credit Note Report Format-1…10: no Fresa sample exists. Uses the Credit Note page's layout.
  if (isCreditNoteReportFormatCode(code)) {
    const blob = await generateCreditNoteReportFormatPdf(data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    const n = Number(code.match(/(\d+)$/)?.[1]);
    return {
      blob,
      preview: { ...enrichmentPreviewMeta(code), formatNumber: n, name: `Credit Note Report Format-${n}` },
    };
  }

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

  // Job Houses Record List: dynamic portrait list (org letterhead + house table).
  if (isJobHousesRecordListCode(code)) {
    const blob = await generateJobHousesRecordListPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 1,
          name: 'Job Houses Record List Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Receipt Note For Export CFS: growing parties + cargo received table.
  if (isCargoReceiptNoteForExportCfsCode(code)) {
    const blob = await generateCargoReceiptNoteForExportCfsPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 7,
          name: 'Cargo Receipt Note For Export CFS Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Shipment Profit And Loss (sea): growing parties + cargo + P&L charge table.
  if (isShipmentProfitAndLossReportFormatCode(code)) {
    const blob = await generateShipmentProfitAndLossReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 19,
          name: 'Shipment Profit And Loss Report Format',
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

  // Arrival Confirmation Format-1 / Report Format + Arrival Information:
  // dedicated pdf-lib faces with growing wrap cells (never the html2canvas
  // JSON shell, never the measured pin).
  if (isArrivalConfirmationFamilyCode(code)) {
    const blob = await generateArrivalConfirmationFamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveArrivalConfirmationFamilyVariant(code);
      return {
        blob,
        preview: {
          code,
          formatNumber: variant === 'format1' ? 13 : variant === 'information' ? 14 : 11,
          name:
            variant === 'format1'
              ? 'Arrival Confirmation Format-1'
              : variant === 'information'
                ? 'Arrival Information'
                : 'Arrival Confirmation Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Arrival Information: navy title + 2×2 parties + Booking No meta + cargo.
  if (isFgArrivalInformationCode(code)) {
    const blob = await generateFgArrivalInformationPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 15,
          name: 'FG Arrival Information',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Consignment Delivery Note (+ Format-1): growing shipper/consignee/cargo + clauses.
  if (isFgConsignmentDeliveryNoteFamilyCode(code)) {
    const blob = await generateFgConsignmentDeliveryNoteFamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveFgConsignmentDeliveryNoteVariant(code);
      return {
        blob,
        preview: {
          code,
          formatNumber: variant === 'format1' ? 10 : 9,
          name:
            variant === 'format1'
              ? 'FG Consignment Delivery Note Format-1'
              : 'FG Consignment Delivery Note',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery NOC Letter: confirmation band + growing parties/meta (pin 1320).
  if (isFgDeliveryNocLetterCode(code)) {
    const blob = await generateFgDeliveryNocLetterPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 11,
          name: 'FG Delivery NOC Letter',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Note: Date/Job/M/S + growing cargo + acknowledgement (pin 1276).
  if (isFgDeliveryNoteCode(code)) {
    const blob = await generateFgDeliveryNotePdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 6,
          name: 'FG Delivery Note',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Note Format-1 + Format UK: growing parties/cargo (pins 1337/1305).
  if (isFgDeliveryNoteFormatFamilyCode(code)) {
    const blob = await generateFgDeliveryNoteFormatFamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveFgDeliveryNoteFormatVariant(code);
      return {
        blob,
        preview: {
          code,
          formatNumber: variant === 'uk' ? 8 : 7,
          name:
            variant === 'uk' ? 'FG Delivery Note Format UK' : 'FG Delivery Note Format-1',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Notice Of Delivery: Shipper/Consignee/Notify + growing cargo (pin 905).
  if (isFgNoticeOfDeliveryCode(code)) {
    const blob = await generateFgNoticeOfDeliveryPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 38,
          name: 'FG Notice Of Delivery',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Cargo Manifest Report Format (base only, landscape): org letterhead, meta
  // grid, orange-header cargo table with growing cells + page breaks.
  if (isCargoManifestReportFormatBaseCode(code)) {
    const blob = await generateCargoManifestReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 1,
          name: 'Cargo Manifest Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'landscape',
          sections: [],
        },
      };
    }
  }

  // Carting Confirmation Report Format: Shipper|Consignee, meta grid, Routing
  // Details + Actual Container tables with growing cells.
  if (isCartingConfirmationReportFormatCode(code)) {
    const blob = await generateCartingConfirmationReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 22,
          name: 'Carting Confirmation Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Consol IGM Filling Letter Jasper: customs letter with growing consignee
  // table (skips html2canvas / measured shred).
  if (isConsolIgmFillingLetterJasperCode(code)) {
    const blob = await generateConsolIgmFillingLetterJasperPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 12,
          name: 'Consol IGM Filling Letter Jasper Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Container Movement Facilitation Cell Note: full (never shredded) title
  // band + nine-column table whose consignee address grows.
  if (isContainerMovementFacilitationCellNoteCode(code)) {
    const blob = await generateContainerMovementFacilitationCellNotePdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 13,
          name: 'Container Movement Facilitation Cell Note Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Container VGM Form: Sr.No | Details | Particulars (rows 1*–16), no
  // company branding, signature & seal block.
  if (isContainerVgmFormCode(code)) {
    const blob = await generateContainerVgmFormPdf(code, data);
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 23,
          name: 'Container VGM Form Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Delivery Confirmation OSA (and catalogue-hidden RPM REF 733): growing
  // party/meta blocks — never the shredded measured pin.
  if (isDeliveryConfirmationOsaCode(code)) {
    const blob = await generateDeliveryConfirmationOsaPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 2,
          name: 'Delivery Confirmation OSA Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Delivery Confirmation Report Format: Client|Notify + Dear Sir letter
  // (skips shredded measured / html2canvas path).
  if (isDeliveryConfirmationReportFormatCode(code)) {
    const blob = await generateDeliveryConfirmationReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 1,
          name: 'Delivery Confirmation Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Exchange Letter To Carrier Agent: blue EXCHANGE LETTER band + DO request letter.
  if (isExchangeLetterToCarrierAgentCode(code)) {
    const blob = await generateExchangeLetterToCarrierAgentPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 14,
          name: 'Exchange Letter To Carrier Agent Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FCR Document: Forwarders Cargo Receipt with growing party/cargo cells.
  if (isFcrDocumentReportFormatCode(code)) {
    const blob = await generateFcrDocumentReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 25,
          name: 'FCR Document Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Import Security Filling Jasper AMS: ISF (10+2) form with growing parties/cargo.
  if (isImportSecurityFillingJasperAmsCode(code)) {
    const blob = await generateImportSecurityFillingJasperAmsPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 26,
          name: 'Import Security Filling Jasper AMS Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Import Tally Sheet: meta grid + growing BL/marks/remarks table.
  if (isImportTallySheetReportFormatCode(code)) {
    const blob = await generateImportTallySheetReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 16,
          name: 'Import Tally Sheet Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // ISF Filing Document (+ Format-1): ISF (10+2) form with growing parties/cargo.
  if (isIsfFilingDocumentFamilyCode(code)) {
    const blob = await generateIsfFilingDocumentFamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveIsfFilingDocumentVariant(code);
      return {
        blob,
        preview: {
          code,
          formatNumber: variant === 'format1' ? 271 : 27,
          name:
            variant === 'format1'
              ? 'ISF Filing Document Report Format 1'
              : 'ISF Filing Document Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Letter Of Guarantee: indemnity letter + growing cargo description.
  if (isLetterOfGuaranteeReportFormatCode(code)) {
    const blob = await generateLetterOfGuaranteeReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 17,
          name: 'Letter Of Guarantee Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Pickup Confirmation: Shipper|Consignee + routing + wrapping container desc.
  if (isPickupConfirmationReportFormatCode(code)) {
    const blob = await generatePickupConfirmationReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 29,
          name: 'Pickup Confirmation Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Prealert USA Jasper: PRE ALERT form with growing parties/commodity.
  if (isPrealertUsaJasperReportFormatCode(code)) {
    const blob = await generatePrealertUsaJasperReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 31,
          name: 'Prealert USA Jasper Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Quotation Formats 1–15: distinct dedicated faces — growing cells, no truncate.
  if (isQuotationReportFormat1to15Code(code)) {
    const blob = await generateQuotationReportFormat1to15FamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const n = resolveQuotationReportFormat1to15Number(code) ?? 1;
      return {
        blob,
        preview: {
          code,
          formatNumber: n,
          name: `Quotation Report Format-${n}`,
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FCL / Air / Air+Airline / Quotation flow layout — growing commercial quotes.
  if (isNamedCommercialQuotationFormatCode(code)) {
    const blob = await generateNamedCommercialQuotationFormatsPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const names: Record<string, string> = {
        FCL_QUOTATION_REPORT_FORMAT: 'FCL Quotation Report Format',
        AIR_QUOTATION_REPORT_FORMAT: 'Air Quotation Report Format',
        AIR_QUOTATION_WITH_AIRLINE_REPORT_FORMAT: 'Air Quotation With Airline Report Format',
        QUOTATION_FLOW_1: 'Quotation (flow layout)',
      };
      return {
        blob,
        preview: {
          code,
          formatNumber: 0,
          name: names[code.trim().toUpperCase()] || code,
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // WMS – ASN / Stock / GRN / GDO: unique dedicated faces, growing cells.
  if (isWmsFamilyPdfCode(code)) {
    const blob = await generateWmsFamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 0,
          name: code.replace(/_/g, ' '),
          samplePdfUrl: null,
          layoutKind: 'warehouse',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Proof Of Delivery: Client|Notify + growing cargo description (pin + RPM aliases).
  if (isProofOfDeliveryReportFormatCode(code)) {
    const blob = await generateProofOfDeliveryReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 39,
          name: 'Proof Of Delivery Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Sailing Confirmation: title band + growing meta + wrapping sailing letter.
  if (isSailingConfirmationReportFormatCode(code)) {
    const blob = await generateSailingConfirmationReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 12,
          name: 'Sailing Confirmation Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Kingfisher Wings house Bill of Lading — dedicated A4 face (top of HBL catalogue).
  if (isHblKingfisherWingsCode(code)) {
    const blob = await generateHblKingfisherWingsPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 0,
          name: 'HBL Kingfisher Wings',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          appendCustomerTerms: false,
          sections: [],
        },
      };
    }
  }

  // Kingfisher Wings Draft 1.1 house Bill of Lading — listed under HBL Kingfisher Wings.
  if (isHblKingfisherWingsDraft11Code(code)) {
    const blob = await generateHblKingfisherWingsDraft11Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 0,
          name: 'HBL Kingfisher Wings Draft 1.1',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          appendCustomerTerms: false,
          sections: [],
        },
      };
    }
  }

  // Kingfisher Wings house Air Waybill — dedicated A4 face, no terms page.
  if (isHawbKingfisherWingsCode(code)) {
    const blob = await generateHawbKingfisherWingsPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 0,
          name: 'AWB Kingfisher Wings',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          appendCustomerTerms: false,
          sections: [],
        },
      };
    }
  }

  // HBL Shipping Instructions — dedicated A4 face (top of HBL catalogue).
  if (isHblCmaCgmShippingInstructionsCode(code)) {
    const blob = await generateHblCmaCgmShippingInstructionsPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 0,
          name: 'HBL Shipping Instructions',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // HBL Sea Waybill (non-negotiable) — TP-251218 page 1; under Shipping Instructions.
  if (isHblSeaWaybillCode(code)) {
    const blob = await generateHblSeaWaybillPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 1,
          name: 'HBL Sea Waybill',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // HBL Draft Jasper 1 (FG_HBL_FORMAT_1): ocean BL Shipper/Exporter face with
  // growing cells — skips mismatched HAWB measured pin + html2canvas collapse.
  if (isFgHblFormat1DedicatedCode(code)) {
    const blob = await generateFgHblFormat1Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 2,
          name: 'HBL Draft Jasper 1',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // HBL Draft Jasper 14 (FG_HBL_FORMAT_14): Multimodal Transport Document with
  // growing parties/routing/cargo — skips measured fixed-slot stamps.
  if (isFgHblFormat14DedicatedCode(code)) {
    const blob = await generateFgHblFormat14Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 5,
          name: 'HBL Draft Jasper 14',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // HBL Draft Jasper 147 / 148 / 149: ocean / combined / multimodal BL faces
  // with growing cells — skips measured fixed-slot stamps that truncate.
  if (isHblDraft147FamilyCode(code)) {
    const blob = await generateHblDraftFormat147FamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveHblDraft147FamilyVariant(code);
      const name =
        variant === '147'
          ? 'HBL Draft Jasper 147'
          : variant === '148'
            ? 'HBL Draft Jasper 148'
            : 'HBL Draft Jasper 149';
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 5,
          name,
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // HBL Draft Jasper 151 / 171 / 172: combined / multimodal / combined-transport
  // BL faces with growing cells — skips measured fixed-slot stamps that truncate.
  if (isHblDraft151FamilyCode(code)) {
    const blob = await generateHblDraftFormat151FamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveHblDraft151FamilyVariant(code);
      const name =
        variant === '151'
          ? 'HBL Draft Jasper 151'
          : variant === '171'
            ? 'HBL Draft Jasper 171'
            : 'HBL Draft Jasper 172';
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 5,
          name,
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // HBL Draft Report Format 2 / 4 / 5: Multimodal Transport Document faces
  // with growing cells — skips measured fixed-slot stamps that truncate.
  if (isHblDraft245FamilyCode(code)) {
    const blob = await generateHblDraftFormat245FamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveHblDraft245FamilyVariant(code);
      const name =
        variant === '2'
          ? 'HBL Draft Report Format 2'
          : variant === '4'
            ? 'HBL Draft Report Format 4'
            : 'HBL Draft Report Format 5';
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 5,
          name,
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // HBL Draft Report Format 6 / 7 / 8: Jasper BL / Ocean BL / Multimodal MTD
  // with growing cells — skips measured fixed-slot stamps that truncate.
  if (isHblDraft678FamilyCode(code)) {
    const blob = await generateHblDraftFormat678FamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveHblDraft678FamilyVariant(code);
      const name =
        variant === '6'
          ? 'HBL Draft Report Format 6'
          : variant === '7'
            ? 'HBL Draft Report Format 7'
            : 'HBL Draft Report Format 8';
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 5,
          name,
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // HBL Draft Report Format 9 / 10 / 11 / 12: US combined / MTD / MT BL / ocean
  // with growing cells — skips measured fixed-slot stamps that truncate.
  if (isHblDraft912FamilyCode(code)) {
    const blob = await generateHblDraftFormat912FamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveHblDraft912FamilyVariant(code);
      const name =
        variant === '9'
          ? 'HBL Draft Report Format 9'
          : variant === '10'
            ? 'HBL Draft Report Format 10'
            : variant === '11'
              ? 'HBL Draft Report Format 11'
              : 'HBL Draft Report Format 12';
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 5,
          name,
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // HBL Draft Report Format 13 / 14 / 15: MTD faces with growing cells —
  // distinct from FG_HBL_FORMAT_14 / Jasper 14; skips measured stamps.
  if (isHblDraft1315FamilyCode(code)) {
    const blob = await generateHblDraftFormat1315FamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveHblDraft1315FamilyVariant(code);
      const name =
        variant === '13'
          ? 'HBL Draft Report Format 13'
          : variant === '14'
            ? 'HBL Draft Report Format 14'
            : 'HBL Draft Report Format 15';
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 5,
          name,
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // HBL Draft Report Format 16 / 17 / 18: MTD / ocean BL / CTBL faces —
  // growing cells; skips measured stamps.
  if (isHblDraft1618FamilyCode(code)) {
    const blob = await generateHblDraftFormat1618FamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveHblDraft1618FamilyVariant(code);
      const name =
        variant === '16'
          ? 'HBL Draft Report Format 16'
          : variant === '17'
            ? 'HBL Draft Report Format 17'
            : 'HBL Draft Report Format 18';
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 5,
          name,
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // HBL Draft 19 / 20 / Jasper + Original 33 / Original Jasper 87 —
  // dedicated growing cells (Jasper beats pilot / referenceAccurate path).
  if (isHblDraft1920JasperOriginalFamilyCode(code)) {
    const blob = await generateHblDraftFormat1920JasperOriginalFamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const variant = resolveHblDraft1920JasperOriginalVariant(code);
      const name =
        variant === '19'
          ? 'HBL Draft Report Format 19'
          : variant === '20'
            ? 'HBL Draft Report Format 20'
            : variant === 'jasper'
              ? 'HBL Draft Report Format Jasper'
              : variant === '33'
                ? 'HBL Original Format 33'
                : 'HBL Original Jasper Format 87';
      return withOptionalCustomerTerms(code, {
        blob,
        preview: {
          code,
          formatNumber: 5,
          name,
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      }, options);
    }
  }

  // Shipment Status Confirmation: status letter + growing parties/containers.
  if (isShipmentStatusConfirmationReportFormatCode(code)) {
    const blob = await generateShipmentStatusConfirmationReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 20,
          name: 'Shipment Status Confirmation Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Shipping Instruction: parties + meta + container table + full Note wrap.
  if (isShippingInstructionReportFormatCode(code)) {
    const blob = await generateShippingInstructionReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 32,
          name: 'Shipping Instruction Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Stuffing Report (+ Jasper): growing house/commodity rows; Jasper landscape.
  if (isStuffingReportFamilyCode(code)) {
    const variant = resolveStuffingReportVariant(code);
    const blob = await generateStuffingReportFamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: variant === 'jasper' ? 34 : 33,
          name:
            variant === 'jasper'
              ? 'Stuffing Report Jasper Report Format'
              : 'Stuffing Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: variant === 'jasper' ? 'landscape' : 'portrait',
          sections: [],
        },
      };
    }
  }

  // Surrendered Letter: SURRENDER NOTICE + growing parties/terms.
  if (isSurrenderedLetterReportFormatCode(code)) {
    const blob = await generateSurrenderedLetterReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 35,
          name: 'Surrendered Letter Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Terminal Departure Report (TDR): landscape container departure face.
  if (isTerminalDepartureReportTdrCode(code)) {
    const blob = await generateTerminalDepartureReportTdrPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 36,
          name: 'Terminal Departure Report (TDR) Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'landscape',
          sections: [],
        },
      };
    }
  }

  // Truck Cargo Pickup Request: landscape parties + container + house tables.
  if (isTruckCargoPickupRequestReportFormatCode(code)) {
    const blob = await generateTruckCargoPickupRequestReportFormatPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 21,
          name: 'Truck Cargo Pickup Request Report Format',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'landscape',
          sections: [],
        },
      };
    }
  }

  // FG Arrival Notice family (base/399, Format-2/593, Format-3/893, Without
  // Charges/633): org letterhead + dynamic wrap + KingFisher footer.
  if (isFgArrivalNoticeFamilyCode(code)) {
    const blob = await generateFgArrivalNoticeFamilyPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 16,
          name: 'FG Arrival Notice',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Export Container Release Order Format-1 / rpm_ref_553: org letterhead +
  // CRO body + Printed By/Date/KingFisher footer (skips measured blank chrome).
  if (isExportContainerReleaseOrderFormat1Code(code)) {
    const blob = await generateExportContainerReleaseOrderFormat1Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 22,
          name: 'Export Container Release Order Format-1',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Cargo Arrival Notice (rpm_ref_233): ARRIVAL NOTICE title, left parties +
  // right meta, goods + charges with growing wrap cells.
  if (isFgCargoArrivalNoticeCode(code)) {
    const blob = await generateFgCargoArrivalNoticePdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 21,
          name: 'FG Cargo Arrival Notice',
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

  // Delivery Order Format-17: cyan title, Client|Deliver To, Consignee|Shipper,
  // 9-col cargo + truck panels, colorful footer (skips shredded measured/html2canvas).
  if (isDeliveryOrderFormat17Code(code)) {
    const blob = await generateDeliveryOrderFormat17Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 17,
          name: 'Delivery Order Report Format-17',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Delivery Order Format-18: title underline, Pickup|Deliver To, Shipper|Consignee,
  // 9-col cargo (Vol.Weight) with growing wrap (skips description spill / measured).
  if (isDeliveryOrderFormat18Code(code)) {
    const blob = await generateDeliveryOrderFormat18Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 18,
          name: 'Delivery Order Report Format-18',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Delivery Order Report Format-3 / 8 (FG SEA) / 9 / 10 / 13 / 14:
  // dedicated PdfFlow faces — unique title/badge/band; growing wrap (no truncate).
  if (isDeliveryOrderReportFormatSeaBatchCode(code)) {
    const blob = await generateDeliveryOrderReportFormatSeaBatchPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      const formatNumber = Number(code.match(/FORMAT_(\d+)/i)?.[1] || 0) || undefined;
      return {
        blob,
        preview: {
          code,
          formatNumber,
          name:
            code === 'DELIVERY_ORDER_REPORT_FORMAT_8'
              ? 'Delivery Order Report Format-8 (FG SEA)'
              : `Delivery Order Report Format-${formatNumber ?? ''}`.replace(/-$/, ''),
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Delivery Order Report Format-16 (House): House B/L title, growing wrap cargo
  // (skips measured/html2canvas truncate; distinct from FG Format-16).
  if (isDeliveryOrderFormat16HouseCode(code)) {
    const blob = await generateDeliveryOrderFormat16HousePdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 16,
          name: 'Delivery Order Report Format-16 (House)',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order Abu Dhabi: To/Consignee + D/O meta, 8-col cargo with Seal,
  // Dear Sir letter + terms + authorised signatory (skips measured truncate).
  if (isFgDeliveryOrderAbuDhabiCode(code)) {
    const blob = await generateFgDeliveryOrderAbuDhabiPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 13,
          name: 'FG Delivery Order Abu Dhabi',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order Air Format-1: TO THE MANAGER letter + 3-col cargo wrap.
  if (isFgDeliveryOrderAirFormat1Code(code)) {
    const blob = await generateFgDeliveryOrderAirFormat1Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 15,
          name: 'FG Delivery Order Air Format-1',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order Air Format-2: stacked DESCRIPTION OF GOODS + release letter.
  if (isFgDeliveryOrderAirFormat2Code(code)) {
    const blob = await generateFgDeliveryOrderAirFormat2Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 16,
          name: 'FG Delivery Order Air Format-2',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order Air USA: TO + Pick Up|Deliver To + 5-col cargo (2 pages).
  if (isFgDeliveryOrderAirUsaCode(code)) {
    const blob = await generateFgDeliveryOrderAirUsaPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 33,
          name: 'FG Delivery Order Air USA',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order For Trucker: TRUCKER'S WORK ORDER face.
  if (isFgDeliveryOrderForTruckerCode(code)) {
    const blob = await generateFgDeliveryOrderForTruckerPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 34,
          name: 'FG Delivery Order For Trucker',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order Format-8: DELIVERY ORDER / GATE PASS face.
  if (isFgDeliveryOrderFormat8Code(code)) {
    const blob = await generateFgDeliveryOrderFormat8Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 24,
          name: 'FG Delivery Order Format-8',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order Format-16: Delivery Note grid face (dynamic wrap).
  if (isFgDeliveryOrderFormat16Code(code)) {
    const blob = await generateFgDeliveryOrderFormat16Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 29,
          name: 'FG Delivery Order Format-16',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Export Delivery Order.
  if (isFgExportDeliveryOrderCode(code)) {
    const blob = await generateFgExportDeliveryOrderPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 37,
          name: 'FG Export Delivery Order',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG E-Delivery Order SEA Format-1.
  if (isFgEDeliveryOrderSeaFormat1Code(code)) {
    const blob = await generateFgEDeliveryOrderSeaFormat1Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 36,
          name: 'FG E-Delivery Order SEA Format-1',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG E-Delivery Order.
  if (isFgEDeliveryOrderCode(code)) {
    const blob = await generateFgEDeliveryOrderPdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 35,
          name: 'FG E-Delivery Order',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order SEA Format-10 (same face as Format-3).
  if (isFgDeliveryOrderSeaFormat10Code(code)) {
    const blob = await generateFgDeliveryOrderSeaFormat10Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 10,
          name: 'FG Delivery Order SEA Format-10',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order SEA Format-7: Doha customs delivery face.
  if (isFgDeliveryOrderSeaFormat7Code(code)) {
    const blob = await generateFgDeliveryOrderSeaFormat7Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 7,
          name: 'FG Delivery Order SEA Format-7',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order SEA Format-6.
  if (isFgDeliveryOrderSeaFormat6Code(code)) {
    const blob = await generateFgDeliveryOrderSeaFormat6Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 6,
          name: 'FG Delivery Order SEA Format-6',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order SEA Format-5.
  if (isFgDeliveryOrderSeaFormat5Code(code)) {
    const blob = await generateFgDeliveryOrderSeaFormat5Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 5,
          name: 'FG Delivery Order SEA Format-5',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order SEA Format-3.
  if (isFgDeliveryOrderSeaFormat3Code(code)) {
    const blob = await generateFgDeliveryOrderSeaFormat3Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 3,
          name: 'FG Delivery Order SEA Format-3',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // FG Delivery Order SEA Format-1.
  if (isFgDeliveryOrderSeaFormat1Code(code)) {
    const blob = await generateFgDeliveryOrderSeaFormat1Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 1,
          name: 'FG Delivery Order SEA Format-1',
          samplePdfUrl: null,
          layoutKind: 'generic',
          paper: 'A4',
          orientation: 'portrait',
          sections: [],
        },
      };
    }
  }

  // Delivery Order Format-1: navy title, release box, Client|Consignee|Shipper,
  // meta grid + 8-col cargo with growing wrap cells.
  if (isDeliveryOrderFormat1Code(code)) {
    const blob = await generateDeliveryOrderFormat1Pdf(code, data, {
      logoUrl: options.logoUrl || data.logoUrl,
    });
    if (blob) {
      return {
        blob,
        preview: {
          code,
          formatNumber: 1,
          name: 'Delivery Order Report Format-1',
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
    !isCargoArrivalNoticeSeaFormat10Code(code) &&
    !isFgHblFormat1DedicatedCode(code) &&
    !isFgHblFormat14DedicatedCode(code) &&
    !isHblDraft147FamilyCode(code) &&
    !isHblDraft151FamilyCode(code) &&
    !isHblDraft245FamilyCode(code) &&
    !isHblDraft678FamilyCode(code) &&
    !isHblDraft912FamilyCode(code) &&
    !isHblDraft1315FamilyCode(code) &&
    !isHblDraft1618FamilyCode(code) &&
    !isHblDraft1920JasperOriginalFamilyCode(code)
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
      /^INVOICE_REPORT_FORMAT_|^PURCHASE_INVOICE_REPORT_FORMAT_|^PROFORMA_INVOICE_|^LEFTOVER_INVOICE_|^LEFTOVER_PROFORMA_INVOICE_|^LEFTOVER_SIMPLE_INVOICE|^LEFTOVER_STANDARD_|^LEFTOVER_TAX_INVOICE|^LEFTOVER_WAREHOUSE_|^LEFTOVER_LAND_FREIGHT_|^LEFTOVER_OVERSEAS_DEBIT_|^LEFTOVER_SAUDI_TAX_|^FG_INVOICE_|^FG_STANDARD_|^FG_SIMPLE_|^FG_TAX_|^FG_KSA_|^FG_OVERSEAS_|^LAND_FREIGHT_|^SIMPLE_INVOICE_|^STANDARD_INVOICE|^TAX_INVOICE_|^WAREHOUSE_INVOICE_|^SUMMARY_INVOICE_/i.test(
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
      data.billToLines?.length
        ? data.billToLines
        : data.consigneeLines?.length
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
          : isFgHblMagiclogisysCode(code) || /^FG_HBL_FORMAT_10$/i.test(code)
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
                  billToPhone: data.billToPhone,
                  billToEmail: data.billToEmail,
                  billToGstin: data.billToGstin,
                  jobNumber: data.jobNumber,
                  referenceNo: data.referenceNo,
                  bookingNo: data.bookingNo,
                  voyageNo: data.voyageNo,
                  invoiceNumber: data.invoiceNumber,
                  hawbNo: data.hawbNo || (isBlOrAwb ? data.hblNo : undefined),
                  hblNo: data.hblNo,
                  mawbNo: data.mawbNo || data.mblNo,
                  mblNo: data.mblNo || data.mawbNo,
                  pieces: data.pieces,
                  grossWeight: data.grossWeight,
                  chargeableWeight: isInvoiceFamily ? undefined : data.measurement,
                  nature,
                  packagesLine: data.pieces
                    ? `TOTAL : (${data.pieces}) PACKAGES ONLY`
                    : undefined,
                  marks: data.marks || data.handling,
                  containerNo: isInvoiceFamily
                    ? data.containerNo
                    : [data.containerNo, data.sealNo ? `SEAL NO. : ${data.sealNo}` : '']
                        .filter(Boolean)
                        .join(' / ') || data.containerNo,
                  containerType: data.containerType,
                  containersInWords: data.containersInWords,
                  containerRows: data.containerRows,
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
                  pol: data.pol || data.portOfLoading || data.placeOfReceipt,
                  pod: data.pod || data.portOfDischarge || data.placeOfDelivery,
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
    // Official BL T&C becomes page 2: drop pin page-2 stubs / blank backs /
    // conditions sheets. Keep Format-122 annex (live page-2 content).
    const wantsTerms = shouldAppendCustomerTermsPage(code, {
      override:
        typeof options.appendCustomerTerms === 'boolean'
          ? options.appendCustomerTerms
          : undefined,
    });
    const keepAnnexPage2 = /^HBL_DRAFT_REPORT_FORMAT_122$/i.test(code);
    const dropPinBack =
      (resolveCustomerTermsKind(code) === 'bl' && wantsTerms && !keepAnnexPage2) ||
      isHblDraft6 ||
      /^HBL_DRAFT_REPORT_FORMAT_23$/i.test(code);
    const { blob: faceBlob } = await generateOfficialMeasuredPdf(
      code,
      faceData,
      dropPinBack ? { maxPages: 1 } : undefined,
    );
    return withOptionalCustomerTerms(
      code,
      { blob: faceBlob, preview: enrichmentPreviewMeta(code) },
      options,
    );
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
 * Catalogue HBL Draft Report Format-1 … Format-89 (exact numeric series).
 * Job Generate must use the client path (measured / dedicated / classic) with
 * hydrated job data — never the shared sea.hbl_* pack that ignores FE hydrate.
 * Does not match Jasper 100+ codes (e.g. FORMAT_147).
 */
export function isHblDraftReportFormat1to89Code(code: string): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_([1-9]|[1-8][0-9]|89)$/i.test(String(code || '').trim());
}

/**
 * Any HBL catalogue / leftover / FG HBL face — Job Generate must bind job data
 * via the client path (never shared sea.hbl_* pack).
 */
export function isHblCatalogFormatCode(code: string): boolean {
  const needle = String(code || '').trim().toUpperCase();
  if (!needle) return false;
  if (isHblDraftReportFormat1to89Code(needle)) return true;
  if (/^HBL_DRAFT_REPORT_FORMAT(_|$)/i.test(needle)) return true;
  if (/^HBL_ORIGINAL/i.test(needle)) return true;
  if (/^HBL_CMA_CGM_/i.test(needle)) return true;
  if (/^HBL_SEA_WAYBILL$/i.test(needle)) return true;
  if (/^HBL_KINGFISHER_WINGS$/i.test(needle)) return true;
  if (/^HBL_KINGFISHER_WINGS_DRAFT_1_1$/i.test(needle)) return true;
  if (/^FG_HBL_/i.test(needle)) return true;
  if (/^LEFTOVER_HBL_/i.test(needle)) return true;
  if (/HBL_DRAFT.*JASPER/i.test(needle)) return true;
  return false;
}

/**
 * SEA FREIGHT catalogue column (`family: sea_docs` on the Fresa registry).
 * Job Generate must use client PDF (measured / dedicated / classic) so
 * `resolveCatalogContextPdfData` hydrate fills the face — shared sea.* packs
 * ignore FE job data and clip/truncate labels. Does not change face layouts.
 */
export function isSeaFreightCatalogCode(code: string): boolean {
  const needle = String(code || '').trim();
  if (!needle) return false;
  if (isHblCatalogFormatCode(needle)) return true;
  const meta = getRegistryByCode(needle);
  if (meta?.family === 'sea_docs') return true;
  // Unregistered sea-facing aliases still seen from job Reports pickers.
  return /^(HBL_|FG_HBL_|LEFTOVER_HBL_|FG_PROOF_|ARRIVAL_NOTICE|CARGO_ARRIVAL|SEA_ARRIVAL|DELIVERY_ORDER|FG_DELIVERY|FG_E_DELIVERY|FG_EXPORT_DELIVERY|FG_CONSIGNMENT|CARGO_MANIFEST|STUFFING_|SURRENDERED_|TERMINAL_DEPARTURE|TRUCK_CARGO|SHIPPING_INSTRUCTION|SHIPMENT_STATUS|SAILING_CONFIRMATION|PROOF_OF_DELIVERY|CARTING_|CONTAINER_|FCR_|EXCHANGE_LETTER|JOB_HOUSES|SHIPMENT_PROFIT|CARGO_RECEIPT|PREALERT_|ISF_|IMPORT_TALLY|IMPORT_SECURITY|LETTER_OF_GUARANTEE|PICKUP_CONFIRMATION|BOOKING_CONFIRMATION)/i.test(
    needle,
  );
}

/**
 * Dedicated pdf-lib faces that must win over a shared backend pack
 * (e.g. sea.arrival_notice). Packs clip titles/labels and collapse formats.
 */
export function prefersDedicatedClientPdfOverPack(code: string): boolean {
  // Invoice Formats: client PDF + job/invoice hydrate (measured pins / aliases).
  if (
    /^(INVOICE_REPORT_FORMAT_|PURCHASE_INVOICE_|PROFORMA_INVOICE_|LEFTOVER_INVOICE_|LEFTOVER_PROFORMA_INVOICE_|LEFTOVER_SIMPLE_INVOICE|LEFTOVER_STANDARD_|LEFTOVER_TAX_INVOICE|LEFTOVER_WAREHOUSE_|LEFTOVER_LAND_FREIGHT_|LEFTOVER_OVERSEAS_DEBIT_|LEFTOVER_SAUDI_TAX_|LEFTOVER_VIETNAM_INVOICE|FG_INVOICE_|FG_STANDARD_|FG_SIMPLE_|FG_TAX_|FG_KSA_|FG_OVERSEAS_|LAND_FREIGHT_|SIMPLE_INVOICE_|STANDARD_INVOICE|TAX_INVOICE_|WAREHOUSE_INVOICE_|SUMMARY_INVOICE_|OUTSTANDING_LETTER_REPORT_FORMAT_5)/i.test(
      code,
    )
  ) {
    return true;
  }
  // Accounts face read from a workbook reference: it has no measured pin to say so.
  if (/^BANK_CASH_BOOK_SUMMARY_LIST_REPORT_FORMAT$/i.test(code)) return true;
  if (myReportListFor(code) || isMyReportForm(code) || isMyReportPlain(code)) return true;
  if (catalogueFaceFor(code)) return true;
  // All HBL faces: client PDF + job hydrate (do not change faces).
  if (isHblCatalogFormatCode(code)) return true;
  // Entire SEA FREIGHT column: client PDF + job hydrate (do not change faces).
  if (isSeaFreightCatalogCode(code)) return true;
  // All HBL Draft formats 1–89: client PDF + job hydrate (do not change faces).
  if (isHblDraftReportFormat1to89Code(code)) return true;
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
  if (isHawbOfficialNativeCode(code)) return true;
  if (isHawbKingfisherWingsCode(code)) return true;
  if (isDeliveryOrderFormat1Code(code)) return true;
  if (isDeliveryOrderFormat17Code(code)) return true;
  if (isDeliveryOrderFormat18Code(code)) return true;
  if (isDeliveryOrderReportFormatSeaBatchCode(code)) return true;
  if (isDeliveryOrderFormat16HouseCode(code)) return true;
  if (isFgDeliveryOrderAbuDhabiCode(code)) return true;
  if (isFgDeliveryOrderAirFormat1Code(code)) return true;
  if (isFgDeliveryOrderAirFormat2Code(code)) return true;
  if (isFgDeliveryOrderAirUsaCode(code)) return true;
  if (isFgDeliveryOrderForTruckerCode(code)) return true;
  if (isFgDeliveryOrderFormat8Code(code)) return true;
  if (isFgDeliveryOrderFormat16Code(code)) return true;
  if (isFgExportDeliveryOrderCode(code)) return true;
  if (isFgEDeliveryOrderSeaFormat1Code(code)) return true;
  if (isFgEDeliveryOrderCode(code)) return true;
  if (isFgDeliveryOrderSeaFormat10Code(code)) return true;
  if (isFgDeliveryOrderSeaFormat7Code(code)) return true;
  if (isFgDeliveryOrderSeaFormat6Code(code)) return true;
  if (isFgDeliveryOrderSeaFormat5Code(code)) return true;
  if (isFgDeliveryOrderSeaFormat3Code(code)) return true;
  if (isFgDeliveryOrderSeaFormat1Code(code)) return true;
  if (isDeliveryOrderFormat15Code(code)) return true;
  if (isFgArrivalNoticeFamilyCode(code)) return true;
  if (isArrivalConfirmationFamilyCode(code)) return true;
  if (isFgArrivalInformationCode(code)) return true;
  if (isFgConsignmentDeliveryNoteFamilyCode(code)) return true;
  if (isFgDeliveryNocLetterCode(code)) return true;
  if (isFgDeliveryNoteCode(code)) return true;
  if (isFgDeliveryNoteFormatFamilyCode(code)) return true;
  if (isFgNoticeOfDeliveryCode(code)) return true;
  if (isCargoManifestReportFormatBaseCode(code)) return true;
  if (isCartingConfirmationReportFormatCode(code)) return true;
  if (isConsolIgmFillingLetterJasperCode(code)) return true;
  if (isContainerMovementFacilitationCellNoteCode(code)) return true;
  if (isContainerVgmFormCode(code)) return true;
  if (isDeliveryConfirmationOsaCode(code)) return true;
  if (isDeliveryConfirmationReportFormatCode(code)) return true;
  if (isExchangeLetterToCarrierAgentCode(code)) return true;
  if (isFcrDocumentReportFormatCode(code)) return true;
  if (isImportSecurityFillingJasperAmsCode(code)) return true;
  if (isImportTallySheetReportFormatCode(code)) return true;
  if (isIsfFilingDocumentFamilyCode(code)) return true;
  if (isLetterOfGuaranteeReportFormatCode(code)) return true;
  if (isPickupConfirmationReportFormatCode(code)) return true;
  if (isPrealertUsaJasperReportFormatCode(code)) return true;
  if (isQuotationReportFormat1to15Code(code)) return true;
  if (isNamedCommercialQuotationFormatCode(code)) return true;
  if (isWmsFamilyPdfCode(code)) return true;
  if (isProofOfDeliveryReportFormatCode(code)) return true;
  if (isSailingConfirmationReportFormatCode(code)) return true;
  if (isHblCmaCgmShippingInstructionsCode(code)) return true;
  if (isHblSeaWaybillCode(code)) return true;
  if (isHblKingfisherWingsCode(code)) return true;
  if (isHblKingfisherWingsDraft11Code(code)) return true;
  if (isHawbKingfisherWingsCode(code)) return true;
  if (isFgHblFormat1DedicatedCode(code)) return true;
  if (isFgHblFormat14DedicatedCode(code)) return true;
  if (isHblDraft147FamilyCode(code)) return true;
  if (isHblDraft151FamilyCode(code)) return true;
  if (isHblDraft245FamilyCode(code)) return true;
  if (isHblDraft678FamilyCode(code)) return true;
  if (isHblDraft912FamilyCode(code)) return true;
  if (isHblDraft1315FamilyCode(code)) return true;
  if (isHblDraft1618FamilyCode(code)) return true;
  if (isHblDraft1920JasperOriginalFamilyCode(code)) return true;
  if (isShipmentStatusConfirmationReportFormatCode(code)) return true;
  if (isShippingInstructionReportFormatCode(code)) return true;
  if (isStuffingReportFamilyCode(code)) return true;
  if (isSurrenderedLetterReportFormatCode(code)) return true;
  if (isTerminalDepartureReportTdrCode(code)) return true;
  if (isTruckCargoPickupRequestReportFormatCode(code)) return true;
  if (isExportContainerReleaseOrderFormat1Code(code)) return true;
  if (isFgCargoArrivalNoticeCode(code)) return true;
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
  if (isCreditNoteReportFormatCode(code)) return true;
  if (isDebitNoteReportFormatCode(code)) return true;
  if (isJobHousesRecordListCode(code)) return true;
  if (isCargoReceiptNoteForExportCfsCode(code)) return true;
  if (isShipmentProfitAndLossReportFormatCode(code)) return true;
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
