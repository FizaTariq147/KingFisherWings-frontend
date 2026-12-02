import { rgb, type PDFDocument, type PDFPage } from 'pdf-lib';
import { isHblDraftFormat118Code } from './hblDraftFormat118.types';

const INK = rgb(0.05, 0.05, 0.08);
const SECTION_TH = 0.55;

/** Pin form_background image box (pdfjs cm @20×28.52 554×793.48). */
export const FORMAT_118_FORM_BG = {
  x: 20,
  y: 28.52,
  width: 554,
  height: 793.48,
};

/**
 * Wipe Magnitude logo + letterhead + REG (right of V 297, below Shipment-ref
 * floor H 711 / above legal top ~586). Org logo+contact restamp into this cell.
 */
export const FORMAT_118_LETTERHEAD_WIPE = {
  x: 301,
  y: 588,
  width: 270,
  height: 122,
};

/** Pin "For Magnitude…" signature line — wipe demo carrier before signatureBy. */
export const FORMAT_118_FOR_WIPE = {
  x: 310,
  y: 108,
  width: 250,
  height: 22,
};

const FORM_PNG_CANDIDATES = [
  'reports/references/png/fg_hbl_format118_rpm_ref_1203-1.png',
  'src/features/reports/qa/fresa-references/pdfs/../png/fg_hbl_format118_rpm_ref_1203-1.png',
];

let cachedFormPng: Uint8Array | null = null;

async function loadFormPngBytes(): Promise<Uint8Array | null> {
  if (cachedFormPng) return cachedFormPng;
  try {
    const res = await fetch(
      new URL(
        '../../../qa/fresa-references/png/fg_hbl_format118_rpm_ref_1203-1.png',
        import.meta.url,
      ).href,
    );
    if (res.ok) {
      cachedFormPng = new Uint8Array(await res.arrayBuffer());
      return cachedFormPng;
    }
  } catch {
    // Node / Vitest fallback below.
  }
  try {
    const { readFile } = await import('node:fs/promises');
    const { join } = await import('node:path');
    for (const rel of FORM_PNG_CANDIDATES) {
      try {
        const buf = await readFile(join(process.cwd(), rel));
        cachedFormPng = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
        return cachedFormPng;
      } catch {
        // try next
      }
    }
    // Canonical pin PNG next to references/files.
    const buf = await readFile(
      join(process.cwd(), 'reports/references/png/fg_hbl_format118_rpm_ref_1203-1.png'),
    );
    cachedFormPng = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    return cachedFormPng;
  } catch {
    return null;
  }
}

/**
 * Paint pin form_background underlay so labels/borders match the raster pin,
 * then callers white-wipe Magnitude letterhead + demo value cells and restamp.
 */
export async function paintHblDraftFormat118FormUnderlay(
  doc: PDFDocument,
  page: PDFPage,
  code: string | null | undefined,
): Promise<boolean> {
  if (!isHblDraftFormat118Code(code)) return false;
  const bytes = await loadFormPngBytes();
  if (!bytes) return false;
  try {
    const image = await doc.embedPng(bytes);
    page.drawImage(image, {
      x: FORMAT_118_FORM_BG.x,
      y: FORMAT_118_FORM_BG.y,
      width: FORMAT_118_FORM_BG.width,
      height: FORMAT_118_FORM_BG.height,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Restore FORMAT_118 MULTIMODAL section boxes after letterhead / legal / BL /
 * cargo / signature wipes nick the form underlay.
 * Geometry from pin PNG dark-line clusters (no constructPath on pin).
 * Pin HAS outer V ~20/575 (form image edge).
 */
export function strokeHblDraftFormat118SectionGrid(page: PDFPage): void {
  const color = INK;
  const h = (y: number, x1: number, x2: number, th = SECTION_TH) =>
    page.drawLine({
      start: { x: x1, y },
      end: { x: x2, y },
      thickness: th,
      color,
    });
  const v = (x: number, y1: number, y2: number, th = SECTION_TH) =>
    page.drawLine({
      start: { x, y: Math.min(y1, y2) },
      end: { x, y: Math.max(y1, y2) },
      thickness: th,
      color,
    });

  // Outer frame (pin form edge).
  h(822, 20, 574);
  h(28.5, 20, 574);
  v(20, 28.5, 822);
  v(574, 28.5, 822);

  // Title / MTD chips / branding column.
  h(758, 20, 574);
  h(734.5, 297, 574);
  h(711, 20, 574);
  v(297, 520, 758);

  // Consignee / Notify floors (left).
  h(690.4, 20, 297);
  h(624.2, 20, 297);

  // Letterhead / legal divider + legal floor / routing top.
  h(586.3, 297, 574);
  h(520.1, 20, 574);

  // Routing band.
  h(494.6, 20, 574);
  h(463, 20, 574);

  // Freight / Delivery Agent / signature.
  h(179.9, 20, 574);
  h(156.4, 20, 574);
  v(297, 28.5, 180);
}
