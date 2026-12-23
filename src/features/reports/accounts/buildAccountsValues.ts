/** Live record to face values. Nothing is invented: a missing value stays blank. */
import { invoiceAmountInWords } from '@/features/invoices/utils/generateInvoicePdf';
import type { InvoiceFormatPdfData, InvoiceFormatPdfLine } from '../utils/invoiceFormatToInvoicePdfModel';
import { sumInvoiceFormatChargeAmounts } from '../utils/sumInvoiceFormatChargeAmounts';
import type { AccountsRow, AccountsValues } from './accountsFace.types';

export type AccountsPdfData = InvoiceFormatPdfData & { billToLines?: string[] };

const num = (raw: unknown): number | undefined => {
  if (raw == null || raw === '') return undefined;
  const n = typeof raw === 'number' ? raw : Number(String(raw).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) && /\d/.test(String(raw)) ? n : undefined;
};
const money = (n: number | undefined): string =>
  n == null ? '' : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rateText = (n: number | undefined): string => (n == null ? '' : n.toFixed(6));
const pct = (n: number | undefined): string => (n == null ? '' : n.toFixed(2));
const clean = (v: unknown): string => {
  const t = String(v ?? '').trim();
  return /^n\/?a$/i.test(t) ? '' : t;
};
const list = (lines: Array<string | undefined> | undefined): string[] => {
  const out: string[] = [];
  for (const line of (lines ?? []).flatMap((l) => clean(l).split(/\n/)).map((l) => l.trim())) {
    if (line && !out.includes(line)) out.push(line);
  }
  return out;
};
const printStamp = (d: Date): string => {
  const two = (n: number) => String(n).padStart(2, '0');
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];
  return `${two(d.getDate())}-${month}-${two(d.getFullYear() % 100)} ${two(d.getHours() % 12 || 12)}:${two(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};
const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

type LineFigures = { line: InvoiceFormatPdfLine; base?: number; tax?: number; total?: number; taxRate?: number };

function lineFigures(line: InvoiceFormatPdfLine): LineFigures {
  const qty = num(line.qty);
  const rate = num(line.rate);
  const amount = num(line.amount);
  const product = qty != null && rate != null ? round2(qty * rate) : undefined;
  const split = [line.sgstAmount, line.cgstAmount, line.igstAmount].map(num).filter((n): n is number => n != null);
  const tax = num(line.taxAmount) ?? (split.length ? round2(split.reduce((a, b) => a + b, 0)) : undefined);
  // The API stores line_total either with or without tax. qty x rate tells which.
  const includesTax = product != null && amount != null && Boolean(tax) && Math.abs(round2(product + (tax ?? 0)) - amount) < 0.011;
  const base = includesTax ? product : (amount ?? product);
  const total = base == null ? undefined : round2(base + (tax ?? 0));
  const taxRate = tax != null && base ? round2((tax / base) * 100) : undefined;
  return { line, base, tax, total, taxRate };
}

export function buildAccountsValues(data: AccountsPdfData): AccountsValues {
  const currency = clean(data.currencyCode) || clean(data.lines?.find((l) => l.currency)?.currency);
  const figures = (data.lines ?? []).map(lineFigures);
  const add = (pick: (f: LineFigures) => number | undefined): number | undefined => {
    const all = figures.map(pick).filter((n): n is number => n != null);
    return all.length ? round2(all.reduce((a, b) => a + b, 0)) : undefined;
  };
  // Stored totals describe the stored lines. Once lines are edited, the totals follow the lines shown.
  const lineSum = sumInvoiceFormatChargeAmounts(data.lines);
  const record = data.storedTotals ?? {};
  const same = Boolean(record.total) && (record.lineSum == null || lineSum == null || Math.abs(record.lineSum - lineSum) < 0.011);
  const stored = same ? record : { exchangeRate: record.exchangeRate, taxRate: record.taxRate };
  const subtotal = stored.subtotal ?? add((f) => f.base) ?? num(data.subtotal);
  const tax = stored.tax ?? add((f) => f.tax) ?? num(data.tax);
  const total = stored.total ?? (subtotal != null ? round2(subtotal + (tax ?? 0)) : num(data.total));
  const invoiceRate = stored.exchangeRate;
  // Line amounts are in the document currency, so a line's own rate is 1. The stored rate is the document's.
  const lineRate = (lineCurrency: string): number | undefined => (!currency || (lineCurrency && lineCurrency !== currency) ? undefined : 1);
  const documentRate = currency ? (invoiceRate || 1) : undefined;

  const charges: AccountsRow[] = figures.map(({ line, base, tax: t, total: gross, taxRate }, i) => {
    const cur = clean(line.currency) || currency;
    const taxed = Boolean(t);
    return {
      house: clean(data.hblNo) || clean(data.hawbNo), pol: clean(data.pol) || clean(data.portOfLoading), pod: clean(data.pod) || clean(data.portOfDischarge),
      placeOfDelivery: clean(data.placeOfDelivery), shipperName: list(data.shipperLines)[0] ?? '',
      etd: clean(data.etd), eta: clean(data.eta), index: String(i + 1), description: clean(line.description), sac: clean(line.sac), qty: clean(line.qty), rate: clean(line.rate),
      currency: cur, exRate: rateText(lineRate(cur)), fcy: money(base), local: money(base), base: taxed || t == null ? money(base) : '', nonTaxable: t === 0 ? money(base) : '',
      taxRate: taxed ? pct(taxRate) : t === 0 ? '0.00' : '', taxAmount: money(t), total: money(gross),
      sgstRate: clean(line.sgstRate), sgstAmount: clean(line.sgstAmount), cgstRate: clean(line.cgstRate), cgstAmount: clean(line.cgstAmount),
      igstRate: clean(line.igstRate), igstAmount: clean(line.igstAmount),
    };
  });
  const sumOf = (key: string): string => {
    const all = charges.map((c) => num(c[key])).filter((n): n is number => n != null);
    return all.length ? money(round2(all.reduce((a, b) => a + b, 0))) : '';
  };
  const sums: AccountsRow = Object.fromEntries(['fcy', 'local', 'base', 'nonTaxable', 'sgstAmount', 'cgstAmount', 'igstAmount', 'taxAmount'].map((k) => [k, sumOf(k)]));
  sums.total = money(add((f) => f.total));

  const taxRows: AccountsRow[] = [];
  for (const [key, label] of [['sgst', 'SGST'], ['cgst', 'CGST'], ['igst', 'IGST']] as const) {
    if (sums[`${key}Amount`]) taxRows.push({ taxLabel: label, taxAmount: sums[`${key}Amount`]! });
  }
  if (!taxRows.length && tax != null) {
    const rates = [...new Set(figures.map((f) => f.taxRate).filter((r) => r))];
    const rate = stored.taxRate || (rates.length === 1 ? rates[0] : undefined);
    taxRows.push({ taxLabel: rate ? `VAT ${rate}%` : 'VAT', taxAmount: money(tax) });
  }

  const containers = clean(data.containerNo).split(/[,;\n]+/).map((c) => c.trim()).filter(Boolean);
  const grossWeight = clean(data.grossWeight);
  const unit = /kgs?/i.test(grossWeight) ? 'KGS' : /lbs?/i.test(grossWeight) ? 'LBS' : '';
  const cargoFirst: AccountsRow = {
    container: containers[0] ?? '', containerCount: containers.length ? String(containers.length) : '', containerType: clean(data.containerType), commodity: clean(data.commodity), pieces: clean(data.pieces),
    grossWeight: unit ? grossWeight.replace(/\s*(kgs?|lbs?)\.?/i, '') : grossWeight, weightUnit: unit, volume: clean(data.measurement), netWeight: clean(data.netWeight), sealNo: clean(data.sealNo), chargeable: '',
  };
  const cargo: AccountsRow[] = Object.values(cargoFirst).some(Boolean) ? [cargoFirst, ...containers.slice(1).map((c) => ({ container: c }))] : [];

  const master = clean(data.mblNo) || clean(data.mawbNo);
  const house = clean(data.hblNo) || clean(data.hawbNo);
  const job = clean(data.jobNumber);
  const invoiceNumber = clean(data.invoiceNumber);
  const invoiceDate = clean(data.invoiceDate);
  const pair = (...v: string[]) => v.filter(Boolean).join(' / ');
  const bill = list(data.billToLines?.length ? data.billToLines : [data.billToName, data.billToAddress]);
  const billTo = [...bill];
  const phone = clean(data.billToPhone);
  const gstin = clean(data.billToGstin);
  if (phone && !bill.some((l) => l.replace(/\D/g, '').includes(phone.replace(/\D/g, '') || '-'))) billTo.push(`Phone : ${phone}`);
  if (gstin && !bill.some((l) => l.includes(gstin))) billTo.push(`TRN No. : ${gstin}`);
  const address = list(clean(data.companyAddress).split(/\n/));
  const printedBy = clean(data.printedBy) || clean(data.companyEmail) || clean(data.companyName);
  const contact = [clean(data.companyPhone) && `PHONE : ${clean(data.companyPhone)}`, clean(data.companyEmail) && `EMAIL : ${clean(data.companyEmail)}`, clean(data.companyWeb) && `WEB : ${clean(data.companyWeb)}`].filter(Boolean) as string[];

  const withCurrency = (n: number | undefined) => (n == null ? '' : [money(n), currency].filter(Boolean).join(' '));
  const finance = data.finance;
  const values: AccountsValues = {
    logoUrl: data.logoUrl,
    text: {
      companyName: clean(data.companyName), vatNo: clean(data.vatNo) || clean(data.tinNo), invoiceNumber, invoiceNumberDate: pair(invoiceNumber, invoiceDate), invoiceDate, dueDate: clean(data.dueDate),
      jobNumber: job, shipmentNumber: clean(data.shipmentNumber), bookingNo: clean(data.bookingNo), master, house, houseMaster: pair(house, master), houseContainer: pair(house, [containers.join(', '), clean(data.containerType)].filter(Boolean).join(', ')),
      placeOfReceipt: clean(data.placeOfReceipt), pol: clean(data.pol) || clean(data.portOfLoading), pod: clean(data.pod) || clean(data.portOfDischarge), placeOfDelivery: clean(data.placeOfDelivery),
      vesselFlight: clean(data.vesselFlight), voyageNo: clean(data.voyageNo), etd: clean(data.etd), eta: clean(data.eta), etdEta: pair(clean(data.etd), clean(data.eta)),
      polEtd: pair(clean(data.pol) || clean(data.portOfLoading), clean(data.etd)), podEta: pair(clean(data.pod) || clean(data.portOfDischarge), clean(data.eta)),
      packagesWeightVolume: pair(clean(data.pieces), grossWeight, clean(data.measurement)), advance: money(stored.paid),
      narration: [master && `MBL No. ${master}`, house && `HBL No. ${house}`, job && `Job No. ${job}`].filter(Boolean).join(' / '), remarks: clean(data.remarks), referenceNo: clean(data.referenceNo),
      currencyCode: currency, currencyRate: [currency, rateText(documentRate)].filter(Boolean).join(' '), exRate: rateText(documentRate), igmNo: clean(data.igmNo), boeNo: clean(data.boeNo), incoterm: clean(data.incoterm),
      billToGstin: gstin, billToPhone: phone, billToEmail: clean(data.billToEmail), pieces: clean(data.pieces), grossWeight, volume: clean(data.measurement), chargeable: '', commodity: clean(data.commodity),
      container: [containers.join(', '), clean(data.containerType)].filter(Boolean).join(' / '), marks: clean(data.marks), carrier: clean(data.carrier), preparedBy: printedBy, printedBy, printedDate: clean(data.printedDate) || printStamp(new Date()), loadType: clean(data.loadType),
      bankAccountName: clean(data.bankAccountName), bankName: clean(data.bankName), bankAccountNumber: clean(data.bankAccountNumber), bankIban: clean(data.bankIban), bankSwift: clean(data.bankSwift), bankAddress: clean(data.bankAddress),
      subtotal: money(subtotal), tax: money(tax), total: money(total), balance: money(stored.balance ?? total), totalCurrency: [currency, money(total)].filter(Boolean).join(' '), totalWords: total != null && currency ? invoiceAmountInWords(total, currency) : '', subtotalWords: subtotal != null && currency ? invoiceAmountInWords(subtotal, currency) : '',
      igstTotal: sums.igstAmount ?? '', cgstTotal: sums.cgstAmount ?? '', sgstTotal: sums.sgstAmount ?? '',
      subtotalCur: withCurrency(subtotal), taxCur: withCurrency(tax), totalCur: withCurrency(total),
      containerType: clean(data.containerType), containerNos: containers.join(', '),
      containerTypeCount: containers.length && clean(data.containerType) ? `${clean(data.containerType)} x ${containers.length}` : clean(data.containerType),
      containerCountType: containers.length ? [containers.length, clean(data.containerType)].filter(Boolean).join(' x ') : clean(data.containerType),
      companyAddressLine: address.join(', '), companyWeb: clean(data.companyWeb), billToAddressLine: bill.slice(1).join(', '),
      taxName: taxRows.length === 1 ? taxRows[0]!.taxLabel! : 'Tax', billToName: clean(data.billToName) || bill[0] || '', fax: '', attn: '', blank: '',
    },
    blocks: {
      billToAddress: billTo.slice(1),
      billTo, shipper: list(data.shipperLines), consignee: list(data.consigneeLines), notify: list(data.notifyLines), payableTo: [clean(data.companyName), ...address].filter(Boolean),
      companyAddress: address, letterLines: [...address, ...contact], bankBlock: [clean(data.bankAccountName), clean(data.bankName), clean(data.bankAddress)].filter(Boolean),
    },
    tables: { charges, cargo, tax: taxRows, os: data.outstanding?.rows ?? [], osAging: data.outstanding?.aging ? [data.outstanding.aging] : [] }, sums,
  };
  if (!finance) return values;
  const name = values.text.companyName;
  return {
    ...values,
    text: { ...values.text, companyAddressLine: address.join(', '), chequeLine: `KINDLY ISSUE CHEQUE IN FAVOUR OF ${name} OR PLEASE USE OUR FOLLOWING BANK DETAILS TO DO TT OR BANK TRANSFER`, partyAddress: billTo.slice(1).join(', '), ...finance.text },
    tables: { charges: finance.rows, cargo: finance.against ?? [], tax: finance.aging ? [finance.aging] : [] },
    sums: finance.sums ?? {},
  };
}
