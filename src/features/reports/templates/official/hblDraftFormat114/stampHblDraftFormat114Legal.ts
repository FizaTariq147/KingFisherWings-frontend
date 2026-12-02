import type { PDFFont, PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat114Code } from './hblDraftFormat114.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

/**
 * Pin rpm_ref_1181 has no long Received/CGTP legal band — only short cargo
 * disclaimers (PARTICLUARS FURNISHED… / SHIPPER'S LOAD…). Do not white-wipe
 * Delivery Agent / For and behalf / Place and Date / CREATED.
 */
export function isFormat114LegalGlyph(
  _x: number,
  _y: number,
  _text: string,
): boolean {
  return false;
}

/**
 * No multi-band legal wrap on this pin — keep as no-op for pipeline symmetry.
 */
export function stampHblDraftFormat114LegalClause(
  _page: PDFPage,
  _fonts: FaceFonts,
  face: OfficialMeasuredFace,
  _frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat114Code(face.code)) return;
}
