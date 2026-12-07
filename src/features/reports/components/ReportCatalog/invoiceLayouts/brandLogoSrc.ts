import type { InvoiceFormatUiBranding } from '../../../types/invoiceFormatUiLayout.types';
import { resolveReportLogoUrl } from '../../../constants/reportBranding.constants';

/**
 * Logo URL for report headers.
 * Org profile logo only — empty when the profile has none (never invent a mark).
 */
export function brandLogoSrc(branding: InvoiceFormatUiBranding): string {
  const fromOrg = resolveReportLogoUrl(branding.logoUrl) || branding.logoUrl?.trim() || '';
  return fromOrg ? absolutizeLogoUrl(fromOrg) : '';
}

/** html2canvas / <img> need an absolute URL for same-origin assets and /files/*. */
function absolutizeLogoUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^(data:|blob:|https?:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${trimmed}`;
  }
  return trimmed;
}
