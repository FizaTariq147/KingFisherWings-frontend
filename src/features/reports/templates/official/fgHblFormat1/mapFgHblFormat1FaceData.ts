import type { InvoiceFormatPdfData } from '@/features/reports/utils/invoiceFormatToInvoicePdfModel';
import type { OfficialFaceData } from '../officialFace.types';

function dashBlank(value: string | undefined): string {
  const v = String(value || '').trim();
  if (!v || v === '—') return '';
  return v;
}

/**
 * Map catalogue / from-job data onto OfficialFaceData for FG_HBL_FORMAT_1
 * (House Air Waybill — air routing fields, not ocean HBL cargo table).
 */
export function mapFgHblFormat1FaceData(
  data: InvoiceFormatPdfData,
  opts?: { logoUrl?: string },
): OfficialFaceData {
  const nature =
    data.commodity ||
    [data.tableRows?.[0]?.[2], data.tableRows?.[0]?.[1]].filter(Boolean).join(' ') ||
    undefined;

  const hawbNo =
    dashBlank(data.hawbNo) ||
    (dashBlank(data.hblNo) && !/^JB/i.test(String(data.hblNo)) ? dashBlank(data.hblNo) : '');

  return {
    companyName: data.companyName,
    companyAddress: data.companyAddress,
    companyPhone: data.companyPhone,
    companyEmail: data.companyEmail,
    companyWeb: data.companyWeb,
    logoUrl: opts?.logoUrl || data.logoUrl,
    printedBy: data.printedBy || data.companyEmail || data.companyName,
    printedDate: data.printedDate,
    pageLabel: data.pageLabel,
    entityBound: data.entityBound,
    shipperLines: data.shipperLines,
    consigneeLines: data.consigneeLines,
    notifyLines: data.notifyLines,
    jobNumber: data.jobNumber,
    referenceNo: data.referenceNo,
    invoiceNumber: data.invoiceNumber,
    hawbNo: hawbNo || undefined,
    hblNo: hawbNo || undefined,
    mawbNo: data.mawbNo,
    pieces: data.pieces,
    grossWeight: data.grossWeight,
    chargeableWeight: data.measurement,
    nature,
    packagesLine: data.pieces ? `TOTAL : (${data.pieces}) PACKAGES ONLY` : undefined,
    marks: data.marks || data.handling,
    handling: data.handling,
    // Air routing — map from job POL/POD / vessel-flight (never invent demo).
    departure: dashBlank(data.pol) || dashBlank(data.placeOfReceipt),
    destination: dashBlank(data.pod) || dashBlank(data.placeOfDelivery),
    flightDate: data.vesselFlight,
    carrier: data.carrier || data.vesselFlight,
    byCarrier: data.carrier || data.vesselFlight,
    currency: data.currencyCode,
    prepaidMark: data.incoterm,
    executedOn: data.executedOn || data.invoiceDate,
    executedAt: data.executedAt,
    declaredCarriage: data.declaredCarriage,
    declaredCustoms: data.declaredCustoms,
    insurance: data.insurance,
  };
}
