import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeApi } from './fakeApi';

const net = vi.hoisted(() => ({ api: undefined as unknown as FakeApi }));
vi.mock('@/lib/axios', () => ({ axiosInstance: { get: (u: string, c?: never) => net.api.get(u, c) } }));
vi.mock('@/lib/wakeApi', () => ({ withGatewayRetry: (f: () => unknown) => f() }));
vi.mock('@/features/masters/services/master.service', () => ({ masterService: { list: (p: string) => net.api.master.list(p), getById: (p: string, i: string) => net.api.master.getById(p, i) } }));
vi.mock('@/features/parties/services/party.service', () => ({ partyService: { list: () => net.api.party.list(), getById: (i: string) => net.api.party.getById(i) } }));
vi.mock('@/features/users/services/user.service', () => ({ userService: { list: async () => ({ users: [], meta: { totalPages: 1 } }) } }));
vi.mock('@/features/organization/services/organization.service', () => ({ organizationService: { getProfile: async () => ({ base_currency: 'AED' }) } }));

import { loadMyReportForm, MY_REPORT_FORM_CODES } from '../loadMyReportForm';
import { generateMyReportFormPdf, isMyReportForm, type MyReportForm } from '../myReportForms';
import { FakeApi as Api, uuid } from './fakeApi';
import { faults, has, readPages } from './pdfText';

vi.setConfig({ testTimeout: 60_000 });
const OUT = process.env.MY_REPORTS_OUT;
const SAMPLE = /fresa|4G LOGISTICS|AL NASER|CHENNAI|CEXP\d|MAEU9812|SAFMARINE|MSC MARINA|FRESATECH|98000001|50013805264|kolkata/i;
const job = (n: number) => ({ job_id: uuid(2, n) });
const TYPE: Record<string, number> = { PRE_ALERT_AIR_REPORT_FORMAT: 40 };
const open = (code: string) => job(TYPE[code] ?? 20);

/** Job 20: LCL import with `houses` shipments and `boxes` containers. Job 40: air export. */
function api(houses = 3, boxes = 2): FakeApi {
  const a = new Api();
  for (const [n, type] of [[20, 'SEA_LCL_IMPORT'], [40, 'AIR_EXPORT']] as const) {
    a.add(n, { type, boxes: n === 20 ? boxes : 0, unpack: '2026-11-28', stuffed: '2026-11-08', agent: true, mrn: 'MRN20', client: 0 });
    const first = a.shipments[a.shipments.length - 1]!;
    Object.assign(first, { marks_numbers: 'ORDER 7781\nCARTON 1-20', remarks: 'HANDLE WITH CARE', hbl_date: '2026-11-07', por_port_id: uuid(7, 2), pof_port_id: uuid(7, 0) });
    for (let i = 1; i < houses; i += 1) {
      const id = uuid(1, n * 100 + i);
      a.shipments.push({ ...first, id, shipment_number: `SHP/26/${n}${String(i).padStart(3, '0')}`, hbl_number: `HBL${n}-${i}`, pieces: 5 * i, gross_weight: 100 * i, volume_cbm: i, pof_port_id: uuid(7, i % 2 ? 3 : 0), remarks: i === 1 ? 'TRANSSHIPMENT DO' : '' });
      a.charges.set(id, [{ description: 'DELIVERY ORDER CHARGES', quantity: 1, unit_price: 100, currency_code: 'AED', is_cost: false, tax_amount: 5 }]);
    }
    const j = a.jobs[a.jobs.length - 1]!;
    Object.assign(j, { customer_remarks: 'CALL BEFORE DELIVERY', customs_refs: [{ sb_number: 'SB-551', sb_date: '2026-11-09' }], shipper_id: uuid(6, 1), consignee_id: uuid(6, 2) });
    (a.boxes.get(j.id as string) ?? []).forEach((b, i) => Object.assign(b, { packages: 10 + i, seal_number: `SL${1000 + i}`, net_weight: 8500, volume_weight: 20 }));
    a.charges.set(j.id as string, [
      { id: 'c1', description: 'OCEAN FREIGHT', unit: 'PER CBM', quantity: 2, unit_price: 1000, currency_code: 'USD', exchange_rate: 3.6725, is_cost: false, party_name: 'Northwind Foods LLC', updated_at: '2026-11-15T09:00:00Z', updated_by: { email: 'ops@example.com' } },
      { id: 'c2', description: 'OCEAN FREIGHT', unit: 'PER CBM', quantity: 2, unit_price: 800, currency_code: 'USD', exchange_rate: 3.6725, is_cost: true, party_name: 'Harbour Agents BV' },
      { id: 'c3', description: 'CUSTOMS CHARGES', unit: 'PER SHIPMENT', quantity: 1, unit_price: 500, currency_code: 'AED', is_cost: true, party_name: 'Desert Star Textiles' },
    ]);
  }
  return a;
}

async function pages(code: string, forms?: MyReportForm[], name?: string) {
  const blob = await generateMyReportFormPdf(code, { entityBound: true, companyName: 'Test Logistics LLC', companyAddress: 'Office 12, Sample Tower\nDubai, UAE', companyPhone: '+971 4 555 0000', companyEmail: 'info@example.com', companyWeb: 'www.example.com', printedBy: 'ops@example.com', printedDate: '23-Dec-26 10:00 AM' }, forms);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (OUT && name) { mkdirSync(OUT, { recursive: true }); writeFileSync(`${OUT}/${code}-${name}.pdf`, bytes); }
  return readPages(bytes);
}

/** What has to be on each form for the first shipment of the sample job. */
const WANT: Record<string, string[]> = {
  BOOKING_CONFIRMATION_REPORT_FORMAT_1_BOOKING_CONFIRMATION: ['BOOKING CONFIRMATION - Shipment No - SHP/26/00020', 'Harbour Agents BV', 'HBL20', 'FOB', '10-NOV-26', 'TCNU0020000', '9,000.00'],
  BOOKING_CONFIRMATION_REPORT_FORMAT_2_BOOKING_CONFIRMATION: ['SHP/26/00020 / 05-NOV-26', 'Northwind Foods LLC', 'Office 101', '987W / MV SAMPLE STAR', '9,000.000', 'SAMPLE LINE'],
  CONTAINER_LOAD_PLAN_REPORT_20FORMAT: ['CONTAINER LOAD PLAN', 'HBL20-1', '(SH) Northwind Foods LLC', 'ORDER 7781', '1,820.500', 'MBL20'],
  CONTAINER_LOAD_PLAN_REPORT_FORMAT: ['CONTAINER LOAD PLAN', 'HBL20-2', '(NT) Blue Dune Retail', '1,820.500'],
  CONTAINER_OUTTURN_REPORT_FORMAT: ['CONTAINER OUTTURN REPORT', '28-NOV-26', 'TCNU0020000 / 40HC', 'SL1000, SL1001', '1,820.500', '45'],
  CONTAINER_UNLOAD_PLAN_REPORT_FORMAT: ['CONTAINER UNLOAD PLAN', '2 X 40HC', '1,820.50', 'SPARE PARTS'],
  DAILY_STATUS_REPORT_FORMAT_1: ['DAILY STATUS REPORT', 'JOB/FI/11/26/00020', 'MBL20', '10-NOV-26', 'ROTTERDAM'],
  DAILY_STATUS_REPORT_FORMAT_2: ['DAILY STATUS REPORT', 'HBL20-1', '1,520.500', 'Northwind Foods LLC'],
  FREIGHT_MANIFEST_FOR_GROUPAGE_IMPORTS_LCL_REPORT_20FORMAT: ['FREIGHT MANIFEST / MBL No - MBL20', 'SL1001', 'Total Charges: 105.00 (100.00 + VAT 5.00)', '7,555.00', 'AED Seven Thousand Five Hundred', 'CALL BEFORE DELIVERY', 'Charges (AED)', '1,820.50'],
  JOB_CARD_REPORT_FORMAT: ['JOB CARD / JOB NO - JOB/FI/11/26/00020', 'Amna Khan', '7,345.00', '5,876.00', '1,469.00', '6,376.00', '969.00', '3.672500', 'Desert Star Textiles', 'CALL BEFORE DELIVERY'],
  LOADING_CONFIRMATION_REPORT_FORMAT: ['LOADING CONFIRMATION - Shipment No - SHP/26/00020', 'SL1000', 'SB-551', '08-NOV-26', 'MV SAMPLE STAR'],
  PRE_ALERT_AIR_REPORT_FORMAT: ['PRE-ALERT / MAWB NO - MBL40', 'HBL40-2', '1,840.50', 'CALL BEFORE DELIVERY', 'Terms and Conditions'],
  PRE_ALERT_TO_CLIENT_REPORT_FORMAT: ['PRE ALERT TO CLIENT - SHIPMENT NO - SHP/26/00020', 'HBL20 / 07-NOV-26', 'Blue Dune Retail', '1,520.500'],
  TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_REF: ['TDR No : HBL20', '2 X 40HC (TEU : 4)', 'TCNU0020001', 'Harbour Agents BV', 'LCL'],
  TRANSSHIPMENT_LIST_REPORT_FORMAT: ['TRANSHIPMENT LIST', 'MRN20', 'HBL20-1', 'ROTTERDAM', 'TRANSSHIPMENT DO'],
};

describe('MY REPORTS forms', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T10:00:00Z') }); net.api = api(); });

  it('covers the 15 PDF references and nothing else', () => {
    const files = readdirSync('src/features/reports/myReports/forms').map((f) => f.replace('.json', '')).sort();
    expect(files).toEqual([...MY_REPORT_FORM_CODES].sort());
    expect(files).toHaveLength(15);
    expect(isMyReportForm('BOOKING_CONFIRMATION_REPORT_FORMAT_1')).toBe(true);
    expect(isMyReportForm('BOOKING_CONFIRMATION_REPORT_FORMAT_3')).toBe(false);
    expect(Object.keys(WANT).sort()).toEqual(files);
  });

  it.each([1, 2])('Booking Confirmation %i prints the same document under its short code', async (n) => {
    const code = `BOOKING_CONFIRMATION_REPORT_FORMAT_${n}`;
    net.api = api();
    const [short, full] = [await loadMyReportForm(code, job(20)), await loadMyReportForm(`${code}_BOOKING_CONFIRMATION`, job(20))];
    expect(short).toEqual(full);
    expect((await pages(code, short)).map((p) => p.text)).toEqual((await pages(`${code}_BOOKING_CONFIRMATION`, full)).map((p) => p.text));
  });

  describe.each(MY_REPORT_FORM_CODES)('%s', (code) => {
    it('prints the live record without sample values', async () => {
      const forms = await loadMyReportForm(code, open(code));
      const ps = await pages(code, forms, 'live');
      expect(has(ps, 'Test Logistics LLC', ...WANT[code]!)).toEqual([]);
      expect(ps.map((p) => p.text).join(' ')).not.toMatch(SAMPLE);
      expect(ps.map((p) => p.text).join(' ')).not.toMatch(/undefined|NaN|\{\w+\}|Invalid|[0-9a-f]{8}-1111/);
      expect(faults(ps)).toEqual([]);
    });
    it('prints blank when nothing is open', async () => {
      const forms = await loadMyReportForm(code, {});
      expect(forms).toBeUndefined();
      const ps = await pages(code, forms, 'blank');
      expect(ps).toHaveLength(1);
      const text = ps[0]!.text;
      expect(text).toContain('Test Logistics LLC');
      expect(text).not.toMatch(SAMPLE);
      expect(text).not.toMatch(/undefined|NaN|\{\w+\}|\d,\d{3}/);
      expect(faults(ps)).toEqual([]);
    });
    it('keeps long names and texts readable', async () => {
      const long = 'STC: ELECTRICAL SWITCHGEAR PANELS WITH ACCESSORIES AND SPARE PARTS FOR THE POWER STATION PROJECT PHASE TWO';
      net.api.shipments.forEach((s) => Object.assign(s, { shipper_id: uuid(6, 0), consignee_id: uuid(6, 0), customer_id: uuid(6, 0), notify_party_id: uuid(6, 0), delivery_agent_id: uuid(6, 0), commodity: `${long}\nHS CODE 8537.10\nFREE TIME 14 DAYS`, marks_numbers: 'PROJECT/POWER/STATION/PHASE-TWO/CASE-001-TO-120', gross_weight: 12345678.912, volume_cbm: 12345.678, vessel_name: 'EVER GIVEN INTERNATIONAL PIONEER EXPRESS' }));
      net.api.jobs.forEach((j) => Object.assign(j, { client_id: uuid(6, 0), commodity: long, vessel_name: 'EVER GIVEN INTERNATIONAL PIONEER EXPRESS' }));
      const ps = await pages(code, await loadMyReportForm(code, open(code)), 'long');
      expect(faults(ps)).toEqual([]);
      if (!/OUTTURN/.test(code)) expect(has(ps, 'ENDOFNAME')).toEqual([]);
      // The figures are in the base currency, also in headings of columns that were moved.
      if (/^FREIGHT/.test(code)) { expect(has(ps, 'Charges (AED)')).toEqual([]); expect(ps.map((p) => p.text).join(' ')).not.toContain('(USD)'); }
    });
    it('continues over pages with many records', async () => {
      net.api = api(45, 45);
      const one = /^(BOOKING|LOADING|PRE_ALERT_TO)/.test(code);
      const ctx = one ? { shipment_id: uuid(1, 20) } : open(code);
      const ps = await pages(code, await loadMyReportForm(code, ctx), 'many');
      expect(faults(ps)).toEqual([]);
      const n = TYPE[code] ?? 20;
      if (!one && !/^(JOB_CARD|TERMINAL|TRANSS|DAILY_STATUS_REPORT_FORMAT_1)/.test(code)) expect(has(ps, ...Array.from({ length: 44 }, (_, i) => `HBL${n}-${i + 1}`))).toEqual([]);
      if (/^(BOOKING|LOADING|TERMINAL)/.test(code)) expect(has(ps, ...Array.from({ length: 45 }, (_, i) => `TCNU0020${String(i).padStart(3, '0')}`))).toEqual([]);
      if (!/^(JOB_CARD|PRE_ALERT_TO)/.test(code)) expect(ps.length).toBeGreaterThan(1);
      if (/OUTTURN|LOAD_PLAN/.test(code)) expect(ps.every((p) => /BL No\./.test(p.text))).toBe(true);
    });
  });

  it('prints one confirmation per shipment of an open job, and one only for an open shipment', async () => {
    const code = 'PRE_ALERT_TO_CLIENT_REPORT_FORMAT';
    expect(await loadMyReportForm(code, job(20))).toHaveLength(3);
    const own = await loadMyReportForm(code, { shipment_id: uuid(1, 2001) });
    expect(own).toHaveLength(1);
    expect(own![0]!.text.hbl).toBe('HBL20-1');
  });
  it('lists only goods that travel on in the transhipment list', async () => {
    const [form] = (await loadMyReportForm('TRANSSHIPMENT_LIST_REPORT_FORMAT', job(20)))!;
    expect(form!.tables.charges!.map((r) => r.hbl)).toEqual(['HBL20-1']);
    expect(form!.sums!.b1).toBe('5');
  });
  it('does not total charges whose exchange rate is missing', async () => {
    net.api.charges.get(uuid(1, 20))!.forEach((c) => { delete c.exchange_rate; });
    const [form] = (await loadMyReportForm('FREIGHT_MANIFEST_FOR_GROUPAGE_IMPORTS_LCL_REPORT_20FORMAT', job(20)))!;
    expect(form!.text.total).toBe('');
    expect(form!.text.totalWords).toBe('');
  });
  it('reports on the client of the open record, within the period', async () => {
    const code = 'DAILY_STATUS_REPORT_FORMAT_2';
    net.api.add(50, { client: 1 });
    expect((await loadMyReportForm(code, { party_id: uuid(6, 1) }))![0]!.tables.charges).toHaveLength(1);
    expect((await loadMyReportForm(code, job(20)))![0]!.tables.charges).toHaveLength(6);
    expect((await loadMyReportForm(code, job(20), { from_date: '2027-01-01' }))![0]!.tables.charges).toHaveLength(0);
    await expect(loadMyReportForm(code, job(20), { from_date: '2027-01-02', to_date: '2027-01-01' })).rejects.toThrow('is after To Date');
  });
  it('shows the reason when the service refuses', async () => {
    net.api.failing = /charges$/;
    await expect(loadMyReportForm('JOB_CARD_REPORT_FORMAT', job(20))).rejects.toThrow('Forbidden resource');
    net.api.failing = /^\/jobs\//;
    await expect(loadMyReportForm('CONTAINER_LOAD_PLAN_REPORT_FORMAT', job(20))).rejects.toThrow('Forbidden resource');
  });
});
