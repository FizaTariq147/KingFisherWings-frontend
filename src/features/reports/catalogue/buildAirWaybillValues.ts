/** Live record to the names the house air waybill faces print. A value the record does not have stays blank. */
import type { AccountsValues } from '../accounts/accountsFace.types';
import { hawbFirstFlightCode } from '../templates/hawb/official/hawbOfficialStyles';
import { buildHblValues, type HblPdfData } from './buildHblValues';

export type AirWaybillPdfData = HblPdfData & { chargeableWeight?: string };

const clean = (v: unknown) => String(v ?? '').trim();

/** "Dubai (DXB)", "AEDXB" or "DXB". A place name alone has no code. */
function airportCode(place: string): string {
  const t = clean(place);
  return (/\(([A-Z]{3})\)/i.exec(t)?.[1] ?? /^(?:[A-Z]{2})?([A-Z]{3})$/i.exec(t)?.[1] ?? '').toUpperCase();
}

export function buildAirWaybillValues(data: AirWaybillPdfData): AccountsValues {
  const own = buildHblValues(data);
  const t = own.text;
  const master = clean(data.mawbNo);
  const job = clean(data.jobNumber);
  // Some records repeat the job number where the waybill number is missing.
  const house = [data.hawbNo, data.hblNo].map(clean).find((v) => v && v !== job) ?? '';
  const [prefix = '', serial = ''] = /^(\d{3})[-\s]?(\d.*)$/.exec(master)?.slice(1) ?? [];
  const cargo = Boolean(t.piecesNumber || t.weightNumber);
  const prepaid = t.freight === 'PREPAID';
  const collect = t.freight === 'COLLECT';
  const goods = t.commodity ? `STC: ${t.commodity}` : '';
  // An air waybill carries the postal address, not the e-mail of the party.
  const party = (lines: string[] | undefined) => (lines ?? []).filter((l) => !l.includes('@'));
  const consignee = party(own.blocks.consignee);
  const notify = party(own.blocks.notify);
  const phone = clean(data.companyPhone);
  const flight = clean(data.vesselFlight);
  // The flight often carries its own date already.
  const flightDate = /\d{1,2}[-/ ][A-Z]{3}[-/ ]\d{2,4}|\d{4}-\d{2}-\d{2}/i.test(flight) ? flight : t.flightDate ?? '';
  // Air weights print two decimals, a third one only when it says something.
  const weight = (v: string | undefined) => (v ?? '').replace(/(\.\d\d)0$/, '$1');
  return {
    ...own,
    text: {
      ...t, house, mawb: master, documentNo: `HAWB No. : ${house}`,
      awbStrip: serial ? [prefix, airportCode(t.pol ?? ''), serial].filter(Boolean).join('|') : '', mawbDigits: master.replace(/[-\s]/g, ''),
      houseLabel: `HAWB NO. ${house}`.trim(), mawbLabel: `MAWB NO. ${master}`.trim(), jobLabel: `JOB NO.: ${job}`.trim(), agentLabel: `AGENT: ${t.companyName ?? ''}`.trim(), phoneLabel: `PHONE: ${phone}`.trim(),
      toCode: airportCode(t.pod ?? ''), firstCarrier: hawbFirstFlightCode(flight.replace(/^([A-Z][A-Z0-9]|[0-9][A-Z])[\s-]+(?=\d)/i, '$1'), t.carrier ?? ''), flightDate,
      weightNumber: weight(t.weightNumber), chargeableNumber: weight(t.chargeableNumber),
      ppMark: prepaid ? 'PP' : '', ccMark: collect ? 'CC' : '', goods, goodsDims: goods ? `${goods}\nDIMS IN CM` : '', cartons: t.marks ? `CTN - ${t.marks.replace(/^CTN\s*-?\s*/i, '')}` : '',
      zeroTotal: cargo ? '0.00' : '', zeroPrepaid: cargo && prepaid ? '0.00' : '', zeroCollect: cargo && collect ? '0.00' : '',
      arranged: cargo ? 'AS ARRANGED' : '', arrangedPrepaid: cargo && prepaid ? 'AS ARRANGED' : '', arrangedCollect: cargo && collect ? 'AS ARRANGED' : '',
    },
    blocks: { ...own.blocks, shipper: party(own.blocks.shipper), consignee, notify: notify.length ? notify : consignee, issuerPlace: clean(data.companyAddress).split(/\n/).map(clean).filter(Boolean) },
  };
}
