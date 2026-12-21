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
});
