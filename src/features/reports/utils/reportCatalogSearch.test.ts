import { describe, expect, it } from 'vitest';
import { getRegistryByCode } from '../data/fresaReportRegistry';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';
import { EMPTY_DASHBOARD_FILTERS, filterDashboardCards, type DashboardReportCardModel } from './dashboardFilters';

const cards = listAllRegisteredFormatCatalogEntries().map((entry) => ({
  code: entry.code,
  name: entry.name,
  description: getRegistryByCode(entry.code)?.description ?? '',
  family: entry.family,
  keywords: `${entry.kind} ${entry.contexts.join(' ')}`,
  formats: ['PDF'],
})) as unknown as DashboardReportCardModel[];
const find = (q: string) => filterDashboardCards(cards, { ...EMPTY_DASHBOARD_FILTERS, q }).map((c) => c.code);

describe('dashboard search over the real catalogue', () => {
  it('finds every report by its own name and by its code', () => {
    expect(cards.filter((c) => !find(c.name).includes(c.code)).map((c) => c.name)).toEqual([]);
    expect(cards.filter((c) => !find(c.code).includes(c.code)).map((c) => c.code)).toEqual([]);
  }, 60_000);

  it('does not match text that is not on screen', () => {
    for (const q of ['puppeteer', 'sample', 'pdf', 'preserved']) expect(find(q), q).toEqual([]);
    expect(find('quotation').every((code) => /QUOT/.test(code))).toBe(true);
    expect(find('job house').every((code) => /HOUSE/.test(code))).toBe(true);
  });

  it.each([
    ['format3', 'format 3'],
    ['Format-3', 'format 3'],
    ['#5', '5'],
    ['(DSR)', 'dsr'],
    ['airway bill', 'air waybill'],
    ['p&l', 'profit & loss'],
    ['delivery orders', 'delivery order'],
    ['  CARGO   Arrival ', 'cargo arrival'],
  ])('%s finds the same reports as %s', (a, b) => {
    expect(find(a).length).toBeGreaterThan(0);
    expect(find(a)).toEqual(find(b));
  });

  it('reads a number as a whole number', () => {
    expect(find('hbl format 52')).toEqual(['HBL_DRAFT_REPORT_FORMAT_52']);
    expect(find('india').every((code) => /INDIA/.test(code))).toBe(true);
    expect(find('soa')).toEqual(['STATEMENT_OF_ACCOUNTS_REPORT_FORMAT']);
  });
});
