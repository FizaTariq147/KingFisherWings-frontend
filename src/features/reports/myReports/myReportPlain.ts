/**
 * MY REPORTS entries for which Fresa publishes no reference. Their own layouts stay as they are;
 * this only decides what is printed in them: values of live records, or nothing. The sample values
 * stored with those layouts are never printed.
 */
import type { InvoiceFormatUiDemo, InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import type { MyReportForm } from './myReportForms';

const PLAIN = /^(BOOKING_CONFIRMATION|DAILY_STATUS|JOB_STATUS_LIST|PENDING_SHIPMENTS_LIST|PRE_ALERT)_REPORT_FORMAT_\d+$/;
const codeOf = (code: string) => String(code || '').trim().toUpperCase();
export const isMyReportPlain = (code: string): boolean => PLAIN.test(codeOf(code));
export const isMyReportPlainList = (code: string): boolean => isMyReportPlain(code) && /_LIST_/.test(codeOf(code));

/** The value each caption of these layouts stands for. */
export const FIELD: Record<string, string> = {
  'Job / Shipment': 'jobShipment', 'MBL No.': 'mbl', 'HBL No.': 'hbl', 'Vessel / Voyage': 'vesselVoyage', 'Port of Loading': 'polName', 'Port of Discharge': 'podName', ETD: 'etd', ETA: 'eta',
  'Service Type': 'service', 'No. of Packages': 'pieces', 'Gross Weight': 'weightUnit', Measurement: 'volumeUnit', 'As Of': 'asOf', Branch: 'branch', 'Prepared By': 'preparedBy', Layout: 'layout',
};
export const COLUMN: Record<string, string> = { 'Container No.': 'container', Type: 'type', Seal: 'seal', Pkgs: 'pcs', Weight: 'weight', Volume: 'volume', '#': 'no', 'Job No.': 'job', Customer: 'client', Status: 'status', ETD: 'etd', ETA: 'eta' };

export function withMyReportValues(layout: InvoiceFormatUiLayout, merged: InvoiceFormatUiLayout, form: MyReportForm | undefined): InvoiceFormatUiLayout {
  const own = layout.demo;
  const text = form?.text ?? {};
  const party = (block: InvoiceFormatUiDemo['partyLeft'], key: string) => (block ? { ...block, lines: form?.blocks[key] ?? [] } : block);
  const headers = own.tableHeaders ?? [];
  const rows = (form?.tables.charges ?? []).map((r) => headers.map((h) => r[COLUMN[h] ?? ''] ?? ''));
  const demo: InvoiceFormatUiDemo = {
    invoiceNo: '', invoiceDate: '', letterBody: own.letterBody,
    vatNo: merged.demo.vatNo, tinNo: merged.demo.tinNo, bankLines: form ? merged.demo.bankLines : [],
    billToName: text.clientName ?? '', billToAddress: '',
    fieldGrid: own.fieldGrid?.map((f) => ({ k: f.k, v: text[FIELD[f.k] ?? ''] ?? '' })),
    partyLeft: party(own.partyLeft, 'shipper'), partyMid: party(own.partyMid, 'consignee'), partyNotify: party(own.partyNotify, 'notify'),
    tableHeaders: headers, tableRows: rows.length ? rows : [headers.map(() => '')],
    termsLines: text.goods ? text.goods.split('\n') : [], remarks: text.remarks ?? '',
  };
  // This bar prints totals "in INR". A pre alert has no totals, and the currency is not ours.
  return { ...merged, demo, blocks: merged.blocks.filter((b) => b.type !== 'subtotalBar') };
}
