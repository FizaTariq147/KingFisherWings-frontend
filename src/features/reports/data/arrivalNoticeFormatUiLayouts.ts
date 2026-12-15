import type { InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import { ARRIVAL_NOTICE_FORMAT_UI_LAYOUTS } from './arrivalNoticeFormatUiLayouts.generated.ts';

/** Permanent JSON UI layouts for Arrival Notice formats. */
export const ARRIVAL_NOTICE_FORMAT_UI_LAYOUT_LIST: InvoiceFormatUiLayout[] =
  ARRIVAL_NOTICE_FORMAT_UI_LAYOUTS;

const byCode = new Map(
  ARRIVAL_NOTICE_FORMAT_UI_LAYOUT_LIST.map((row) => [row.code.toUpperCase(), row]),
);

/** Canonical Format-1 shell present in generated arrival JSON layouts. */
const ARRIVAL_FORMAT_1_SHELL = 'ARRIVAL_NOTICE_REPORT_FORMAT_1_CARGO_ARRIVAL_NOTICE_JASPER';

/**
 * Intentional sharing: Arrival Format-11+ reuse Format-1 shell when no unique JSON
 * exists (Phase 6 QA — was false coverage with no alias).
 * Registry uses bare `ARRIVAL_NOTICE_REPORT_FORMAT_N` for many formats; Format-1's
 * unique layout id is the Jasper-suffixed code.
 */
function resolveArrivalLayoutCode(code: string): string {
  const needle = code.trim().toUpperCase();
  if (byCode.has(needle)) return needle;
  // Measured RPM faces shred glyphs — reuse clean JSON shells.
  if (
    (needle === 'ARRIVAL_CONFIRMATION_FORMAT1_RPM_REF_732' ||
      needle === 'ARRIVAL_CONFIRMATION_RPM_REF_152') &&
    byCode.has('ARRIVAL_CONFIRMATION_FORMAT_1')
  ) {
    // Format-1 JSON shell matches pin 152 (letter body, no Shipper/Consignee).
    return 'ARRIVAL_CONFIRMATION_FORMAT_1';
  }
  if (needle === 'ARRIVAL_INFORMATION_RPM_REF_839' && byCode.has('ARRIVAL_INFORMATION')) {
    return 'ARRIVAL_INFORMATION';
  }
  if (
    needle === 'FG_ARRIVAL_INFORMATION_RPM_REF_871' &&
    byCode.has('FG_ARRIVAL_INFORMATION')
  ) {
    return 'FG_ARRIVAL_INFORMATION';
  }
  // Export Container Release Order pin (misnamed as Cargo Arrival Notice Format1).
  if (
    (needle === 'FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553' ||
      needle === 'FG_CARGO_ARRIVAL_NOTICE_FORMAT1') &&
    byCode.has('FG_CARGO_ARRIVAL_NOTICE_FORMAT_1')
  ) {
    return 'FG_CARGO_ARRIVAL_NOTICE_FORMAT_1';
  }
  if (
    needle === 'FG_ARRIVAL_NOTICE_RPM_REF_399' &&
    byCode.has('FG_ARRIVAL_NOTICE')
  ) {
    return 'FG_ARRIVAL_NOTICE';
  }
  if (
    (needle === 'FG_ARRIVAL_NOTICE_FORMAT2_RPM_REF_593' ||
      needle === 'FG_ARRIVAL_NOTICE_FORMAT2') &&
    byCode.has('FG_ARRIVAL_NOTICE_FORMAT_2')
  ) {
    return 'FG_ARRIVAL_NOTICE_FORMAT_2';
  }
  if (
    (needle === 'FG_ARRIVAL_NOTICE_FORMAT3_RPM_REF_893' ||
      needle === 'FG_ARRIVAL_NOTICE_FORMAT3') &&
    byCode.has('FG_ARRIVAL_NOTICE_FORMAT_3')
  ) {
    return 'FG_ARRIVAL_NOTICE_FORMAT_3';
  }
  if (
    needle === 'FG_ARRIVALNOTICE_WITHOUT_CHG_RPM_REF_633' &&
    byCode.has('FG_ARRIVAL_NOTICE_WITHOUT_CHARGES')
  ) {
    return 'FG_ARRIVAL_NOTICE_WITHOUT_CHARGES';
  }
  if (needle === 'ARRIVAL_NOTICE_REPORT_FORMAT_1' || /^ARRIVAL_NOTICE_REPORT_FORMAT_\d+$/.test(needle)) {
    return byCode.has(ARRIVAL_FORMAT_1_SHELL) ? ARRIVAL_FORMAT_1_SHELL : needle;
  }
  if (/^CARGO_ARRIVAL_NOTICE_REPORT_FORMAT/i.test(needle)) {
    if (byCode.has('CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1')) {
      return 'CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1';
    }
    return byCode.has(ARRIVAL_FORMAT_1_SHELL) ? ARRIVAL_FORMAT_1_SHELL : needle;
  }
  return needle;
}

/** Canonical Arrival Notice JSON shell, or undefined when this store has no layout. */
export function resolveArrivalLayoutSourceCode(code: string): string | undefined {
  const needle = code.trim().toUpperCase();
  if (!needle) return undefined;
  const resolved = resolveArrivalLayoutCode(needle);
  return byCode.has(resolved) ? resolved : undefined;
}

export function getArrivalNoticeFormatUiLayout(code: string): InvoiceFormatUiLayout | undefined {
  const needle = code.trim().toUpperCase();
  if (!needle) return undefined;
  const source = resolveArrivalLayoutSourceCode(needle);
  if (!source) return undefined;
  const resolved = byCode.get(source);
  if (!resolved) return undefined;
  if (resolved.code.toUpperCase() === needle) return resolved;
  if (needle === 'ARRIVAL_CONFIRMATION_FORMAT1_RPM_REF_732') {
    return {
      ...resolved,
      code: needle,
      name: 'ARRIVAL CONFIRMATION FORMAT1 RPM REF 732',
    };
  }
  if (needle === 'ARRIVAL_CONFIRMATION_RPM_REF_152') {
    return {
      ...resolved,
      code: needle,
      name: 'ARRIVAL CONFIRMATION RPM REF 152',
    };
  }
  if (needle === 'ARRIVAL_INFORMATION_RPM_REF_839') {
    return {
      ...resolved,
      code: needle,
      name: 'ARRIVAL INFORMATION RPM REF 839',
    };
  }
  if (needle === 'FG_ARRIVAL_INFORMATION_RPM_REF_871') {
    return {
      ...resolved,
      code: needle,
      name: 'ARRIVAL INFORMATION RPM REF 871',
    };
  }
  if (
    needle === 'FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553' ||
    needle === 'FG_CARGO_ARRIVAL_NOTICE_FORMAT1'
  ) {
    return {
      ...resolved,
      code: needle,
      name: 'FORMAT1 RPM REF 553',
    };
  }
  return {
    ...resolved,
    code: needle,
    name: `Arrival Notice Report Format-${needle.replace(/^ARRIVAL_NOTICE_REPORT_FORMAT_/, '')}`,
  };
}

export function hasArrivalNoticeFormatUiLayout(code: string): boolean {
  return Boolean(getArrivalNoticeFormatUiLayout(code));
}

export function listArrivalNoticeFormatUiLayouts(): InvoiceFormatUiLayout[] {
  return ARRIVAL_NOTICE_FORMAT_UI_LAYOUT_LIST;
}
