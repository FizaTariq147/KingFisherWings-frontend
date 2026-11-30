import { PDFDocument } from 'pdf-lib';
import blTermsPdfUrl from '../assets/BL_Terms_and_Conditions.pdf?url';
import airwayTermsPdfUrl from '../assets/Airway_Terms_and_Conditions.pdf?url';
import {
  resolveCustomerTermsKind,
  type CustomerTermsKind,
} from './resolveCustomerTermsKind';

const TERMS_URL_BY_KIND: Record<CustomerTermsKind, string> = {
  bl: blTermsPdfUrl,
  airway: airwayTermsPdfUrl,
};

const cachedTermsBytes: Partial<Record<CustomerTermsKind, ArrayBuffer>> = {};

async function loadTermsPdfBytesFromDisk(kind: CustomerTermsKind, url: string): Promise<ArrayBuffer> {
  const { readFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const assetRel =
    kind === 'bl'
      ? 'src/features/reports/assets/BL_Terms_and_Conditions.pdf'
      : 'src/features/reports/assets/Airway_Terms_and_Conditions.pdf';
  let filePath = join(process.cwd(), assetRel);
  if (typeof url === 'string' && url.includes('assets/')) {
    const idx = url.indexOf('src/features/reports/assets/');
    if (idx >= 0) {
      filePath = join(process.cwd(), url.slice(idx).split('?')[0]);
    } else if (url.startsWith('/') && !url.startsWith('//')) {
      filePath = join(process.cwd(), url.replace(/^\//, '').split('?')[0]);
    }
  }
  const buf = await readFile(filePath);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

async function loadTermsPdfBytes(kind: CustomerTermsKind): Promise<ArrayBuffer> {
  const cached = cachedTermsBytes[kind];
  if (cached) return cached.slice(0);

  const url = TERMS_URL_BY_KIND[kind];
  let bytes: ArrayBuffer | undefined;
  try {
    const res = await fetch(url);
    if (res.ok) {
      bytes = await res.arrayBuffer();
    }
  } catch {
    // Vitest/Node: Vite `?url` often yields a path fetch cannot parse.
  }
  if (!bytes) {
    bytes = await loadTermsPdfBytesFromDisk(kind, url);
  }
  cachedTermsBytes[kind] = bytes.slice(0);
  return bytes.slice(0);
}

export type AppendOfficialCustomerTermsOptions = {
  /** Explicit kind; when omitted, derived from `formatCode`. */
  kind?: CustomerTermsKind;
  /** Catalogue / job format code used to pick BL vs Airway PDF. */
  formatCode?: string;
};

/**
 * Append the official BL or Airway Terms & Conditions PDF after the primary
 * report layout. Legal pages are copied as-is (no logo/footer overlays).
 */
export async function appendOfficialCustomerTermsPdf(
  layoutPdfBlob: Blob,
  options: AppendOfficialCustomerTermsOptions = {},
): Promise<Blob> {
  const kind =
    options.kind ??
    (options.formatCode ? resolveCustomerTermsKind(options.formatCode) : null);

  if (!kind) {
    throw new Error(
      `No BL/Airway Terms & Conditions mapping for format "${options.formatCode ?? ''}".`,
    );
  }

  const layoutBytes = await layoutPdfBlob.arrayBuffer();
  const termsBytes = await loadTermsPdfBytes(kind);

  const out = await PDFDocument.create();
  const layoutDoc = await PDFDocument.load(layoutBytes, { ignoreEncryption: true });
  const termsDoc = await PDFDocument.load(termsBytes, { ignoreEncryption: true });

  const layoutPages = await out.copyPages(layoutDoc, layoutDoc.getPageIndices());
  for (const page of layoutPages) out.addPage(page);

  const termsPages = await out.copyPages(termsDoc, termsDoc.getPageIndices());
  for (const page of termsPages) out.addPage(page);

  const merged = await out.save();
  return new Blob([new Uint8Array(merged)], { type: 'application/pdf' });
}
