import { describe, expect, it } from 'vitest';
import { forceCatalogFormatEntityBound } from './useCatalogFormatLayoutPdf';

describe('forceCatalogFormatEntityBound', () => {
  it('forces bound for invoice_id, job_id, and quotation_id', () => {
    expect(
      forceCatalogFormatEntityBound({ invoice_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' }),
    ).toBe(true);
    expect(
      forceCatalogFormatEntityBound({ job_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' }),
    ).toBe(true);
    expect(
      forceCatalogFormatEntityBound({
        quotation_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
      }),
    ).toBe(true);
    expect(
      forceCatalogFormatEntityBound({
        invoice_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
        job_id: '11111111-2222-3333-4444-555555555555',
      }),
    ).toBe(true);
  });

  it('does not force bound for empty catalogue browse', () => {
    expect(forceCatalogFormatEntityBound(null)).toBe(false);
    expect(forceCatalogFormatEntityBound({})).toBe(false);
    expect(
      forceCatalogFormatEntityBound({ invoice_id: '  ', job_id: '', quotation_id: '  ' }),
    ).toBe(false);
  });
});
