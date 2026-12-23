import { describe, expect, it } from 'vitest';
import {
  INVOICE_FORMAT_MEASURED_ALIASES,
  resolveInvoiceFormatMeasuredAlias,
} from './invoiceFormatMeasuredAliases';
import {
  getOfficialMeasuredFace,
  isOfficialMeasuredNativeCode,
  listOfficialMeasuredFaces,
} from './officialFaceRegistry';
import { FRESA_INVOICE_SECTION } from '../../constants/fresaInvoiceSection';

describe('invoice format measured aliases', () => {
  it('resolves layout-only catalogue invoice codes onto pinned measured twins', () => {
    const native = new Set(listOfficialMeasuredFaces().map((face) => face.code));
    for (const [from, to] of Object.entries(INVOICE_FORMAT_MEASURED_ALIASES)) {
      expect(native.has(to), `${from} → ${to}`).toBe(true);
      expect(resolveInvoiceFormatMeasuredAlias(from)).toBe(to);
      expect(getOfficialMeasuredFace(from)?.code).toBe(to);
      expect(isOfficialMeasuredNativeCode(from), from).toBe(true);
    }
    expect(isOfficialMeasuredNativeCode('INVOICE_REPORT_FORMAT_22')).toBe(true);
    expect(isOfficialMeasuredNativeCode('INVOICE_REPORT_FORMAT_85')).toBe(true);
    expect(getOfficialMeasuredFace('INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA')?.code).toBe(
      'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
    );
  });

  it('gives every official invoice-section row a measured face except Vietnam Invoice', () => {
    const missing = FRESA_INVOICE_SECTION.filter(
      (row) =>
        row.code !== 'LEFTOVER_VIETNAM_INVOICE' && !isOfficialMeasuredNativeCode(row.code),
    ).map((row) => row.code);
    expect(missing).toEqual([]);
    expect(isOfficialMeasuredNativeCode('LEFTOVER_SIMPLE_INVOICE_JASPER')).toBe(true);
    expect(getOfficialMeasuredFace('LEFTOVER_SIMPLE_INVOICE_JASPER')?.code).toBe(
      'FG_SIMPLE_INVOICE_RPM_REF_861',
    );
  });
});
