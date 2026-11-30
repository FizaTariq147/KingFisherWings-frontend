import type { InvoiceFormatPdfData } from '@/features/reports/utils/invoiceFormatToInvoicePdfModel';
import type { OfficialFaceData } from '../officialFace.types';

function trim(value: string | null | undefined): string {
  return String(value ?? '').trim();
}

/** Party rows for the AWB cells: no emails / URLs, no blanks. */
function partyRows(lines: string[] | undefined): string[] {
  return (lines ?? [])
    .map(trim)
    .filter(Boolean)
    .filter((line) => !/^https?:/i.test(line))
    .filter((line) => !/@/.test(line));
}

/** IATA / job port codes — supports bare codes (DXB) and "(DXB)" forms. */
function airportCode(text: string): string {
  const t = trim(text);
  if (!t) return '';
  const paren = t.match(/\(([A-Z0-9]{3,5})\)/i);
  if (paren?.[1]) return paren[1].toUpperCase();
  if (/^[A-Z]{3}$/i.test(t)) return t.toUpperCase();
  return '';
}

/** "EK9876" from a flight/date string, or a compact designator already in the carrier. */
function firstFlightCode(flightDate: string, carrier: string): string {
  const fromFlight = flightDate.match(/[A-Z]{2}\d{2,4}/i);
  if (fromFlight?.[0]) return fromFlight[0].toUpperCase();
  if (/^[A-Z0-9]{2}$/i.test(carrier) || /^[A-Z]{2}\d{2,4}$/i.test(carrier)) {
    return carrier.toUpperCase();
  }
  return '';
}

/**
 * Catalogue / job PDF data → MAWB_DRAFT_REPORT_FORMAT stamp payload.
 * Live values only: nothing is invented when the job has no value for a cell.
 */
export function mapMawbToOfficialFaceData(data: InvoiceFormatPdfData = {}): OfficialFaceData {
  const row = data.tableRows?.[0];
  const pieces = trim(row?.[0]) || trim(data.pieces);
  const grossWeight = trim(row?.[1]) || trim(data.grossWeight);
  const chargeableWeight = trim(row?.[4]) || trim(data.measurement) || grossWeight;
  const nature = trim(data.commodity) || trim(row?.[7]) || trim(row?.[3]);
  const departure = trim(data.pol);
  const destination = trim(data.pod);
  const carrier = trim(data.carrier);
  // Context fills vesselFlight with the carrier name; only a real flight / date has digits.
  const flightRaw = trim(data.vesselFlight);
  const flightDate = /\d/.test(flightRaw) ? flightRaw : '';
  const handling = trim(data.handling);
  // Job context parks "JOB NO.: …" in accounting — never an AWB accounting entry.
  const accountingRaw = trim(data.accounting);
  const accounting = /^JOB\s*NO/i.test(accountingRaw) ? '' : accountingRaw;

  return {
    entityBound: Boolean(data.entityBound),
    companyName: trim(data.companyName),
    companyAddress: trim(data.companyAddress),
    companyPhone: trim(data.companyPhone),
    companyEmail: trim(data.companyEmail),
    logoUrl: trim(data.logoUrl),
    shipperLines: partyRows(data.shipperLines),
    consigneeLines: partyRows(data.consigneeLines),
    notifyLines: partyRows(data.notifyLines),
    mawbNo: trim(data.mawbNo),
    jobNumber: trim(data.jobNumber),
    pieces,
    grossWeight,
    chargeableWeight,
    nature,
    handling,
    accounting,
    departure,
    destination,
    toCode: airportCode(destination),
    flightDate,
    carrier,
    byCarrier: firstFlightCode(flightDate, carrier),
    currency: trim(data.currencyCode),
    declaredCarriage: trim(data.declaredCarriage),
    declaredCustoms: trim(data.declaredCustoms),
    insurance: trim(data.insurance),
    prepaidMark: /prepaid/i.test(`${handling} ${accounting}`) ? 'PP' : '',
    executedOn: trim(data.invoiceDate),
    executedAt:
      trim(data.executedAt) || departure.split('(')[0]?.trim().split(',')[0]?.trim() || '',
  };
}
