/**
 * Sum priced charge / invoice lines for format Total fields.
 * When a format includes one or more charge lines, Total must show this sum.
 */

export type ChargeAmountLine = {
  amount?: string | number | null;
  qty?: string | number | null;
  rate?: string | number | null;
};

export function parseChargeMoney(raw?: string | number | null): number | undefined {
  if (raw == null) return undefined;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : undefined;
  const cleaned = String(raw)
    .replace(/,/g, '')
    .replace(/[^\d.-]/g, '')
    .trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

export function formatChargeMoney(n: number): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Line amount, or qty × rate when amount is missing. */
export function chargeLineAmount(line: ChargeAmountLine): number | undefined {
  const amount = parseChargeMoney(line.amount);
  if (amount != null) return amount;
  const qty = parseChargeMoney(line.qty);
  const rate = parseChargeMoney(line.rate);
  if (qty != null && rate != null) return qty * rate;
  return undefined;
}

/**
 * Sum of all charge line amounts. Returns undefined when no priced lines exist.
 */
export function sumInvoiceFormatChargeAmounts(
  lines?: ChargeAmountLine[] | null,
): number | undefined {
  if (!lines?.length) return undefined;
  let sum = 0;
  let any = false;
  for (const line of lines) {
    const n = chargeLineAmount(line);
    if (n == null) continue;
    sum += n;
    any = true;
  }
  return any ? sum : undefined;
}

/**
 * When priced charge lines exist, set `total` (and empty `subtotal`) to their sum.
 */
export function withTotalFromChargeLines<
  T extends { lines?: ChargeAmountLine[] | null; total?: string; subtotal?: string },
>(data: T): T {
  const sum = sumInvoiceFormatChargeAmounts(data.lines);
  if (sum == null) return data;
  const formatted = formatChargeMoney(sum);
  return {
    ...data,
    total: formatted,
    subtotal: data.subtotal?.trim() ? data.subtotal : formatted,
  };
}
