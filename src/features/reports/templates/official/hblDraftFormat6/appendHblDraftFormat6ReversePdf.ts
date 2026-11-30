import { PDFDocument } from 'pdf-lib';

/**
 * Pin path for HBL Draft Report Format-6. Page 2 is a raster of
 * "Standard conditions of the FORWARDER BILL OF LADING" (no text layer).
 */
const PIN_FORMAT_6_URL = new URL(
  '../../../qa/fresa-references/pdfs/hbl-draft-report-format-6.pdf',
  import.meta.url,
).href;

let cachedReverseBytes: ArrayBuffer | null = null;

async function loadPinPdfBytes(): Promise<ArrayBuffer> {
  if (cachedReverseBytes) return cachedReverseBytes.slice(0);
  try {
    const res = await fetch(PIN_FORMAT_6_URL);
    if (res.ok) {
      const bytes = await res.arrayBuffer();
      cachedReverseBytes = bytes.slice(0);
      return bytes.slice(0);
    }
  } catch {
    // Vitest/Node: resolve from cwd.
  }
  const { readFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const filePath = join(
    process.cwd(),
    'src/features/reports/qa/fresa-references/pdfs/hbl-draft-report-format-6.pdf',
  );
  const buf = await readFile(filePath);
  const bytes = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  cachedReverseBytes = bytes.slice(0);
  return bytes.slice(0);
}

/**
 * Append Format-6 reverse (Forwarder Bill of Lading conditions) from the pinned
 * reference page 2. Does not use Carrier BL_Terms_and_Conditions.pdf.
 */
export async function appendHblDraftFormat6ReversePdf(layoutPdfBlob: Blob): Promise<Blob> {
  const layoutBytes = await layoutPdfBlob.arrayBuffer();
  const pinBytes = await loadPinPdfBytes();

  const out = await PDFDocument.create();
  const layoutDoc = await PDFDocument.load(layoutBytes, { ignoreEncryption: true });
  const pinDoc = await PDFDocument.load(pinBytes, { ignoreEncryption: true });

  const layoutPages = await out.copyPages(layoutDoc, layoutDoc.getPageIndices());
  for (const page of layoutPages) out.addPage(page);

  if (pinDoc.getPageCount() < 2) {
    throw new Error('HBL Draft Format-6 pin is missing page 2 (Forwarder reverse).');
  }
  const [reverse] = await out.copyPages(pinDoc, [1]);
  out.addPage(reverse);

  const merged = await out.save();
  return new Blob([new Uint8Array(merged)], { type: 'application/pdf' });
}
