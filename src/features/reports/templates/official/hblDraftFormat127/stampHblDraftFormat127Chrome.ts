import { rgb, type PDFDocument, type PDFPage } from 'pdf-lib';
import { isHblDraftFormat127Code } from './hblDraftFormat127.types';

/** Pin form_background image box (pdfjs cm @20×20 554×802). */
export const FORMAT_127_FORM_BG = {
  x: 20,
  y: 20,
  width: 554,
  height: 802,
};

/**
 * Pin green content rules (PNG probe): left grid ~x 46, right outer ~547.5,
 * top ~797. Do NOT restroke left @20.5 — that invents a second border in the
 * white margin outside the real grid.
 */
export const FORMAT_127_GREEN = rgb(0.0078, 0.5686, 0.2549);
export const FORMAT_127_OUTER = {
  left: 46,
  right: 547.5,
  top: 797,
  bottom: 48,
};

/** Pin MTD / Shipment Reference chip band (V 296.5→547.5 / H 722.5→775). */
export const FORMAT_127_MTD_CHIP = {
  left: 296.5,
  valueDiv: 404,
  valueRight: 536,
  right: 547.5,
  floor: 722.5,
  refFloor: 729.5,
  mtdRefSplit: 748.75,
  mtdTop: 768,
  createdFloor: 775,
};

/**
 * Wipe OHCL / IFE letterhead + MTO strip (right of ~V 300). Stay below MTD/Ref
 * chip floor H 722.5 and left of chip value-right V 536 so chip boxes stay closed.
 */
export const FORMAT_127_LETTERHEAD_WIPE = {
  x: 301,
  y: 588,
  width: 233,
  height: 130,
};


/**
 * Pin "For IFE Global Logistics…" green line (~y 127–136, x≥300). Wipe that
 * band only — keep "(Authorised Signatory)" underlay below. Org company name
 * restamps into this slot via signatureBy.
 */
export const FORMAT_127_FOR_WIPE = {
  x: 298,
  y: 124,
  width: 248,
  height: 16,
};

const FORM_PNG_CANDIDATES = [
  'reports/references/png/fg_hbl_format127_rpm_ref_1251-1.png',
  'src/features/reports/qa/fresa-references/png/fg_hbl_format127_rpm_ref_1251-1.png',
];

let cachedFormPng: Uint8Array | null = null;

async function loadFormPngBytes(): Promise<Uint8Array | null> {
  if (cachedFormPng) return cachedFormPng;
  try {
    const res = await fetch(
      new URL(
        '../../../qa/fresa-references/png/fg_hbl_format127_rpm_ref_1251-1.png',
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
 * Paint pin page raster full-bleed (595×842). The underlay PNG is a full-page
 * pdftoppm of the pin — drawing it into the inset form_background box
 * (20×20 554×802) squeezed margins and cut the green outer rules. Full-page
 * paint matches the reference (green grid intact, no invented black page box).
 */
export async function paintHblDraftFormat127FormUnderlay(
  doc: PDFDocument,
  page: PDFPage,
  code: string | null | undefined,
): Promise<boolean> {
  if (!isHblDraftFormat127Code(code)) return false;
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
 * Restore MTD/Ref chip rules + right outer after letterhead / BL / For / logo
 * wipes nick them. Never invent left outer @20.5 (PNG already has grid @~46).
 */
export function strokeHblDraftFormat127SectionGrid(page: PDFPage): void {
  const th = 0.85;
  const color = FORMAT_127_GREEN;
  const chip = FORMAT_127_MTD_CHIP;
  const { right, top, bottom } = FORMAT_127_OUTER;
  const h = (y: number, x1: number, x2: number) =>
    page.drawLine({ start: { x: x1, y }, end: { x: x2, y }, thickness: th, color });
  const v = (x: number, y1: number, y2: number) =>
    page.drawLine({
      start: { x, y: Math.min(y1, y2) },
      end: { x, y: Math.max(y1, y2) },
      thickness: th,
      color,
    });

  // MTD Number / Shipment Reference chip band.
  h(chip.createdFloor, chip.left, chip.right);
  h(chip.mtdTop, chip.left, chip.right);
  h(chip.mtdRefSplit, chip.left, chip.right);
  h(chip.refFloor, chip.left, chip.right);
  h(chip.floor, chip.left, chip.right);
  v(chip.left, chip.floor, chip.createdFloor);
  v(chip.valueDiv, chip.floor, chip.mtdTop);
  v(chip.valueRight, chip.floor, chip.createdFloor);
  // Right outer through chips + letterhead / For wipe bands (left stays PNG-only).
  v(right, bottom, top);
}
