import { describe, expect, it } from 'vitest';
import { listAllRegisteredFormatCatalogEntries } from '../../../src/features/reports/data/resolveAnyFormatUiLayout';
import { FRESA_INVOICE_SECTION } from '../../../src/features/reports/constants/fresaInvoiceSection';
import { fresaColumnForFamily } from '../../../src/features/reports/constants/fresaPageColumns';
import {
  fresaCatalogBandForTemplate,
  groupColumnIntoBands,
} from '../../../src/features/reports/utils/fresaCatalogBand';
import type { ReportTemplate } from '../../../src/features/reports/types/reportCatalog.types';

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
    // eslint-disable-next-line no-console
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
    expect(invoice?.items.length).toBeGreaterThan(0);
    expect(fresaCatalogBandForTemplate(accounts[0]!)).toBeTruthy();
  });
});
