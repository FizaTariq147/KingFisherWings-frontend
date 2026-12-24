import { mkdirSync, writeFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeApi } from './fakeApi';

const net = vi.hoisted(() => ({ api: undefined as unknown as FakeApi }));
vi.mock('@/lib/axios', () => ({ axiosInstance: { get: (u: string, c?: never) => net.api.get(u, c) } }));
vi.mock('@/lib/wakeApi', () => ({ withGatewayRetry: (f: () => unknown) => f() }));
vi.mock('@/features/masters/services/master.service', () => ({ masterService: { list: (p: string) => net.api.master.list(p), getById: (p: string, i: string) => net.api.master.getById(p, i) } }));
vi.mock('@/features/parties/services/party.service', () => ({ partyService: { list: () => net.api.party.list(), getById: (i: string) => net.api.party.getById(i) } }));
vi.mock('@/features/users/services/user.service', () => ({ userService: { list: async () => ({ users: [], meta: { totalPages: 1 } }) } }));

vi.mock('@/features/organization/services/organization.service', () => ({ organizationService: { getProfile: async () => ({ base_currency: 'AED' }) } }));

import { loadMyReportList } from '../loadMyReportList';
import lists from '../myReportLists.json';
import { generateMyReportListPdf, generateMyReportListXlsx, myReportListFor, type MyReportListData } from '../myReportLayout';
import { ruleFor } from '../myReportRules';
import { BRANCH, OTHER_BRANCH, FakeApi as Api, sampleApi } from './fakeApi';

vi.setConfig({ testTimeout: 60_000 });
const CODES = Object.keys(lists);
/** Folder that receives the generated files for a visual check. */
const OUT = process.env.MY_REPORTS_OUT;
const full = (name: string) => CODES.filter((c) => c.replace(/_REPORT_FORM(AT)?$/, '') === name);
/** Shipment numbers of the lines, from the shipment or job number. */
const numbers = (code: string, d: MyReportListData) => {
  const cols = myReportListFor(code)!.cols;
  const i = cols.findIndex((c) => c.k === 'shipmentNo');
  const j = cols.findIndex((c) => c.k === 'jobNo');
  return d.rows.map((r) => Number(/(\d+)$/.exec(String((i >= 0 && r[i]) || r[j]))?.[1]));
};
const cell = (code: string, d: MyReportListData, row: number, k: string) => d.rows[row]![myReportListFor(code)!.cols.findIndex((c) => c.k === k)];
const squash = (t: string) => t.replace(/\s+/g, '').toUpperCase();

type Piece = { str: string; transform: number[]; width: number };
async function pages(code: string, data?: MyReportListData, name?: string) {
  const blob = await generateMyReportListPdf(code, { entityBound: true, companyName: 'Test Logistics LLC', printedBy: 'ops@example.com', printedDate: '23-Dec-26', myReportList: data });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (OUT && name) { mkdirSync(OUT, { recursive: true }); writeFileSync(`${OUT}/${name}.pdf`, bytes); }
  const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  return Promise.all(Array.from({ length: doc.numPages }, async (_, i) => {
    const p = await doc.getPage(i + 1);
    const items = ((await p.getTextContent()).items as Piece[]).filter((t) => t.str);
    return { text: items.map((t) => t.str).join(' ').replace(/\s+/g, ' '), items: items.filter((t) => t.str.trim()), w: p.view[2]! };
  }));
}

/** Which of the sample shipments belong on each list; worked out by hand from fakeApi.ts. */
const EXPECTED: Record<string, number[]> = {
  ACTIVITY_COMPLETED_JOBS_LIST: [1], CANCELLED_JOB_LIST: [3], CLOSED_JOB_LIST: [2], JOB_NOT_CLOSED_LIST: [1, 4, 5, 7, 8, 9, 10, 11],
  AGENT_NOMINATION_SHIPMENTS_LIST: [4, 7, 8], SALESPERSON_NOMINATION_REPORT_LIST: [1, 2, 4, 5, 7, 8, 9, 10, 11], SHIPMENTS_WITH_NO_SALESPERSON_ENTERED_LIST: [6],
  BILL_OF_LADING_IS_NOT_ISSUED_LIST: [4, 5, 6], PENDING_SHIPMENTS_FOR_DRAFT_BL_LIST: [5, 6], SHIPMENTS_WITH_NO_HBL_NUMBER_ENTERED_LIST: [5], SHIPMENTS_LIST_IMCO_LIST: [6],
  COLLECT_SHIPMENT_WITH_NO_COLLECT_CHARGES_LIST: [5], PREPAID_SHIPMENT_WITH_NO_PREPAID_CHARGES_LIST: [6], SHIPMENTS_WITH_NO_COST_CHARGES_LIST: [8],
  EXPORT_CARGO_READY_BUT_NOT_STUFFED_LIST: [5], EXPORT_SHIPMENTS_DEPARTED_BUT_NOT_CONFIRMED_ON_BOARD_LIST: [4], PENDING_JOBS_ATD_UPDATED_BUT_CONTAINER_LOADING_DATE_NOT_UPDATED_LIST: [4], MANIFEST_NOT_SENT_TO_AGENT: [7, 8, 9, 10],
  CARGO_ARRIVAL_NOTICE_SENT_SHIPMENTS_LIST: [7, 10], JOB_ATA_UPDATED_ARRIVAL_NOTICE_NOT_SENT_LIST: [8], PENDING_SHIPMENTS_FOR_CARGO_ARRIVAL_NOTICE_LIST: [8, 9],
  JOB_ATA_NOT_UPDATED_LIST: [9], JOB_ATA_IS_UPDATED_AND_CARGO_UNPACK_DATE_IS_NOT_ENTERED_LIST: [8], CONTAINER_LIST_BASED_ON_CARGO_UNPACK_DATE_LIST: [7, 7, 10],
  DO_ISSUED_SHIPMENT_LIST: [7, 10], PENDING_SHIPMENT_FOR_CARGO_DELIVERY_DO_ISSUED_LIST: [7], PENDING_SHIPMENTS_FOR_CARGO_DELIVERY_LIST: [7, 8, 9], PENDING_SHIPMENTS_FOR_DELIVERY_ORDER_LIST: [8, 9], UNCOLLECTED_CARGO_FOR_AGENT_ROUTED_LIST: [7, 8],
  SHIPMENT_IS_NOT_LINKED_WITH_JOB_LIST: [6], SHIPMENT_WITH_NO_JOB_CS_LIST: [6], SHIPMENTS_WITH_NO_JOB_NUMBER_MAPPED_LIST: [6], SHIPMENT_STATUS_REPORT_LIST: [1, 2, 4, 5, 7, 8, 9, 10, 11],
  SHIPMENTS_WITH_NO_INVOICES_LIST: [4, 5, 6, 8, 9], SHIPMENTS_WITH_NO_PURCHASE_INVOICES_LIST: [4, 5, 6, 9], MRN_NUMBER_NOT_ENTERED_JOB_LIST_DUBAI: [4, 5, 8, 9, 11],
  CLIENT_LOST_REPORT_FOR_LAST_N_DAYS_LIST: [11], DAILY_STATUS_REPORT_FORMAT_1_DSR_LIST: [1, 2, 4, 5, 6, 11],
};
const OTHERS: Record<string, number> = { CASH_COLLECTION_REPORT_LIST: 1, CHEQUE_COLLECTION_REPORT_LIST: 1, CREATED_INVOICE_LIST: 5, CREATED_QUOTATIONS_LIST: 2, PAYMENT_REQUEST_LIST: 1, JOB_LIST_SUMMARY: 2, CONTAINER_SUMMARY_BASED_ON_CARRIER_LIST: 10 };

describe('MY REPORTS lists', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T10:00:00Z') }); net.api = sampleApi(); });

  it('covers the 47 workbook references and nothing else', () => {
    expect(CODES).toHaveLength(47);
    for (const c of CODES) {
      expect(ruleFor(c), c).toBeDefined();
      const keys = myReportListFor(c)!.cols.map((q) => q.k);
      expect(new Set(keys).size, c).toBe(keys.length);
    }
    expect([...Object.keys(EXPECTED), ...Object.keys(OTHERS)].flatMap(full).sort()).toEqual([...CODES].sort());
  });

  it.each(Object.keys(EXPECTED))('%s holds the right records', async (name) => {
    for (const code of full(name)) expect(numbers(code, (await loadMyReportList(code))!).sort((a, b) => a - b)).toEqual(EXPECTED[name]);
  });
  it.each(Object.keys(OTHERS))('%s holds the right number of records', async (name) => {
    for (const code of full(name)) expect((await loadMyReportList(code))!.rows).toHaveLength(OTHERS[name]!);
  });

  it('prints figures, names and dates from the records', async () => {
    const at = async (name: string) => { const code = full(name)[0]!; const d = (await loadMyReportList(code))!; return (row: number, k: string) => cell(code, d, row, k); };
    const cash = await at('CASH_COLLECTION_REPORT_LIST');
    expect([cash(0, 'voucherNo'), cash(0, 'voucherDate'), cash(0, 'glDate'), cash(0, 'fcy'), cash(0, 'local'), cash(0, 'book'), cash(0, 'createdBy')]).toEqual(['RV/26/1', '2026-11-20', '2026-11-21', 9440, 9440 * 3.6725, 'CASH', 'cashier@example.com']);
    const buy = await at('SHIPMENTS_WITH_NO_PURCHASE_INVOICES_LIST');
    expect([buy(0, 'fcy'), buy(0, 'local'), buy(0, 'polName'), buy(0, 'salesperson'), buy(0, 'department')]).toEqual([1600, 5876, 'JEBEL ALI, UNITED ARAB EMIRATES', 'Amna Khan', 'FCL EXPORT']);
    const sum = await at('JOB_LIST_SUMMARY');
    expect(['pr', 'pc', 'pgp', 'pgpPct', 'ar', 'ac', 'agp', 'gpDiff'].map((k) => sum(0, k))).toEqual([10000, 7500, 2500, 25, 9000, 8000, 1000, 1500]);
    // A figure the service does not send stays blank; it is not a zero.
    expect(['pr', 'pgp', 'ar', 'agp', 'gpDiff', 'prBl'].map((k) => sum(1, k))).toEqual(['', '', '', '', '', '']);
    const lost = await at('CLIENT_LOST_REPORT_FOR_LAST_N_DAYS_LIST');
    expect([lost(0, 'client'), lost(0, 'shipmentDate'), lost(0, 'days')]).toEqual(['Desert Star Textiles', '2026-05-01', 236]);
    const dsr = await at('DAILY_STATUS_REPORT_FORMAT_1_DSR_LIST');
    expect([dsr(0, 'invoiceNos'), dsr(0, 'vesselVoyage'), dsr(0, 'containerNo'), dsr(0, 'gateIn'), dsr(0, 'preAlert')]).toEqual(['INV/26/1', 'MV SAMPLE STAR/987W', 'TCNU0001000', '2026-11-08', 'PENDING']);
    const status = await at('SHIPMENT_STATUS_REPORT_LIST');
    expect([status(4, 'typeCode'), status(4, 'exim'), status(4, 'service'), status(4, 'teus'), status(4, 'mbl'), status(4, 'carrier')]).toEqual(['FCLI', 'IMPORT', 'FCL', 4, 'MBL7', 'SAMPLE LINE']);
  });

  it('leaves a local amount blank when the rate is missing, unless it is the own currency', async () => {
    net.api.receipts = net.api.receipts.map((r) => ({ ...r, exchange_rate: null }));
    const [cash, cheque] = [full('CASH_COLLECTION_REPORT_LIST')[0]!, full('CHEQUE_COLLECTION_REPORT_LIST')[0]!];
    expect(cell(cash, (await loadMyReportList(cash))!, 0, 'local')).toBe('');
    expect(cell(cheque, (await loadMyReportList(cheque))!, 0, 'local')).toBe(116219.95);
    const pr = full('PAYMENT_REQUEST_LIST')[0]!;
    expect(cell(pr, (await loadMyReportList(pr))!, 0, 'drLocal')).toBe(2300);
  });

  it('keeps to the chosen dates and branch', async () => {
    const code = full('SHIPMENT_STATUS_REPORT_LIST')[0]!;
    const d = (await loadMyReportList(code, { from_date: '2026-11-01', to_date: '2026-11-30' }))!;
    expect(numbers(code, d)).not.toContain(11);
    expect(d.period).toBe('1-Nov-26 To 30-Nov-26');
    expect(numbers(code, (await loadMyReportList(code, { branch_id: OTHER_BRANCH }))!)).toEqual([2]);
    expect(numbers(code, (await loadMyReportList(code, { branch_id: BRANCH }))!)).not.toContain(2);
    await expect(loadMyReportList(code, { from_date: '2026-12-02', to_date: '2026-12-01' })).rejects.toThrow(/after To Date/);
  });

  it('refuses a list whose deciding field the service does not send', async () => {
    net.api.hidden = ['ata', 'onboard_date', 'is_dg'];
    await expect(loadMyReportList(full('JOB_ATA_NOT_UPDATED_LIST')[0]!)).rejects.toThrow(/does not return the ATA/);
    await expect(loadMyReportList(full('EXPORT_SHIPMENTS_DEPARTED_BUT_NOT_CONFIRMED_ON_BOARD_LIST')[0]!)).rejects.toThrow(/on board date/);
    await expect(loadMyReportList(full('SHIPMENTS_LIST_IMCO_LIST')[0]!)).rejects.toThrow(/dangerous goods/);
  });
  it('shows a failed request instead of a wrong list', async () => {
    net.api.failing = /charges$|milestones$/;
    await expect(loadMyReportList(full('SHIPMENTS_WITH_NO_COST_CHARGES_LIST')[0]!)).rejects.toThrow('Forbidden resource');
    await expect(loadMyReportList(full('PENDING_SHIPMENTS_FOR_CARGO_ARRIVAL_NOTICE_LIST')[0]!)).rejects.toThrow('Forbidden resource');
  });

  it.each(CODES)('%s prints its own headings with some, many and no records', async (code) => {
    const { cols, title } = myReportListFor(code)!;
    const live = (await loadMyReportList(code))!;
    const one = (await pages(code, live, `${code}.normal`))[0]!;
    for (const c of cols) expect(squash(one.text), c.h).toContain(squash(c.h.replace('(INR)', '')));
    expect(squash(one.text)).toContain(squash(title));
    expect(one.text).not.toMatch(/FRESA|CSI19|MAAINV|INR|undefined|NaN|\{|[0-9a-f]{8}-1111/i);
    // Nothing leaves the page, and no two texts of a line run into each other.
    const lines = new Map<number, Array<{ x: number; end: number; s: string }>>();
    for (const t of one.items) {
      const x = t.transform[4]!;
      expect(x, t.str).toBeGreaterThan(8);
      expect(x + t.width, t.str).toBeLessThan(one.w - 8);
      const y = Math.round(t.transform[5]!);
      lines.set(y, [...(lines.get(y) ?? []), { x, end: x + t.width, s: t.str }]);
    }
    for (const l of lines.values()) {
      l.sort((a, b) => a.x - b.x);
      for (let i = 1; i < l.length; i += 1) expect(l[i]!.x, `${l[i - 1]!.s} | ${l[i]!.s}`).toBeGreaterThan(l[i - 1]!.end - 0.6);
    }

    const rows = Array.from({ length: 130 }, (_, i) => live.rows[i % live.rows.length]!.map((v, k) => (k === 0 ? `ROW${String(i).padStart(4, '0')}` : v)));
    const all = await pages(code, { period: live.period, rows }, `${code}.many`);
    expect(all.length).toBeGreaterThan(1);
    for (const p of all) expect(squash(p.text)).toContain(squash(cols[0]!.h));
    const text = all.map((p) => p.text).join(' ');
    for (let i = 0; i < 130; i += 1) expect(text).toContain(`ROW${String(i).padStart(4, '0')}`);
    expect(all.at(-1)!.text).toContain(`Page ${all.length} of ${all.length}`);

    const none = (await pages(code, { period: 'Up to 23-Dec-26', rows: [] }))[0]!;
    expect(squash(none.text)).toContain(squash(cols.at(-1)!.h.replace('(INR)', '')));
  });

  it.each(CODES)('%s makes a workbook in the shape of the reference', async (code) => {
    const { cols } = myReportListFor(code)!;
    const live = (await loadMyReportList(code))!;
    const { bytes, fileName } = generateMyReportListXlsx(code, live);
    if (OUT) { mkdirSync(OUT, { recursive: true }); writeFileSync(`${OUT}/${fileName}`, bytes); }
    const zip = unzipSync(bytes);
    const sheet = strFromU8(zip['xl/worksheets/sheet1.xml']!);
    expect([...sheet.matchAll(/<col /g)]).toHaveLength(cols.length);
    expect([...sheet.matchAll(/<row /g)]).toHaveLength(live.rows.length + 1);
    expect(sheet).toContain(`width="${cols[0]!.w}"`);
    expect(Object.keys(zip)).toContain('xl/styles.xml');
  });

  it('asks for all pages of a long list', async () => {
    const a = new Api();
    for (let i = 1; i <= 230; i += 1) a.add(i, { linked: false });
    net.api = a;
    expect((await loadMyReportList(full('SHIPMENT_WITH_NO_JOB_CS_LIST')[0]!))!.rows).toHaveLength(230);
    expect(a.calls.filter((c) => c.url === '/shipments')).toHaveLength(3);
  });
});
