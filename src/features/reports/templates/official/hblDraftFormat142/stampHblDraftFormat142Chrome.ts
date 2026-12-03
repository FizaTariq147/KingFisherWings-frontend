import { rgb, type PDFDocument, type PDFPage } from 'pdf-lib';
import { isHblDraftFormat142Code } from './hblDraftFormat142.types';

/** Pin rpm_ref_1339 strokes are pure black at 0.5pt. */
export const FORMAT_142_INK = rgb(0, 0, 0);
const SECTION_TH = 0.5;

/**
 * Pin rpm_ref_1339 logo IMAGE (@331×663 207.14×100) mid-right under the MTD / Reference chips.
 * The Fresa letterhead glyphs (FRESA DEMO @360.9,650.2 size 11; MUMBAI @406.5,636.4; INDIA
 * @425.5,624.3; Phone @353.4,612.3; Email @372.9,600.2) sit UNDER the logo and the MTO
 * REGISTRATION NUMBER row @588.1 under them is Fresa identity (dropped, never restamped).
 */
export const FORMAT_142_LOGO_BOX = {
  x: 331,
  y: 663,
  width: 207,
  height: 100,
};

/**
 * Org letterhead baselines under the logo (company, hub, TEL, EMAIL) at x 340. The MTO row
 * (@588) and routing (~549) sit below: wipe bottom >= 595, left >= 301.
 */
export const FORMAT_142_LETTERHEAD_BASELINES = [650, 636, 624, 612] as const;
export const FORMAT_142_LETTERHEAD_FLOOR = 595;

type Line = readonly [number, number, number, number];

/**
 * The pin's 27 page-1 vector strokes (0.5pt black) —
 * reports/qa/fresa-multi-format/hbl-format142-1339/_pin-geom-p1.json.
 */
export const FORMAT_142_PIN_LINES: ReadonlyArray<Line> = [
  [19.8, 822, 575.3, 822],
  [20, 822.3, 20, 20.8],
  [19.8, 21, 575.3, 21],
  [575, 822.3, 575, 20.8],
  [20, 520.5, 575, 520.5],
  [20, 716.5, 300, 716.5],
  [20, 549.5, 300, 549.5],
  [20, 491.5, 575, 491.5],
  [299.5, 801, 299.5, 457],
  [20, 632.5, 299, 632.5],
  [21, 800.5, 574, 800.5],
  [19, 456.5, 575, 456.5],
  [299, 549.5, 575, 549.5],
  [441.5, 493, 441.5, 457],
  [440.5, 550, 440.5, 521],
  [299, 783.5, 575, 783.5],
  [300, 768.5, 576, 768.5],
  [20, 434.5, 575, 434.5],
  [23, 425.9, 120.9, 425.9],
  [23, 397.8, 101.5, 397.8],
  [20, 126.5, 575, 126.5],
  [301.5, 127, 301.5, 20],
  [20, 86.5, 575, 86.5],
  [20, 110.5, 575, 110.5],
  [430.5, 127, 430.5, 86],
  [120.5, 127, 120.5, 86],
  [21, 174, 574, 174],
];

/** Page 2 (terms back) outer box — 4 pin rules. */
export const FORMAT_142_PIN_LINES_P2: ReadonlyArray<Line> = [
  [19.8, 822, 575.3, 822],
  [20, 822.3, 20, 20.8],
  [19.8, 21, 575.3, 21],
  [575, 822.3, 575, 20.8],
];

/**
 * Restore the FORMAT_142 section grid after logo / letterhead / signature / BL wipes nick it.
 * Geometry from the pin only. `pageIndex` 1 strokes the outer box only.
 */
export function strokeHblDraftFormat142SectionGrid(page: PDFPage, pageIndex = 0): void {
  const lines = pageIndex === 0 ? FORMAT_142_PIN_LINES : FORMAT_142_PIN_LINES_P2;
  for (const [x1, y1, x2, y2] of lines) {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: SECTION_TH,
      color: FORMAT_142_INK,
    });
  }
}

/** Page-2 outer box restroke (4 pin rules) — painted over the terms underlay. */
export function strokeHblDraftFormat142Page2Outer(page: PDFPage): void {
  strokeHblDraftFormat142SectionGrid(page, 1);
}

/**
 * Pin page-2 form_background (IMG @24×35.32 546×771.68): the terms back carries NO text, so the
 * pin raster is painted full-bleed to make the back match. Falls back to the vector outer box
 * only (caller restrokes) when the PNG cannot be loaded.
 */
const FORM_PNG_P2_CANDIDATES = [
  'src/features/reports/qa/fresa-references/png/fg_hbl_format142_rpm_ref_1339-2.png',
  'reports/qa/fresa-multi-format/hbl-format142-1339/fg_hbl_format142_rpm_ref_1339-2.png',
  'reports/references/png/fg_hbl_format142_rpm_ref_1339-2.png',
];

let cachedPage2Png: Uint8Array | null = null;

async function loadPage2PngBytes(): Promise<Uint8Array | null> {
  if (cachedPage2Png) return cachedPage2Png;
  try {
    const res = await fetch(
      new URL(
        '../../../qa/fresa-references/png/fg_hbl_format142_rpm_ref_1339-2.png',
        import.meta.url,
      ).href,
    );
    if (res.ok) {
      cachedPage2Png = new Uint8Array(await res.arrayBuffer());
      return cachedPage2Png;
    }
  } catch {
    // Node / Vitest fallback below.
  }
  try {
    const { readFile } = await import('node:fs/promises');
    const { join } = await import('node:path');
    for (const rel of FORM_PNG_P2_CANDIDATES) {
      try {
        const buf = await readFile(join(process.cwd(), rel));
        cachedPage2Png = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
        return cachedPage2Png;
      } catch {
        // try next
      }
    }
  } catch {
    return null;
  }
  return null;
}

/** Paint the pin page-2 raster (terms back) full-bleed under the vector outer box. */
export async function paintHblDraftFormat142Page2Underlay(
  doc: PDFDocument,
  page: PDFPage,
  code: string | null | undefined,
): Promise<boolean> {
  if (!isHblDraftFormat142Code(code)) return false;
  const bytes = await loadPage2PngBytes();
  if (!bytes) return false;
  try {
    const image = await doc.embedPng(bytes);
    const { width, height } = page.getSize();
    page.drawImage(image, { x: 0, y: 0, width, height });
    return true;
  } catch {
    return false;
  }
}
