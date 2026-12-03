import type { PDFDocument, PDFPage } from 'pdf-lib';
import { isHblDraftFormat132Code } from './hblDraftFormat132.types';

/**
 * Pin form_background image box (pdfjs cm @20×38.32 554×783.68, page 1 only). Kept
 * for documentation / tests — the underlay is painted FULL-BLEED 595×842 (the PNG
 * is a full-page render), never into this box (insetting shifts every rule).
 */
export const FORMAT_132_FORM_BG = {
  x: 20,
  y: 38.32,
  width: 554,
  height: 783.68,
};

/**
 * Pin black grid extents (PNG probe @150dpi, rpm_ref_1280): left V ~30, right V
 * ~566.4, top H ~783.3, bottom H ~49.8. Used ONLY to clamp wipes inside the form —
 * never to invent an outer page box (the underlay carries the real grid).
 */
export const FORMAT_132_OUTER = {
  left: 31,
  right: 565.4,
  top: 782.4,
  bottom: 51,
};

/**
 * Pin MTD/BL No. chip (V 424.9 / 561.7, mid H ~760, floor H ~740.5, top H ~779.4).
 * Documentation only: wipes stay strictly inside it.
 */
export const FORMAT_132_MTD_CHIP = {
  left: 424.9,
  right: 561.7,
  floor: 740.5,
  mid: 760,
  top: 779.4,
};

/**
 * Magiclogisys letterhead lives in the underlay raster mid-right under the MTD
 * chips (PNG probe): circle logo x 306–371 / y 653–709, blue company title
 * x 312–560 / y 711.5–726.4, address stack right-aligned to x 560 / y 662–709.
 * Wipe the whole band between the Registration row rule (H 651.3) and the chip
 * floor (H 740.5), inside party|right V 296.3 and outer V 566.4.
 */
export const FORMAT_132_LETTERHEAD_WIPE = {
  x: 298,
  y: 652.4,
  width: 265,
  height: 87,
};

/**
 * Pin "Registration No." label stays (ends x 396.8); the VALUE "MTO/DGS/1544/MAR/2022"
 * (black 11pt, x 398.3–531.2 / y 634.7–646.7) is Fresa registration identity — wipe
 * it and leave blank (no MTO number on the live record). Row sits between H 651.3
 * and the FMC REG NO. label (ink bottom 613.1).
 */
export const FORMAT_132_REGISTRATION_WIPE = {
  x: 397.5,
  y: 633.4,
  width: 137,
  height: 14.4,
};

/**
 * Pin blue "SEAWAY BL" (x 395.9–458.7 / y 597.3–605.4) under the FMC REG NO. label
 * (kept, ink 390.1–458.2 / 613.1–619.8) and above H 588.4 — demo identity, wipe.
 */
export const FORMAT_132_SEAWAY_WIPE = {
  x: 392.5,
  y: 595.6,
  width: 70,
  height: 11.6,
};

/**
 * Pin "For MAGICLOGISYS GLOBAL PRIVATE LIMITED" (black bold, PNG probe x 381.5→560.9,
 * y 116.5→124.2). Wipe that band only — "Authorised Signatory" (y 55–65) and the
 * signature box rules (V 366.8 / 566.4, H 131.6) stay. Org name restamps via
 * signatureBy as `For {company}`.
 */
export const FORMAT_132_FOR_WIPE = {
  x: 379,
  y: 114.5,
  width: 184,
  height: 12.2,
};

const FORM_PNG_CANDIDATES = [
  'reports/references/png/fg_hbl_format132_rpm_ref_1280-1.png',
  'src/features/reports/qa/fresa-references/png/fg_hbl_format132_rpm_ref_1280-1.png',
];

let cachedFormPng: Uint8Array | null = null;

async function loadFormPngBytes(): Promise<Uint8Array | null> {
  if (cachedFormPng) return cachedFormPng;
  try {
    const res = await fetch(
      new URL(
        '../../../qa/fresa-references/png/fg_hbl_format132_rpm_ref_1280-1.png',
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
 * Full-page paint (NOT inset into 20×38.32 554×783.68) keeps the black grid intact.
 */
export async function paintHblDraftFormat132FormUnderlay(
  doc: PDFDocument,
  page: PDFPage,
  code: string | null | undefined,
): Promise<boolean> {
  if (!isHblDraftFormat132Code(code)) return false;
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
