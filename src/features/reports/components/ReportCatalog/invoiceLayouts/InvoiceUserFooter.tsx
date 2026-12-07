import type { CSSProperties } from 'react';
import { useAuthStore } from '@/store/authStore';
import { FRESA_UI } from '../../../constants/fresaInvoiceColors';
import {
  formatInvoicePrintedAt,
  getInvoiceFooterUserEmail,
} from '../../../utils/invoiceUserFooter';
import type { InvoiceFormatUiTheme } from '../../../types/invoiceFormatUiLayout.types';

type Props = {
  className?: string;
  theme?: Partial<InvoiceFormatUiTheme>;
  pageLabel?: string;
  poweredBy?: string;
  /**
   * `bar` — Fresa ASN / many ops samples: navy|orange|red with white on-bar text.
   * `plain` — some invoice/HBL samples: printed-by meta only (no color blocks).
   */
  variant?: 'bar' | 'plain';
};

/** html2canvas-safe type for on-bar white text (no letter-spacing, no ellipsis clip). */
const BAR_TEXT: CSSProperties = {
  color: '#FFFFFF',
  fontSize: 9,
  lineHeight: 1.35,
  fontFamily: 'Arial, Helvetica, sans-serif',
  fontWeight: 400,
  letterSpacing: '0',
  whiteSpace: 'nowrap',
  wordBreak: 'normal',
  overflow: 'visible',
};

const BAR_LABEL: CSSProperties = {
  ...BAR_TEXT,
  fontWeight: 700,
};

/**
 * Sample-style invoice footer. Variant follows layout `colorfulFooter.variant`
 * so shared chrome can match Fresa without forcing one footer on every format.
 *
 * Bar variant uses a 3-cell table (not flex + ellipsis) — html2canvas 1.x otherwise
 * shreds small white glyphs into colon-like artifacts on orange/red fills.
 */
export function InvoiceUserFooter({
  className = '',
  theme,
  pageLabel = 'Page 1 of 1',
  poweredBy = '',
  variant = 'bar',
}: Props) {
  const email =
    useAuthStore((s) => s.user?.email?.trim()) || getInvoiceFooterUserEmail() || '';
  const printed = formatInvoicePrintedAt();
  const navy = theme?.primary || FRESA_UI.navy;
  const orange = theme?.orange || FRESA_UI.orange;
  const red = theme?.red || FRESA_UI.red;
  const panel = theme?.panel || FRESA_UI.panel;
  const ink = theme?.ink || FRESA_UI.ink;
  const white = theme?.white || FRESA_UI.white || '#FFFFFF';
  // Powered By = org name when provided; never invent a contact address.
  const powered = (poweredBy || '').trim();

  if (variant === 'plain') {
    // Fresa tax/standard invoices: single meta row (not the navy|orange|red bar).
    return (
      <footer
        className={className}
        data-invoice-colorful-footer="plain"
        style={{
          width: '100%',
          flexShrink: 0,
          color: ink,
          fontSize: 8,
          lineHeight: 1.35,
          fontFamily: 'Arial, Helvetica, sans-serif',
          letterSpacing: '0',
          backgroundColor: white,
        }}
      >
        <div style={{ borderTop: `1px solid ${navy}` }} />
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px 14px',
            padding: '8px 10px',
            backgroundColor: panel,
            alignItems: 'baseline',
            boxSizing: 'border-box',
            width: '100%',
            border: `1px solid ${navy}33`,
            lineHeight: 1.4,
          }}
        >
          <span style={{ wordBreak: 'break-word', minWidth: 0 }}>
            <strong style={{ color: navy }}>Printed By :</strong> {email || ''}
          </span>
          <span style={{ wordBreak: 'break-word' }}>
            <strong style={{ color: navy }}>Printed Date :</strong> {printed}
          </span>
          {powered ? (
            <span style={{ wordBreak: 'break-word', minWidth: 0 }}>
              <strong style={{ color: navy }}>Powered By :</strong> {powered}
            </span>
          ) : null}
          <span
            style={{
              marginLeft: 'auto',
              fontWeight: 700,
              color: orange,
              whiteSpace: 'nowrap',
            }}
          >
            {pageLabel}
          </span>
        </div>
      </footer>
    );
  }

  const cellPad: CSSProperties = {
    padding: '8px 10px',
    verticalAlign: 'middle',
    boxSizing: 'border-box',
  };

  // Fresa ASN / arrival / many ops samples: navy | orange | red footer band.
  return (
    <footer
      className={className}
      data-invoice-colorful-footer="bar"
      style={{
        width: '100%',
        flexShrink: 0,
        overflow: 'visible',
        color: white,
        backgroundColor: white,
        fontFamily: 'Arial, Helvetica, sans-serif',
        letterSpacing: '0',
      }}
    >
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          tableLayout: 'fixed',
          borderSpacing: 0,
        }}
      >
        <tbody>
          <tr>
            <td
              style={{
                ...cellPad,
                width: '40%',
                backgroundColor: navy,
              }}
            >
              <span style={BAR_TEXT}>
                <span style={BAR_LABEL}>User : </span>
                {email || ''}
              </span>
            </td>
            <td
              style={{
                ...cellPad,
                width: '30%',
                backgroundColor: orange,
                textAlign: 'center',
              }}
            >
              <span style={BAR_TEXT}>{printed}</span>
            </td>
            <td
              style={{
                ...cellPad,
                width: '30%',
                backgroundColor: red,
              }}
            >
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                }}
              >
                <tbody>
                  <tr>
                    <td style={{ padding: 0, verticalAlign: 'middle' }}>
                      <span style={BAR_TEXT}>
                        {powered ? (
                          <>
                            <span style={BAR_LABEL}>Powered by </span>
                            {powered}
                          </>
                        ) : null}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: 0,
                        verticalAlign: 'middle',
                        textAlign: 'right',
                        width: '4.5rem',
                      }}
                    >
                      <span style={{ ...BAR_LABEL }}>{pageLabel}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
    </footer>
  );
}
