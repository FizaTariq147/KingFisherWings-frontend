import type { InvoiceFormatPdfData } from '@/features/reports/utils/invoiceFormatToInvoicePdfModel';
import type { OfficialFaceData } from '../officialFace.types';
import type { FgHblHkgContainerRow } from './fgHblHkg.types';

function dashBlank(value: string | undefined): string {
  const v = String(value || '').trim();
  if (!v || v === '—') return '';
  return v;
}

/**
 * Map catalogue / from-job InvoiceFormatPdfData onto OfficialFaceData for
 * FG_HBL_HKG measured stamping.
 */
export function mapFgHblHkgFaceData(
  data: InvoiceFormatPdfData,
  opts?: { logoUrl?: string },
): OfficialFaceData {
  const nature =
    data.commodity ||
    [data.tableRows?.[0]?.[2], data.tableRows?.[0]?.[1]].filter(Boolean).join(' ') ||
    undefined;

  const containerRows: FgHblHkgContainerRow[] | undefined = data.containerRows?.length
    ? data.containerRows.map((r) => ({
        marks: String(r.marks || '').trim(),
        packages: String(r.packages || '').trim(),
        description: String(r.description || '').trim(),
        weight: String(r.weight || '').trim(),
        measurement: String(r.measurement || '').trim(),
      }))
    : undefined;

  const containerNo =
    [data.containerNo, data.sealNo ? `SEAL NO. : ${data.sealNo}` : '']
      .filter(Boolean)
      .join(' / ') || data.containerNo;

  return {
    companyName: data.companyName,
    companyAddress: data.companyAddress,
    companyPhone: data.companyPhone,
    companyEmail: data.companyEmail,
    companyWeb: data.companyWeb,
    logoUrl: opts?.logoUrl || data.logoUrl,
    printedBy: data.printedBy || data.companyEmail || data.companyName,
    printedDate: data.printedDate,
    // Single-page HKG face.
    pageLabel: data.pageLabel,
    entityBound: data.entityBound,
    shipperLines: data.shipperLines,
    consigneeLines: data.consigneeLines,
    notifyLines: data.notifyLines,
    jobNumber: data.jobNumber,
    referenceNo: data.referenceNo,
    invoiceNumber: data.invoiceNumber,
    hblNo: data.hblNo,
    hawbNo: data.hawbNo,
    mawbNo: data.mawbNo,
    pieces: data.pieces,
    grossWeight: data.grossWeight,
    chargeableWeight: data.measurement,
    nature,
    packagesLine: data.pieces ? `TOTAL : (${data.pieces}) PACKAGES ONLY` : undefined,
    marks: data.marks || data.handling,
    containerNo,
    containerType: data.containerType,
    containersInWords: data.containersInWords,
    containerRows,
    handling: data.handling,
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
