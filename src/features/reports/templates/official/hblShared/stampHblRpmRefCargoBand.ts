import { type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData } from '../officialFace.types';
import {
  hblPackagesLine,
  hblPrintable,
  hblPutLine,
  hblPutWrapped,
  hblRealMarksOnly,
  hblSplitContainerNumbers,
  hblWithUnit,
} from './hblBoundText';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

export type HblRpmRefSlot = { x: number; y: number; size: number; maxW: number };

export type HblRpmRefCargoSlots = {
  marks?: HblRpmRefSlot;
  packages?: HblRpmRefSlot;
  stc?: HblRpmRefSlot;
  grossWt?: HblRpmRefSlot;
  cbm?: HblRpmRefSlot;
  /** First container identity baseline; extra numbers step down by containerStep. */
  container: HblRpmRefSlot;
  containerType?: HblRpmRefSlot;
  seal?: HblRpmRefSlot;
  freightTerms1?: HblRpmRefSlot;
  freightTerms2?: HblRpmRefSlot;
  freightTerms3?: HblRpmRefSlot;
  freightPrepaid?: HblRpmRefSlot;
  /** Vertical gap between container rows (default 11). */
  containerStep?: number;
  /** Floor under container stack — never draw below. */
  containerFloorY?: number;
  /** Prefix first container line (e.g. "CNTR NO: "). */
  containerPrefix?: string;
};

function formatGrossWeight(raw: string): string {
  const cleaned = hblPrintable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    return /kgs?/i.test(cleaned) ? cleaned : hblWithUnit(cleaned, 'KGS');
  }
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })} KGS`;
}

function formatCbm(raw: string): string {
  const cleaned = hblPrintable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  if (/cbm/i.test(cleaned)) return cleaned;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return cleaned;
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })} CBM`;
}

/**
 * Shared rpm_ref cargo band: real marks only + one line per container (deduped),
 * whole-word fit inside each slot. Layout slots stay pin-specific.
 */
export function stampHblRpmRefMarksContainerBand(
  page: PDFPage,
  fonts: FaceFonts,
  data: OfficialFaceData,
  values: Record<string, string>,
  slots: HblRpmRefCargoSlots,
  frame?: PageFrame | null,
): void {
  const containerNos = hblSplitContainerNumbers(values.containerNo || data.containerNo || '');
  const type = hblPrintable(values.containerType || data.containerType || '');
  const sealFromValues = hblPrintable(values.sealNo || data.sealNo || '');
  const raw = hblPrintable(values.containerNo || data.containerNo || '');
  const sealMatch = raw.match(/\bSEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const seal = sealFromValues || hblPrintable(sealMatch?.[1] || '');
  const marks = hblRealMarksOnly(values.marks || data.marks || '', containerNos);
  const pieces = hblPrintable(values.pieces || data.pieces || '');
  const commodity = hblPrintable(
    values.nature ||
      data.nature ||
      values.commodity ||
      data.commodity ||
      values.handling ||
      data.handling ||
      '',
  );
  const freightTerms = hblPrintable(
    values.prepaidMark ||
      data.prepaidMark ||
      values.freightTermsNote ||
      data.freightTermsNote ||
      '',
  );
  const step = slots.containerStep ?? 11;
  const floorY =
    slots.containerFloorY ?? slots.container.y - Math.max(48, containerNos.length * step + 8);

  if (slots.marks && marks) {
    hblPutWrapped(
      page,
      fonts,
      frame,
      slots.marks.x,
      slots.marks.y,
      marks,
      slots.marks.size,
      slots.marks.maxW,
      3,
      slots.marks.size + 2,
      { wipeCeiling: slots.marks.y + slots.marks.size + 2, floorY: slots.marks.y - 28 },
    );
  }

  if (slots.packages && pieces) {
    hblPutLine(
      page,
      fonts,
      frame,
      slots.packages.x,
      slots.packages.y,
      hblPackagesLine(pieces),
      slots.packages.size,
      slots.packages.maxW,
    );
  }

  if (slots.stc && commodity) {
    const stc = /^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    hblPutWrapped(
      page,
      fonts,
      frame,
      slots.stc.x,
      slots.stc.y,
      stc,
      slots.stc.size,
      slots.stc.maxW,
      3,
      slots.stc.size + 2,
      { wipeCeiling: slots.stc.y + slots.stc.size + 2, floorY: slots.stc.y - 28 },
    );
  }

  const gw = formatGrossWeight(values.grossWeight || data.grossWeight || '');
  if (slots.grossWt && gw) {
    hblPutLine(
      page,
      fonts,
      frame,
      slots.grossWt.x,
      slots.grossWt.y,
      gw,
      slots.grossWt.size,
      slots.grossWt.maxW,
    );
  }

  const cbm = formatCbm(
    values.measurement ||
      data.measurement ||
      values.chargeableWeight ||
      data.chargeableWeight ||
      '',
  );
  if (slots.cbm && cbm) {
    hblPutLine(page, fonts, frame, slots.cbm.x, slots.cbm.y, cbm, slots.cbm.size, slots.cbm.maxW);
  }

  const prefix = slots.containerPrefix || '';
  containerNos.forEach((num, i) => {
    const y = slots.container.y - i * step;
    if (y < floorY) return;
    const line =
      i === 0 && type && prefix
        ? `${prefix}${num} / ${type}`
        : i === 0 && prefix
          ? `${prefix}${num}`
          : i === 0 && type && !slots.containerType
            ? `${num} / ${type}`
            : num;
    hblPutLine(
      page,
      fonts,
      frame,
      slots.container.x,
      y,
      line,
      slots.container.size,
      slots.container.maxW,
    );
  });

  if (slots.containerType && type && containerNos.length) {
    hblPutLine(
      page,
      fonts,
      frame,
      slots.containerType.x,
      slots.containerType.y,
      type,
      slots.containerType.size,
      slots.containerType.maxW,
    );
  }

  if (slots.seal && seal) {
    const sealLine = /^A\/SEAL|^Seal|^SEAL/i.test(seal) ? seal : `SEAL NO: ${seal}`;
    hblPutLine(
      page,
      fonts,
      frame,
      slots.seal.x,
      slots.seal.y,
      sealLine,
      slots.seal.size,
      slots.seal.maxW,
    );
  }

  if (!freightTerms) return;

  const parts = freightTerms
    .split(/\s*\/\s*|\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (slots.freightTerms1) {
    hblPutLine(
      page,
      fonts,
      frame,
      slots.freightTerms1.x,
      slots.freightTerms1.y,
      parts[0] || freightTerms,
      slots.freightTerms1.size,
      slots.freightTerms1.maxW,
    );
  }
  if (slots.freightTerms2 && parts.length >= 2) {
    const rest = parts.slice(1).join(' ');
    if (slots.freightTerms3) {
      const words = rest.split(/\s+/);
      const mid = Math.ceil(words.length / 2);
      hblPutLine(
        page,
        fonts,
        frame,
        slots.freightTerms2.x,
        slots.freightTerms2.y,
        words.slice(0, mid).join(' '),
        slots.freightTerms2.size,
        slots.freightTerms2.maxW,
      );
      const tail = words.slice(mid).join(' ');
      if (tail) {
        hblPutLine(
          page,
          fonts,
          frame,
          slots.freightTerms3.x,
          slots.freightTerms3.y,
          tail,
          slots.freightTerms3.size,
          slots.freightTerms3.maxW,
        );
      }
    } else {
      hblPutLine(
        page,
        fonts,
        frame,
        slots.freightTerms2.x,
        slots.freightTerms2.y,
        rest,
        slots.freightTerms2.size,
        slots.freightTerms2.maxW,
      );
    }
  }
  if (slots.freightPrepaid && /prepaid/i.test(freightTerms)) {
    hblPutLine(
      page,
      fonts,
      frame,
      slots.freightPrepaid.x,
      slots.freightPrepaid.y,
      'FREIGHT PREPAID',
      slots.freightPrepaid.size,
      slots.freightPrepaid.maxW,
    );
  }
}
