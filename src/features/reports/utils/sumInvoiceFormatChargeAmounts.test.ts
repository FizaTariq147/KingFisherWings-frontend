import { describe, expect, it } from 'vitest';
import {
  formatChargeMoney,
  sumInvoiceFormatChargeAmounts,
  withTotalFromChargeLines,
} from './sumInvoiceFormatChargeAmounts';

describe('sumInvoiceFormatChargeAmounts', () => {
  it('sums one or more charge line amounts for Total', () => {
    expect(
      sumInvoiceFormatChargeAmounts([
        { amount: '1,000.00' },
        { amount: '250.50' },
        { amount: '49.50' },
      ]),
    ).toBe(1300);
    expect(formatChargeMoney(1300)).toBe('1,300.00');
  });

  it('uses qty × rate when amount is missing', () => {
    expect(sumInvoiceFormatChargeAmounts([{ qty: '2', rate: '100.00' }])).toBe(200);
  });

  it('returns undefined when there are no priced lines', () => {
    expect(sumInvoiceFormatChargeAmounts([])).toBeUndefined();
    expect(sumInvoiceFormatChargeAmounts([{ amount: '' }])).toBeUndefined();
    expect(sumInvoiceFormatChargeAmounts(undefined)).toBeUndefined();
  });

  it('withTotalFromChargeLines overwrites total with the charge sum', () => {
    const next = withTotalFromChargeLines({
      lines: [
        { amount: '100.00' },
        { amount: '50.00' },
      ],
      total: '999.00',
      subtotal: '',
    });
    expect(next.total).toBe('150.00');
    expect(next.subtotal).toBe('150.00');
  });
});
