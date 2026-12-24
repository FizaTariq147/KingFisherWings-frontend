/** Tax name and amount in words of the arrival notices, from the record. The Fresa samples say GST18 and Rupee. */
import { invoiceAmountInWords } from '@/features/invoices/utils/generateInvoicePdf';

const num = (v: unknown) => Number(String(v ?? '').replace(/[^\d.-]/g, '')) || 0;

/** "5%" for a taxed line, blank for one without tax. */
export function liveTaxRate(amount: unknown, tax: unknown): string {
  const [base, part] = [num(amount), num(tax)];
  return base > 0 && part > 0 ? `${Number(((part / base) * 100).toFixed(2))}%` : '';
}

export function liveAmountWords(total: number, currency?: string): string {
  return total > 0 && currency?.trim() ? invoiceAmountInWords(total, currency.trim()) : '';
}
