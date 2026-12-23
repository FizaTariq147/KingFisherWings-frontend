import { describe, expect, it, vi } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const api = vi.hoisted(() => ({ list: vi.fn(), job: vi.fn() }));
vi.mock('@/features/operations/services/operations.service', () => ({ operationsService: { listJobNotInvoicedDo: api.list } }));
vi.mock('@/features/jobs/services/job.service', () => ({ jobService: { getById: api.job } }));

import { buildJobNotInvoiced } from '../finance/buildAccountsFinance';
import { loadJobNotInvoiced } from '../finance/loadAccountsFinance';
import { generateAccountsFacePdf } from '../generateAccountsFacePdf';

const uuid = (n: number) => `11111111-1111-4111-8111-${String(n).padStart(12, '0')}`;
vi.setConfig({ testTimeout: 60_000 });

const jobRow = (i: number, over: Record<string, unknown> = {}) => ({
  job_id: uuid(i), job_number: `JOB/FE/11/26/${String(i).padStart(5, '0')}`, job_date: '2026-11-20', client_name: 'Sample Trading', shipment_numbers: [`SHP/26/${i}`],
  department_name: 'FCL EXPORT', origin_port_name: 'JEBEL ALI, UNITED ARAB EMIRATES', dest_port_name: 'KARACHI, PAKISTAN', uninvoiced_sale: 1000 + i, cost: 500, currency_code: 'AED', ...over,
});
async function pages(rows: Record<string, unknown>[]) {
  const finance = buildJobNotInvoiced(rows, new Map(), '01-NOV-26 To 30-NOV-26');
  const blob = await generateAccountsFacePdf('AR_JOB_NOT_INVOICE_REPORT_FORMAT', { entityBound: true, companyName: 'Test Logistics LLC', printedBy: 'ops@example.com', printedDate: '23-Dec-26', finance });
  const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()), useSystemFonts: true }).promise;
  return Promise.all(Array.from({ length: doc.numPages }, async (_, i) => (await (await doc.getPage(i + 1)).getTextContent()).items.map((t) => ('str' in t ? t.str : '')).join(' ').replace(/\s+/g, ' ')));
}

describe('AR Job Not Invoice', () => {
  it('reads every page and completes missing columns from the job record', async () => {
    api.list.mockImplementation(async ({ page }: { page: number }) => ({ items: [page === 1 ? jobRow(1) : { job_id: uuid(2), job_number: 'J2', uninvoiced_amount: '2,500.5', currency_code: 'AED' }], meta: { totalPages: 2 } }));
    api.job.mockResolvedValue({ client_name: 'From Job', job_date: '2026-11-02', shipment_number: 'S2', job_type: 'SEA_FCL_EXPORT', origin_port_code: 'AEJEA', dest_port_code: 'PKKHI' });
    const data = await loadJobNotInvoiced({ from_date: '2026-11-01', to_date: '2026-11-30' });
    expect(api.list).toHaveBeenCalledTimes(2);
    expect(data.rows[0]).toMatchObject({ party: 'Sample Trading', date: '20-NOV-26', sale: '1,001.00', cost: '500.00' });
    expect(data.rows[1]).toEqual({ party: 'From Job', job: 'J2', date: '02-NOV-26', shipment: 'S2', department: 'FCL EXPORT', pol: 'AEJEA', pod: 'PKKHI', sale: '2,500.50', cost: '' });
    expect(data.text).toEqual({ period: '01-NOV-26 To 30-NOV-26', amountCurrency: ' (AED)' });
  });

  it('names the currency in each cell when the jobs differ', () => {
    const { rows, text } = buildJobNotInvoiced([jobRow(1), jobRow(2, { currency_code: 'USD' })], new Map(), '');
    expect(text.amountCurrency).toBe('');
    expect(rows.map((r) => r.sale)).toEqual(['AED 1,001.00', 'USD 1,002.00']);
  });

  it('prints the nine reference columns, long names in full, and no sample jobs', async () => {
    const client = 'Sample Global Industrial Machinery Manufacturing and Trading Company Private Limited ENDOFNAME';
    const [page] = await pages([jobRow(1, { client_name: client, origin_port_name: 'NHAVA SHEVA (JAWAHARLAL NEHRU), INDIA ENDPOL', uninvoiced_sale: 98765432.1 })]);
    for (const t of ['TEST LOGISTICS LLC', 'Client', 'Job No', 'Job Date', 'Shipment No', 'Department', 'POL Name', 'POD Name', 'Sale Amount (AED)', 'Cost Amount (AED)', 'ENDOFNAME', 'ENDPOL', '98,765,432.10']) expect(page!.toUpperCase()).toContain(t.toUpperCase());
    expect(page).not.toMatch(/CEXP|4G LOGISTICS|INR|FRESA/i);
  });

  it('repeats the headings and prints every job over several pages', async () => {
    const all = await pages(Array.from({ length: 90 }, (_, i) => jobRow(i + 1)));
    expect(all.length).toBeGreaterThan(1);
    expect(all.every((p) => p.includes('Shipment No'))).toBe(true);
    const text = all.join(' ');
    for (let i = 1; i <= 90; i += 1) expect(text).toContain(`JOB/FE/11/26/${String(i).padStart(5, '0')}`);
  });

  it('prints an empty list when no job is waiting', async () => {
    const [page] = await pages([]);
    expect(page).toContain('Shipment No');
    expect(page).not.toMatch(/CEXP|undefined|\{/);
  });
});
