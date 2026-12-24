/** Live record to the names the catalogue faces print. Nothing is invented: a missing value stays blank. */
import type { AccountsRow, AccountsValues } from '../accounts/accountsFace.types';
import { buildAccountsValues, type AccountsPdfData } from '../accounts/buildAccountsValues';

const LBS_PER_KG = 2.20462262;
const CFT_PER_CBM = 35.3146667;
/** One table cell holds the charges of the house delivery order. A longer list prints its totals only. */
const MAX_CHARGE_LINES = 8;
/** Fixed boxes list each container with its seal; more than this are printed as running lists. */
const MAX_LISTED_CONTAINERS = 6;
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const num = (raw: string | undefined): number | undefined => {
  const m = /-?\d[\d,]*(\.\d+)?/.exec(String(raw ?? ''));
  return m ? Number(m[0].replace(/,/g, '')) : undefined;
};
const three = (n: number | undefined) => (n == null ? '' : n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }));
const join = (parts: Array<string | undefined>, by = '\n') => parts.filter(Boolean).join(by);
const today = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`; };

export function buildCatalogueValues(data: AccountsPdfData): AccountsValues {
  const own = buildAccountsValues(data);
  const t = own.text;
  const first: AccountsRow = own.tables.cargo[0] ?? {};
  const pieces = num(t.pieces);
  const count = pieces == null ? '' : pieces.toLocaleString('en-US');
  const packages = !count ? '' : /[a-z]/i.test(t.pieces!) ? t.pieces!.toUpperCase() : `${count} PACKAGES`;
  const pounds = first.weightUnit === 'LBS';
  const weight = num(t.grossWeight);
  const volume = num(t.volume);
  const unit = weight == null ? '' : pounds ? 'LBS' : 'KGS';
  const withUnit = (n: number | undefined, u: string) => (n == null ? '' : `${three(n)} ${u}`);
  const kilos = weight != null && pounds ? weight / LBS_PER_KG : weight;
  const freight = /collect/i.test(data.freightTermsNote ?? '') ? 'COLLECT' : /prepaid/i.test(data.freightTermsNote ?? '') ? 'PREPAID' : '';
  const freightText = freight && `FREIGHT ${freight}`;
  const goods = join([t.commodity && `STC: ${t.commodity}`, freightText]);

  const containers = (t.containerNos ?? '').split(', ').filter(Boolean);
  const seals = String(data.sealNo ?? '').split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
  // A seal belongs to its container only when there is one for each.
  const paired = seals.length === containers.length;
  const sealOf = (i: number) => (paired ? (seals[i] ?? '') : i ? '' : seals.join(', '));
  const cargo: AccountsRow[] = own.tables.cargo.map((r, i) => {
    const container = containers[i] ?? r.container ?? '';
    const contType = join([container, i ? '' : t.containerType], '-');
    const identity = { container, sealNo: sealOf(i), contSeal: join([container, sealOf(i)], ' / '), contLines: join([contType, sealOf(i) && `SEAL NO: ${sealOf(i)}`]), contMarks: join([contType, sealOf(i) && `SEAL NO: ${sealOf(i)}`, i ? '' : t.marks === container ? '' : t.marks]) };
    if (i) return identity;
    return {
      ...identity, containerType: t.containerType ?? '', goods, marks: t.marks ?? '', house: t.house ?? '', origin: t.pol ?? '', dest: t.pod ?? '', weightUnit: unit, remarks: t.remarks ?? '',
      parties: join([['SH', own.blocks.shipper], ['CO', own.blocks.consignee], ['NT', own.blocks.notify]].map(([tag, lines]) => ((lines as string[] | undefined)?.length ? `(${tag as string}) ${(lines as string[]).join('\n')}` : ''))),
      chargeLines: join([t.total && `Total Charges: ${t.total}`, t.total && `(${t.subtotal} + VAT ${t.tax || '0.00'})`, ...(own.tables.charges.length > MAX_CHARGE_LINES ? [] : own.tables.charges.map((c) => `${c.description} : ${c.local}`))]),
      b1: count, b2: three(weight), b3: three(volume), b4: three(num(first.netWeight)), b6: kilos == null ? '' : three(kilos * LBS_PER_KG), b7: volume == null ? '' : three(volume * CFT_PER_CBM), b21: packages, b24: packages,
      b22: three(weight), b23: three(volume),
    };
  });
  const charges: AccountsRow[] = own.tables.charges.map((c) => ({
    description: c.description ?? '', currency: c.currency ?? '', b11: c.qty ?? '', b12: c.exRate ?? '', b13: c.rate ?? '', b14: c.fcy ?? '', b15: c.base ?? '', taxName: num(c.taxAmount) ? `${Number(c.taxRate)}%` : '', b16: c.taxAmount ?? '', b17: c.total ?? '',
  }));
  const runningList = [containers.join(', '), t.containerType, seals.length && `SEAL NO: ${seals.join(', ')}`].filter(Boolean) as string[];
  const crowded = containers.length > MAX_LISTED_CONTAINERS;
  const contMarks = crowded ? [...runningList, t.marks === t.containerNos ? '' : (t.marks ?? '')].filter(Boolean) : cargo.map((r) => r.contMarks!).filter(Boolean);
  const master = data.mawbNo?.trim() || t.master || '';
  const [vessel = '', voyage = ''] = (t.vesselFlight ?? '').split(/\s*\/\s*/);
  const party = (lines: string[] | undefined) => lines?.[0] ?? '';
  const consignee = own.blocks.consignee ?? [];

  return {
    logoUrl: own.logoUrl,
    text: {
      ...t, today: today(), goods, packages, piecesNumber: count, weightNumber: three(weight), weightUnit: unit, weightKgs: withUnit(weight, unit), volumeNumber: three(volume), volumeCbm: withUnit(volume, 'CBM'), volumeColon: volume == null ? ':' : `: ${three(volume)} CBM`,
      freight, freightText, ppcc: freight && (freight === 'PREPAID' ? 'PP' : 'CC'), freightTick: freight && '√', vesselVoyage: join([vessel, voyage || t.voyageNo], ' / '), vessel, voyage: voyage || t.voyageNo || '',
      shipperName: party(own.blocks.shipper), consigneeName: party(consignee), notifyName: party(own.blocks.notify), client: t.billToName ?? '', consignee1: consignee[1] ?? '', consignee2: consignee[2] ?? '', consignee3: consignee.slice(3).join(', '),
      contSeals: (crowded ? runningList : cargo.map((r) => r.contSeal)).filter(Boolean).join('\n'), companyEmail: data.companyEmail?.trim() ?? '', container: containers[0] ?? '', sealNo: seals.join(', '), type: t.containerType ?? '',
      mawb: master, flightDate: join([t.vesselFlight, t.etd], ' '), insurance: data.insurance ?? '', handling: data.handling ?? '', declaredCarriage: data.declaredCarriage ?? '', declaredCustoms: data.declaredCustoms ?? '', executedAt: data.executedAt ?? '', executedOn: data.executedOn ?? '',
      totalPackages: count && `TOTAL : (${count}) PACKAGES ONLY`, weightLetter: unit.slice(0, 1), chargeableNumber: three(num(data.chargeableWeight)),
      // The sentence confirms a receipt, so it prints only for the amount actually received.
      collected: t.advance && num(t.advance) ? `we here by clarify that an amount (${t.currencyCode}) ${t.advance} has been collected from consignee towards import consignement in respect of the above mention goods` : '',
    },
    blocks: { ...own.blocks, issuer: [t.companyName ?? '', ...(own.blocks.letterLines ?? [])].filter(Boolean), clientBlock: own.blocks.billTo ?? [], contMarks },
    tables: { charges: cargo, os: charges, tax: own.tables.tax.map((r) => ({ taxLabel: r.taxLabel ?? '', b19: r.taxAmount ?? '' })), cargo: containers.length ? [{ ...cargo[0]!, count: String(containers.length), type: t.containerType ?? '' }, ...cargo.slice(1)] : [] },
    sums: { ...Object.fromEntries(['b1', 'b2', 'b3', 'b4', 'b6', 'b7'].map((k) => [k, cargo[0]?.[k] ?? ''])), b17: own.sums.total ?? '', b21: packages, b24: count, b22: withUnit(weight, unit), b23: withUnit(volume, 'CBM') },
  };
}
