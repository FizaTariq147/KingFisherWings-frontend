import { rgb, type PDFDocument, type PDFPage } from 'pdf-lib';
import { isHblDraftFormat130Code } from './hblDraftFormat130.types';

/**
 * Pin form_background image box (pdfjs cm @20×20 554×802, page 1 only). Kept for
 * documentation / tests — the underlay is painted FULL-BLEED, never into this box.
 */
export const FORMAT_130_FORM_BG = {
  x: 20,
  y: 20,
  width: 554,
  height: 802,
};

/**
 * Pin black rule extents (PNG probe @150dpi, rpm_ref_1261): left grid ~24,
 * right outer ~569.6, MTD chip top ~817.5, signature box floor ~26.3. Used ONLY
 * to clamp wipes — never to invent an outer page box (the underlay carries the
 * real black grid).
 */
export const FORMAT_130_OUTER = {
  left: 24,
  right: 569.6,
  top: 820,
  bottom: 26,
};

/** Pin black grid ink (PNG probe ≈ RGB 32). */
export const FORMAT_130_INK = rgb(0.05, 0.05, 0.05);

/**
 * Pin MTD/BL No. chip (V 462.1 left, H 787.8–788.3 floor, top ~817.5) and the
 * Shipment Reference row top rule (H 741.5–743.1, x 279.3→569.6).
 */
export const FORMAT_130_MTD_CHIP = {
  left: 462.35,
  right: 569.6,
  floor: 788.05,
  top: 817.5,
};
export const FORMAT_130_SHIPMENT_REF_TOP = {
  y: 742.45,
  left: 279.3,
  right: 569.6,
};

/**
 * TIGERS letterhead (logo + company + Regd. Off. + Tel/Fax/Email) lives in the
 * underlay raster mid-top (PNG probe): logo x 281–389 / y 775–816, company
 * y 763–771 → x≤510, address y 753–762 → x≤539, tel/email y 745–750 → x≤505.
 *
 * Wipe A — left of the MTD/BL chip (V 462.1): x 279.8→461, y 743.6→818.
 * Wipe B — under the MTD/BL chip floor (H 788): x 279.8→549, y 743.6→787
 *          so the address / company runs that pass x≥462 are cleared.
 * Both stay clear of Shipper right V 267.8–268.7 / Destination left V 279.3–279.7
 * (below 743) / Shipment Ref top H (741.5–743.1) / MTD chip V+H.
 */
export const FORMAT_130_LETTERHEAD_WIPE = {
  x: 279.8,
  y: 743.6,
  width: 181.2,
  height: 74.4,
};
export const FORMAT_130_LETTERHEAD_WIPE_RIGHT = {
  x: 279.8,
  y: 743.6,
  width: 269.2,
  height: 43.4,
};

/**
 * Pin "For TIGERS WORLDWIDE LOGISTICS PVT. LTD." (PNG probe x 345.5→547.5,
 * y 114.1→121.3, black bold). Wipe that band only — Place of Issue / Date /
 * "by:" / "(Authorized Signatory)" stay on the underlay. Org name restamps via
 * signatureBy as `For {company}`.
 */
export const FORMAT_130_FOR_WIPE = {
  x: 340,
  y: 111,
  width: 222,
  height: 14,
};

const FORM_PNG_CANDIDATES = [
  'reports/references/png/fg_hbl_format130_rpm_ref_1261-1.png',
  'src/features/reports/qa/fresa-references/png/fg_hbl_format130_rpm_ref_1261-1.png',
];

let cachedFormPng: Uint8Array | null = null;

async function loadFormPngBytes(): Promise<Uint8Array | null> {
  if (cachedFormPng) return cachedFormPng;
  try {
    const res = await fetch(
      new URL(
        '../../../qa/fresa-references/png/fg_hbl_format130_rpm_ref_1261-1.png',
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
  } catch {
    return null;
  }
  return null;
}

/**
 * Paint the pin page raster full-bleed (595×842). The pin extracts only DEMO
 * VALUES — every form label and border lives in the form_background underlay,
 * so skipping this leaves floating values with no form (the reported defect).
 * Full-page paint (NOT inset into 20×20 554×802) keeps the black grid intact.
 */
export async function paintHblDraftFormat130FormUnderlay(
  doc: PDFDocument,
  page: PDFPage,
  code: string | null | undefined,
): Promise<boolean> {
  if (!isHblDraftFormat130Code(code)) return false;
  const bytes = await loadFormPngBytes();
  if (!bytes) return false;
  try {
    const image = await doc.embedPng(bytes);
    const { width, height } = page.getSize();
    page.drawImage(image, {
      x: 0,
      y: 0,
      width,
      height,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Light nick-restore: re-ink only the three rules next to the letterhead wipes
 * (MTD/BL chip left + floor, Shipment Reference top). Same positions as the
 * pin, black. Never invents an outer page box or a left border.
 */
export function strokeHblDraftFormat130SectionGrid(page: PDFPage): void {
  const th = 0.9;
  const color = FORMAT_130_INK;
  const chip = FORMAT_130_MTD_CHIP;
  const ref = FORMAT_130_SHIPMENT_REF_TOP;
  // MTD/BL chip floor + left rule.
  page.drawLine({
    start: { x: chip.left, y: chip.floor },
    end: { x: chip.right, y: chip.floor },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: chip.left, y: chip.floor },
    end: { x: chip.left, y: chip.top },
    thickness: th,
    color,
  });
  // Shipment Reference row top rule.
  page.drawLine({
    start: { x: ref.left, y: ref.y },
    end: { x: ref.right, y: ref.y },
    thickness: th,
    color,
  });
}
