/** MY REPORTS entries for which Fresa publishes no reference: live values or blanks in their own layout, never the stored sample. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeApi, uuid } from './fakeApi';
import { faults, has, readPages } from './pdfText';

const net = vi.hoisted(() => ({ api: undefined as unknown as FakeApi }));
vi.mock('@/lib/axios', () => ({ axiosInstance: { get: (url: string, o?: { params?: Record<string, unknown> }) => net.api.get(url, o) } }));
vi.mock('@/lib/wakeApi', () => ({ withGatewayRetry: (f: () => unknown) => f() }));
vi.mock('@/features/masters/services/master.service', () => ({ masterService: { list: (p: string) => net.api.master.list(p), getById: (p: string, i: string) => net.api.master.getById(p, i) } }));
vi.mock('@/features/parties/services/party.service', () => ({ partyService: { list: () => net.api.party.list(), getById: (i: string) => net.api.party.getById(i) } }));
vi.mock('@/features/users/services/user.service', () => ({ userService: { list: async () => ({ users: [], meta: { totalPages: 1 } }) } }));
vi.mock('@/features/organization/services/organization.service', () => ({ organizationService: { getProfile: async () => ({ base_currency: 'AED' }) } }));

import { resolveAnyFormatUiLayout } from '../../data/resolveAnyFormatUiLayout';
import { mergeInvoiceFormatDemo } from '../../utils/mergeInvoiceFormatDemo';
import { loadMyReportForm } from '../loadMyReportForm';
import { loadMyReportPlainList } from '../loadMyReportList';
import { generateMyReportPlainPdf, isMyReportForm, type MyReportForm } from '../myReportForms';
import { isMyReportPlain, isMyReportPlainList } from '../myReportPlain';

const OUT = process.env.MY_REPORTS_OUT;
const range = (family: string, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `${family}_REPORT_FORMAT_${from + i}`);
const SHIPMENT = [...range('BOOKING_CONFIRMATION', 3, 10), ...range('DAILY_STATUS', 3, 22), ...range('PRE_ALERT', 1, 12)];
const LISTS = [...range('JOB_STATUS_LIST', 1, 20), ...range('PENDING_SHIPMENTS_LIST', 1, 25)];
const SAMPLE = /4G LOGISTICS|AL NASER|GULF FREIGHT|B\/EXP|MBLCOPY|PLMAAJEA|ABCU9877666|SL988888|EVERGREEN|CHENNAI|VALVE|18,000\.000|24\.000|10-FEB-19|-JAN-19|LIST-001|All Branches|Operations|sample preview|layout preview|format sample|fresa/i;
const LONG = 'Sample Global Industrial Machinery Manufacturing and Trading Company Private Limited ENDOFNAME';

function api(jobs = 2, boxes = 2): FakeApi {
  const a = new FakeApi();
  a.add(20, { type: 'SEA_LCL_IMPORT', boxes, client: 0 });
  Object.assign(a.shipments[0]!, { remarks: 'HANDLE WITH CARE', commodity: 'SPARE PARTS\nFOR MACHINES' });
  for (let i = 1; i < jobs; i += 1) a.add(20 + i, { type: i % 2 ? 'AIR_EXPORT' : 'SEA_FCL_EXPORT', client: i % 3 });
  return a;
}
const shown = (code: string, form?: MyReportForm, extra = {}) => {
  const layout = resolveAnyFormatUiLayout(code)!;
  return { layout, made: mergeInvoiceFormatDemo(layout, { entityBound: true, companyName: 'Test Logistics LLC', myReportForms: form ? [form] : undefined, ...extra }) };
};

vi.setConfig({ testTimeout: 60_000 });

describe('MY REPORTS entries without a reference', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T10:00:00Z') }); net.api = api(); });

  it('are the 85 entries that have no layout of their own from Fresa', () => {
    expect([...SHIPMENT, ...LISTS]).toHaveLength(85);
    expect([...SHIPMENT, ...LISTS].filter((c) => !isMyReportPlain(c) || isMyReportForm(c))).toEqual([]);
    expect(LISTS.every(isMyReportPlainList) && !SHIPMENT.some(isMyReportPlainList)).toBe(true);
    expect(['BOOKING_CONFIRMATION_AIR_REPORT_FORMAT', 'HBL_DRAFT_REPORT_FORMAT_3', 'INVOICE_REPORT_FORMAT_3'].some(isMyReportPlain)).toBe(false);
  });

  it.each([...SHIPMENT, ...LISTS])('%s prints blanks when nothing is open', (code) => {
    const { layout, made } = shown(code);
    expect(JSON.stringify(made.demo)).not.toMatch(SAMPLE);
    // Same captions and columns as before.
    expect(made.demo.fieldGrid?.map((f) => f.k)).toEqual(layout.demo.fieldGrid?.map((f) => f.k));
    expect(made.demo.tableHeaders).toEqual(layout.demo.tableHeaders);
    expect(made.demo.tableRows?.flat().join('')).toBe('');
    expect(made.demo.fieldGrid?.map((f) => f.v).join('')).toBe('');
  });

  it.each(SHIPMENT)('%s prints the open shipment', async (code) => {
    const forms = (await loadMyReportForm(code, { job_id: uuid(2, 20) }))!;
    expect(forms).toHaveLength(1);
    const { made } = shown(code, forms[0]);
    const value = (k: string) => made.demo.fieldGrid?.find((f) => f.k === k)?.v;
    const s = net.api.shipments[0]!;
    expect(value('Job / Shipment')).toContain(String(s.shipment_number));
    expect(value('HBL No.')).toBe(String(s.hbl_number));
    expect(value('Port of Discharge')).toBe('JEBEL ALI, UNITED ARAB EMIRATES');
    if (/^DAILY/.test(code)) { expect(value('Service Type')).toBe('LCL'); expect(value('Gross Weight')).toMatch(/^[\d,]+\.\d{3} KGS$/); }
    expect(made.demo.tableRows).toHaveLength(2);
    expect(made.demo.tableRows![0]![0]).toMatch(/^TCNU/);
    expect(made.demo.remarks).toBe('HANDLE WITH CARE');
    expect(JSON.stringify(made.demo)).not.toMatch(SAMPLE);
    expect(JSON.stringify(made)).not.toMatch(/undefined|NaN|Invalid/);
  });

  it.each(LISTS)('%s holds the live records', async (code) => {
    net.api = api(6);
    Object.assign(net.api.jobs[1]!, { status: 'CLOSED' });
    const [form] = await loadMyReportPlainList(code, {}, 'ops@example.com');
    const { made } = shown(code, form);
    const pending = /^PENDING/.test(code);
    expect(made.demo.tableRows).toHaveLength(pending ? 5 : 6);
    expect(made.demo.tableRows!.some((r) => r[3] === 'CLOSED')).toBe(!pending);
    expect(made.demo.tableRows!.map((r) => r[0])).toEqual(made.demo.tableRows!.map((_, i) => String(i + 1)));
    expect(made.demo.tableRows!.every((r) => /^JOB\//.test(r[1]!) && /^\d\d-[A-Z]{3}-26$/.test(r[4]!))).toBe(true);
    expect(made.demo.fieldGrid!.slice(0, 3).map((f) => f.v)).toEqual(['23-DEC-26', 'ALL', 'ops@example.com']);
    expect(JSON.stringify(made.demo)).not.toMatch(SAMPLE);
  });

  it('limits a list to the chosen dates and shows an empty list as empty', async () => {
    const [form] = await loadMyReportPlainList('JOB_STATUS_LIST_REPORT_FORMAT_1', { from_date: '2020-01-01', to_date: '2020-01-31' });
    expect(form!.tables.charges).toEqual([]);
    expect(form!.text.asOf).toBe('31-JAN-20');
  });

  it('does not print a currency that is not ours', () => {
    for (const code of SHIPMENT) expect(shown(code).made.blocks.some((b) => b.type === 'subtotalBar')).toBe(false);
  });

  const print = async (code: string, forms: MyReportForm[] | undefined, name: string) => {
    const layout = resolveAnyFormatUiLayout(code)!;
    const blob = await generateMyReportPlainPdf({ ...layout, name: layout.name.replace(/\d+$/, /\d+$/.exec(code)![0]) }, { entityBound: true, companyName: 'Test Logistics LLC', companyAddress: 'Office 12, Sample Tower\nDubai, UAE', companyPhone: '+971 4 555 0000', printedBy: 'ops@example.com' } as never, forms);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (OUT) { mkdirSync(OUT, { recursive: true }); writeFileSync(`${OUT}/${code}-${name}.pdf`, bytes); }
    return readPages(bytes);
  };

  it.each([...SHIPMENT, ...LISTS])('%s: printed pages with live, long and no data', async (code) => {
    const list = isMyReportPlainList(code);
    const read = async () => (list ? loadMyReportPlainList(code, {}, 'ops@example.com') : (await loadMyReportForm(code, { job_id: uuid(2, 20) }))!);
    const live = await print(code, await read(), 'live');
    expect(live).toHaveLength(1);
    expect(faults(live)).toEqual([]);
    expect(has(live, 'Test Logistics LLC', 'ops@example.com', 'Page 1 of 1', ...(list ? ['JOB/FI/11/26/00020', '10-NOV-26', '23-DEC-26'] : ['TCNU0020001', '9,001.000', 'SHP/26/00020', 'HBL20', 'JEBEL ALI, UNITED ARAB EMIRATES', 'HANDLE WITH CARE']))).toEqual([]);

    net.api = api(70, 60);
    net.api.shipments.forEach((s) => Object.assign(s, { shipper_name: LONG, consignee_name: LONG, shipper_id: undefined, consignee_id: undefined, remarks: `${LONG} ${LONG}` }));
    const forms = await read();
    if (list) forms[0]!.tables.charges!.forEach((r) => { r.client = LONG; });
    const many = await print(code, forms, 'many');
    // The closing band stays in one piece.
    const total = many.length;
    expect(total).toBeGreaterThan(1);
    expect(faults(many)).toEqual([]);
    expect(has(many, LONG, `Page ${total} of ${total}`, ...(list ? Array.from({ length: 70 }, (_, i) => `/${String(20 + i).padStart(5, '0')}`) : Array.from({ length: 60 }, (_, i) => `TCNU00200${String(i).padStart(2, '0')}`)))).toEqual([]);
    // Column headings on every page that continues the table.
    const heading = list ? 'Customer' : 'Container No.';
    expect(many.filter((p) => (list ? /JOB\/F/ : /TCNU/).test(p.text)).every((p) => p.text.includes(heading))).toBe(true);

    const blank = await print(code, undefined, 'blank');
    expect(blank).toHaveLength(1);
    expect(faults(blank)).toEqual([]);
    for (const p of [...live, ...many, ...blank]) expect(p.text).not.toMatch(/4G LOGISTICS|AL NASER|B\/EXP|CHENNAI|VALVE|LIST-001|undefined|NaN|fresa|\bINR\b|&amp;/i);
  });

  it('prints one document for each shipment of a job', async () => {
    const first = net.api.shipments[0]!;
    net.api.shipments.push({ ...first, id: uuid(1, 900), shipment_number: 'SHP/26/00900' });
    const ps = await print('PRE_ALERT_REPORT_FORMAT_3', await loadMyReportForm('PRE_ALERT_REPORT_FORMAT_3', { job_id: uuid(2, 20) }), 'two');
    expect(ps).toHaveLength(2);
    expect(has([ps[1]!], 'SHP/26/00900')).toEqual([]);
  });
});
