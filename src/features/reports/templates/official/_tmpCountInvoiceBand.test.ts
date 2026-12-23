import { describe, expect, it } from 'vitest';
import { listAllRegisteredFormatCatalogEntries } from '../../data/resolveAnyFormatUiLayout';
import { FRESA_INVOICE_SECTION } from '../../constants/fresaInvoiceSection';
import { fresaColumnForFamily } from '../../constants/fresaPageColumns';
import { groupColumnIntoBands } from '../../utils/fresaCatalogBand';
import type { ReportTemplate } from '../../types/reportCatalog.types';

describe('dashboard invoice band count', () => {
  it('prints the Invoice Formats band size from registered families', () => {
    const entries = listAllRegisteredFormatCatalogEntries();
    const byCode = new Map(entries.map((entry) => [entry.code.toUpperCase(), entry]));
    const missing = FRESA_INVOICE_SECTION.filter((row) => !byCode.has(row.code.toUpperCase()));
    const offAccounts = FRESA_INVOICE_SECTION.filter((row) => {
      const entry = byCode.get(row.code.toUpperCase());
      return entry && fresaColumnForFamily(entry.family) !== 'accounts';
    });
    const accounts: ReportTemplate[] = entries
      .filter((entry) => fresaColumnForFamily(entry.family) === 'accounts')
      .map((entry) => ({
        id: entry.code,
        code: entry.code,
        name: entry.name,
        family: entry.family,
        contexts: entry.contexts,
        formats: ['PDF'],
        description: '',
      }));
    const invoice = groupColumnIntoBands('accounts', accounts, (a, b) =>
      a.name.localeCompare(b.name),
    ).find((band) => band.id === 'invoice');
    const officialInBand = (invoice?.items || []).filter((item) =>
      FRESA_INVOICE_SECTION.some((row) => row.code.toUpperCase() === item.code.toUpperCase()),
    );
    console.log(
      JSON.stringify(
        {
          registered: entries.length,
          missing: missing.map((row) => row.code),
          offAccounts: offAccounts.map((row) => ({
            code: row.code,
            family: byCode.get(row.code.toUpperCase())?.family,
          })),
          band: invoice?.items.length,
          officialInBand: officialInBand.length,
          extra: (invoice?.items || [])
            .filter(
              (item) =>
                !FRESA_INVOICE_SECTION.some(
                  (row) => row.code.toUpperCase() === item.code.toUpperCase(),
                ),
            )
            .map((item) => item.code),
        },
        null,
        2,
      ),
    );
    expect(officialInBand.length).toBe(116);
  });
});
