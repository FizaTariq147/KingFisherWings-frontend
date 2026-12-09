import { beforeEach, describe, expect, it, vi } from 'vitest';

const update = vi.fn();
const updateLine = vi.fn();
const addLine = vi.fn();
const removeLine = vi.fn();
const getById = vi.fn();
const patchShowAll = vi.fn();
const updateCharge = vi.fn();
const jobGetById = vi.fn();
const updateSeaFclDetails = vi.fn();

vi.mock('@/features/invoices/services/invoice.service', () => ({
  invoiceService: {
    getById: (...args: unknown[]) => getById(...args),
    update: (...args: unknown[]) => update(...args),
    updateLine: (...args: unknown[]) => updateLine(...args),
    addLine: (...args: unknown[]) => addLine(...args),
    removeLine: (...args: unknown[]) => removeLine(...args),
  },
}));

vi.mock('@/features/jobs/services/job.service', () => ({
  jobService: {
    getById: (...args: unknown[]) => jobGetById(...args),
    patchShowAll: (...args: unknown[]) => patchShowAll(...args),
    updateCharge: (...args: unknown[]) => updateCharge(...args),
    updateSeaFclDetails: (...args: unknown[]) => updateSeaFclDetails(...args),
    update: vi.fn(),
    updateSeaLclDetails: vi.fn(),
  },
}));

import {
  formatEditValuesFromPdfData,
  saveFormatEditValues,
  toApiDate,
} from './saveFormatEditValues';

describe('saveFormatEditValues helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getById.mockResolvedValue({ job_id: 'job-1' });
    jobGetById.mockResolvedValue({ job_type: 'SEA_FCL' });
  });

  it('toApiDate parses layout and ISO dates', () => {
    expect(toApiDate('2026-12-09')).toBe('2026-12-09');
    expect(toApiDate('09-DEC-2026')).toBe('2026-12-09');
    expect(toApiDate('9-Dec-26')).toBe('2026-12-09');
    expect(toApiDate('')).toBeUndefined();
    expect(toApiDate('not-a-date')).toBeUndefined();
  });

  it('formatEditValuesFromPdfData prefills party and charge lines', () => {
    const values = formatEditValuesFromPdfData({
      invoiceNumber: 'INV/1',
      invoiceDate: '09-DEC-2026',
      shipperLines: ['Acme Shipper LLC', 'Dubai'],
      consigneeLines: ['Beta Consignee'],
      lines: [
        { id: 'line-1', description: 'Freight', qty: '1', rate: '100.00', amount: '100.00' },
      ],
    });
    expect(values.invoiceNumber).toBe('INV/1');
    expect(values.shipper).toContain('Acme Shipper LLC');
    expect(values.consignee).toBe('Beta Consignee');
    expect(values.lines[0]?.id).toBe('line-1');
    expect(values.lines[0]?.description).toBe('Freight');
  });

  it('saves amount-derived unit_price when rate unchanged; skips Invoice No; ports as names only', async () => {
    update.mockResolvedValue({});
    updateLine.mockResolvedValue({});
    patchShowAll.mockResolvedValue({});
    updateSeaFclDetails.mockResolvedValue({});

    const previous = formatEditValuesFromPdfData({
      invoiceNumber: 'INV/1',
      jobNumber: 'JOB/1',
      shipperLines: ['Acme'],
      lines: [
        { id: 'line-1', description: 'Freight', qty: '2', rate: '100.00', amount: '200.00' },
      ],
      pol: 'Nhava Sheva',
    });

    const values = {
      ...previous,
      invoiceNumber: 'INV/CHANGED',
      shipper: 'Acme\nDubai Free Zone',
      pol: 'Mundra',
      pod: 'Jebel Ali',
      placeOfReceipt: 'ICD',
      placeOfDelivery: 'Free Zone',
      lines: [
        { id: 'line-1', description: 'Freight', qty: '2', rate: '100.00', amount: '250.00' },
      ],
    };

    const result = await saveFormatEditValues({
      context: { invoice_id: 'inv-1', job_id: 'job-1' },
      values,
      previous: {
        invoiceNumber: 'INV/1',
        jobNumber: 'JOB/1',
        shipperLines: ['Acme'],
        lines: [
          { id: 'line-1', description: 'Freight', qty: '2', rate: '100.00', amount: '200.00' },
        ],
      },
    });

    expect(result.skipped.some((s) => /Invoice No/i.test(s))).toBe(true);
    expect(result.skipped.some((s) => /Shipper address/i.test(s))).toBe(true);
    expect(updateLine).toHaveBeenCalledWith(
      'inv-1',
      'line-1',
      expect.objectContaining({ unit_price: 125 }),
    );
    expect(patchShowAll).toHaveBeenCalledWith(
      'job-1',
      expect.objectContaining({
        origin_port_name: 'Mundra',
        dest_port_name: 'Jebel Ali',
        shipper_name: 'Acme',
      }),
    );
    const showAllArg = patchShowAll.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(showAllArg.origin_port_code).toBeUndefined();
    expect(showAllArg.dest_port_code).toBeUndefined();
  });

  it('removes invoice lines dropped from the panel', async () => {
    removeLine.mockResolvedValue(undefined);
    const result = await saveFormatEditValues({
      context: { invoice_id: 'inv-1' },
      values: {
        ...formatEditValuesFromPdfData({}),
        currencyCode: 'AED',
        lines: [{ description: '', qty: '', rate: '', amount: '' }],
      },
      previous: {
        currencyCode: 'AED',
        lines: [
          { id: 'gone-1', description: 'Old', qty: '1', rate: '10', amount: '10' },
        ],
      },
    });
    expect(removeLine).toHaveBeenCalledWith('inv-1', 'gone-1');
    expect(result.saved.some((s) => /invoice lines/i.test(s))).toBe(true);
  });
});
