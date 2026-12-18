import { type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import {
  hblPackagesLine,
  hblPrintable,
  hblPutLine,
  hblPutWrapped,
  hblRealMarksOnly,
  hblWithUnit,
  hblWipe,
} from '../hblShared/hblBoundText';
import { strokeFgHblFormat16SectionGrid } from './stampFgHblFormat16Chrome';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const SIZE = 8;

function normalizeFreight(raw: string): string {
  const freightRaw = String(raw || '').trim();
  if (!freightRaw) return '';
  return /freight/i.test(freightRaw)
    ? freightRaw.toUpperCase()
    : freightRaw.toUpperCase() === 'COLLECT' || freightRaw.toUpperCase() === 'PREPAID'
      ? freightRaw.toUpperCase()
      : `FREIGHT ${freightRaw.toUpperCase()}`;
}

function containerLines(values: Record<string, string>): string[] {
  const raw = hblPrintable(values.containerNo || '');
  const type = hblPrintable(values.containerType || '');
  const seal = hblPrintable(values.sealNo || '');
  const withoutSeal = raw.replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '').trim();
  const numbers = withoutSeal
    .split(/[,;/|]+/)
    .map((p) => hblPrintable(p))
    .filter(Boolean)
    .filter((p, i, all) => all.findIndex((x) => x.toUpperCase() === p.toUpperCase()) === i);
  const lines: string[] = [];
  for (const num of numbers) {
    lines.push(type && numbers.length === 1 ? `${num} - ${type}` : num);
  }
  if (type && numbers.length > 1) lines.push(type);
  if (seal) lines.push(`Actual Seal : ${seal}`);
  return lines.slice(0, 6);
}

/**
 * FG_HBL_FORMAT_16 — live routing / container / cargo at pin anchors.
 * Does not restamp parties (generic Consignor band) or change label colors.
 */
export function stampFgHblFormat16BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!/^FG_HBL_FORMAT_16$/i.test(face.code) || !data.entityBound) return;

  // Value-only wipes (inset) — section grid restored at end.
  hblWipe(page, 22, 530, 270, 14, frame);
  hblWipe(page, 22, 500, 270, 14, frame);
  hblWipe(page, 22, 474, 190, 12, frame);
  hblWipe(page, 22, 395, 190, 52, frame);
  hblWipe(page, 212, 385, 210, 62, frame);
  hblWipe(page, 442, 420, 120, 35, frame);

  const receipt = values.placeOfReceipt || values.departure || '';
  const loading = values.portOfLoading || values.departure || '';
  const discharge = values.portOfDischarge || values.destination || '';
  const delivery = values.placeOfDelivery || values.destination || '';
  const vessel = values.flightDate || values.vesselFlight || values.carrier || '';

  if (receipt) {
    hblPutWrapped(page, fonts, frame, 22, 537.5, receipt, SIZE, 135, 2, 9, {
      wipeCeiling: 550,
      floorY: 520,
    });
  }
  if (loading) {
    hblPutWrapped(page, fonts, frame, 164, 537.5, loading, SIZE, 130, 2, 9, {
      wipeCeiling: 550,
      floorY: 520,
    });
  }
  if (discharge) {
    hblPutWrapped(page, fonts, frame, 22, 508.5, discharge, SIZE, 135, 2, 9, {
      wipeCeiling: 520,
      floorY: 490,
    });
  }
  if (delivery) {
    hblPutWrapped(page, fonts, frame, 164, 508.5, delivery, SIZE, 130, 2, 9, {
      wipeCeiling: 520,
      floorY: 490,
    });
  }
  if (vessel) {
    hblPutWrapped(page, fonts, frame, 22, 480.5, vessel, SIZE, 200, 2, 9, {
      wipeCeiling: 490,
      floorY: 460,
    });
  }

  containerLines(values).forEach((line, i) => {
    const y = 442.5 - i * 11;
    if (y < 395) return;
    hblPutLine(page, fonts, frame, 23, y, line, SIZE, 95);
  });

  const marksLive = hblRealMarksOnly(values.marks || '', values.containerNo || '');
  if (marksLive) {
    hblPutWrapped(page, fonts, frame, 123, 442.5, marksLive, SIZE, 90, 3, 10, {
      wipeCeiling: 450,
      floorY: 410,
    });
  }
  if (values.pieces) {
    hblPutLine(page, fonts, frame, 216, 442.5, hblPackagesLine(values.pieces), SIZE, 100);
  }
  if (values.packagesLine) {
    hblPutLine(page, fonts, frame, 216, 428.5, values.packagesLine, SIZE, 160);
  }
  const goods = hblPrintable(values.nature || values.commodity || values.cargo || '');
  if (goods) {
    hblPutWrapped(page, fonts, frame, 216, 428.5, goods, SIZE, 180, 4, 10, {
      wipeCeiling: 450,
      floorY: 390,
    });
  }
  if (values.grossWeight) {
    hblPutLine(page, fonts, frame, 448.9, 442.5, hblWithUnit(values.grossWeight, 'KGS'), SIZE, 80);
  }
  if (values.measurement || values.chargeableWeight) {
    hblPutLine(
      page,
      fonts,
      frame,
      528.6,
      442.5,
      hblWithUnit(values.measurement || values.chargeableWeight, 'CBM'),
      SIZE,
      50,
    );
  }
  const freight = normalizeFreight(values.prepaidMark || values.freightTermsNote || '');
  if (freight) hblPutLine(page, fonts, frame, 216, 385.6, freight, SIZE, 160);

  strokeFgHblFormat16SectionGrid(page);
}
