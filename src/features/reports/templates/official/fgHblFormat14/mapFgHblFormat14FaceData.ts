import type { InvoiceFormatPdfData } from '@/features/reports/utils/invoiceFormatToInvoicePdfModel';
import type { OfficialFaceData } from '../officialFace.types';

function dashBlank(value: string | undefined): string {
  const v = String(value || '').trim();
  if (!v || v === '—') return '';
  return v;
}

/**
 * Map live job data onto FG_HBL_FORMAT_14 Multimodal Transport Document.
 * Never aliases to HBL_DRAFT_REPORT_FORMAT_14 or Magiclogisys.
 */
export function mapFgHblFormat14FaceData(
  data: InvoiceFormatPdfData,
  opts?: { logoUrl?: string },
): OfficialFaceData {
  const nature =
    data.commodity ||
    [data.tableRows?.[0]?.[2], data.tableRows?.[0]?.[1]].filter(Boolean).join(' ') ||
    undefined;

  const rawBl = dashBlank(data.hblNo);
  const hblNo = rawBl && !/^JB/i.test(rawBl) && !/\bJOB\b/i.test(rawBl) ? rawBl : undefined;

  return {
    companyName: data.companyName,
    companyAddress: data.companyAddress,
    companyPhone: data.companyPhone,
    companyEmail: data.companyEmail,
    companyWeb: data.companyWeb,
    logoUrl: opts?.logoUrl || data.logoUrl,
    printedBy: data.printedBy || data.companyEmail || data.companyName,
    printedDate: data.printedDate,
    entityBound: data.entityBound,
    shipperLines: data.shipperLines,
    consigneeLines: data.consigneeLines,
    notifyLines: data.notifyLines,
    jobNumber: data.jobNumber,
    referenceNo: data.referenceNo,
    hblNo,
    pieces: data.pieces,
    grossWeight: data.grossWeight,
    chargeableWeight: data.measurement,
    nature,
    packagesLine: data.pieces ? `${data.pieces} PACKAGES` : undefined,
    marks: data.marks || data.handling,
    containerNo:
      [data.containerNo, data.containerType ? `- ${data.containerType}` : '']
        .filter(Boolean)
        .join(' ') || data.containerNo,
    containerType: data.containerType,
    containersInWords: data.containersInWords,
    placeOfReceipt: dashBlank(data.placeOfReceipt) || dashBlank(data.pol),
    portOfLoading: dashBlank(data.portOfLoading) || dashBlank(data.pol),
    placeOfDelivery: dashBlank(data.placeOfDelivery) || dashBlank(data.pod),
    portOfDischarge: dashBlank(data.portOfDischarge) || dashBlank(data.pod),
    preCarriage: dashBlank(data.preCarriage),
    numberOfBls: dashBlank(data.numberOfBls),
    departure: dashBlank(data.placeOfReceipt) || dashBlank(data.pol),
    destination: dashBlank(data.placeOfDelivery) || dashBlank(data.pod),
    flightDate: data.vesselFlight,
    carrier: data.carrier || data.vesselFlight,
    prepaidMark: data.incoterm,
    executedOn: data.executedOn || data.invoiceDate,
    executedAt: data.executedAt,
  };
}
