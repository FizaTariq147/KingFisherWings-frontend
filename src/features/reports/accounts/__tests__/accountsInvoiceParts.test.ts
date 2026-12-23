import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ open: vi.fn(), invoice: vi.fn() }));
vi.mock('@/features/arApAging/services/arApAging.service', () => ({ arApAgingService: { getArOpenItems: api.open } }));
vi.mock('@/features/invoices/services/invoice.service', () => ({ invoiceService: { getById: api.invoice } }));

import type { AccountsFace } from '../accountsFace.types';
import { loadOutstanding, outstandingFor } from '../finance/loadAccountsFinance';
import { generateAccountsFacePdf } from '../generateAccountsFacePdf';
// @ts-expect-error build tool without type declarations
import { readReference } from '../../../../../tools/reports/accounts/read-reference.mjs';
import { ACCOUNTS_CASES } from './accountsCases';

const PARTY = '11111111-1111-4111-8111-111111111111';
const THIS = '22222222-2222-4222-8222-222222222222';
const OTHER = '33333333-3333-4333-8333-333333333333';
const FACES = import.meta.glob<{ default: AccountsFace }>('../faces/*.json', { eager: true });
type Page = { pages: number; runs: Array<{ t: string }> };
const pagesOf = async (face: string, name: string): Promise<string[]> => {
  const bytes = new Uint8Array(await (await generateAccountsFacePdf(face, ACCOUNTS_CASES.find((c) => c.name === name)!.data)).arrayBuffer());
  const first = readReference(bytes, 0) as Page;
  return Array.from({ length: first.pages }, (_, i) => (readReference(bytes, i) as Page).runs.map((r) => r.t).join('\n'));
};

describe('unpaid invoices under an invoice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.open.mockResolvedValue({ currencyCode: 'AED', items: [
      { id: THIS, number: 'INV/1', invoiceDate: '2026-12-01', totalAmount: 100, balanceDue: 100, currencyCode: 'AED' },
      { id: OTHER, number: 'INV/2', invoiceDate: '2026-11-01', totalAmount: 50, balanceDue: 40, currencyCode: 'AED' },
    ] });
    api.invoice.mockResolvedValue({ party_id: PARTY });
  });
  it('is loaded for exactly the designs that print it', () => {
    for (const [path, m] of Object.entries(FACES)) expect(outstandingFor(path.slice(9, -5)), path).toBe(m.default.outstanding);
  });
  it('leaves out the invoice being printed, or includes it, as the design does', async () => {
    const others = await loadOutstanding('others', { invoice_id: THIS });
    expect(api.open).toHaveBeenCalledWith({ party_id: PARTY });
    expect(others?.rows.map((r) => [r.voucher, r.currency, r.os])).toEqual([['INV/2', 'AED', '40.00']]);
    expect(others?.aging).toMatchObject({ currency: 'AED', os: '40.00' });
    expect((await loadOutstanding('all', { invoice_id: THIS }))?.rows.map((r) => r.voucher)).toEqual(['INV/2', 'INV/1']);
  });
  it('shows a failed request instead of printing an empty list', async () => {
    api.open.mockRejectedValue(new Error('offline'));
    await expect(loadOutstanding('all', { party_id: PARTY })).rejects.toThrow('offline');
  });
});

describe('charges and references', () => {
  it('prints the tax as the last charge line, so the lines add up to the total', async () => {
    const [page] = await pagesOf('STANDARD_INVOICE_FCY_RPM_REF_486', 'normal');
    expect(page).toContain('VAT 5%');
    expect(page!.match(/^12,000\.00$/gm)).toHaveLength(3);
    expect(page!.match(/^150\.00$/gm)).toHaveLength(3);
    expect(page!.match(/^7\.50$/gm)).toHaveLength(2);
    expect(page!.match(/^12,157\.50$/gm)).toHaveLength(1);
  });
  it('prints the container, not the master bill, under AWB / HBL / CONTR NO', async () => {
    for (const face of ['STANDARD_INVOICEUSA_RPM_REF_412', 'INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA']) {
      const [page] = await pagesOf(face, 'normal');
      expect(page, face).toContain("HBL98630 / TEMU8930412, 40' HC");
      expect(page, face).not.toContain('MBL128932');
    }
  });
});

describe('invoices of several parts', () => {
  it('prints one invoice per copy name with running page numbers', async () => {
    const pages = await pagesOf('FG_STANDARD_TAX_INVOICE_FORMAT22_RPM_REF_1425', 'normal');
    expect(pages.map((p) => /(FILE|ACCOUNT|CUSTOMER) COPY/.exec(p)?.[0])).toEqual(['FILE COPY', 'ACCOUNT COPY', 'CUSTOMER COPY']);
    pages.forEach((p, i) => expect(p).toContain(`Page ${i + 1} of 3`));
  });
  it('prints the arrival notice ahead of its invoice', async () => {
    const pages = await pagesOf('FG_STANDARD_TAX_INVOICE_FORMAT16_CUM_AN_RPM_REF_1186', 'normal');
    expect(pages).toHaveLength(2);
    expect(pages[0]).toContain('CARGO ARRIVAL NOTICE');
    expect(pages[0]).toContain('Page 1 of 2');
    expect(pages[1]).toContain('TAX INVOICE');
    expect(pages[1]).toContain('Page 2 of 2');
  });
  it('continues a long list of unpaid invoices on further pages without losing a row', async () => {
    const text = (await pagesOf('SIMPLE_INVOICE_INDIA_WITH_OS_RPM_REF_767', 'multi-page')).join('\n');
    for (let i = 101; i <= 160; i += 1) expect(text).toContain(`INV/26/${String(i).padStart(5, '0')}`);
  });
});
