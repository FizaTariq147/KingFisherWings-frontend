import { type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import {
  hblPackagesLine,
  hblPrintable,
  hblPutLine,
  hblPutWrapped,
  hblWithUnit,
  hblWipe,
} from '../hblShared/hblBoundText';
import { strokeHblDraftFormat26SectionGrid } from './stampHblDraftFormat26Chrome';
import { isHblDraftFormat26Code } from './hblDraftFormat26.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const SIZE = 7.5;
const BL_VALUE = { x: 393, y: 788.3, size: 8, maxW: 140 };

/**
 * FORMAT_26: B/L + acceptance/POL/POD/delivery/vessel/marks/goods with
 * whole-word wrap; section grid restored after value wipes.
 */
export function stampHblDraftFormat26BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat26Code(face.code) || !data.entityBound) return;

  const hbl = hblPrintable(values.hblNo || data.hblNo || '');
  if (hbl) hblPutLine(page, fonts, frame, BL_VALUE.x, BL_VALUE.y, hbl, BL_VALUE.size, BL_VALUE.maxW);

  hblWipe(page, 22, 528, 145, 30, frame);
  hblWipe(page, 168, 528, 125, 30, frame);
  hblWipe(page, 22, 498, 145, 28, frame);
  hblWipe(page, 168, 498, 125, 28, frame);
  hblWipe(page, 22, 475, 250, 18, frame);
  hblWipe(page, 22, 350, 120, 100, frame);
  hblWipe(page, 140, 390, 90, 60, frame);
  hblWipe(page, 230, 340, 195, 90, frame);
  hblWipe(page, 430, 390, 140, 60, frame);

  const acceptance = hblPrintable(
    values.placeOfReceipt || data.placeOfReceipt || values.pol || data.pol || '',
  );
  const loading = hblPrintable(
    values.portOfLoading || data.portOfLoading || values.pol || data.pol || '',
  );
  const discharge = hblPrintable(
    values.portOfDischarge || data.portOfDischarge || values.pod || data.pod || '',
  );
  const delivery = hblPrintable(
    values.placeOfDelivery || data.placeOfDelivery || values.pod || data.pod || '',
  );
  const vessel = hblPrintable(
    values.vesselFlight || data.vesselFlight || values.flightDate || values.carrier || '',
  );
  const marks = hblPrintable(values.marks || data.marks || '');
  const pieces = hblPrintable(values.pieces || data.pieces || '');
  const goods = hblPrintable(
    values.commodity || data.commodity || values.nature || data.nature || '',
  );
  const gross = hblPrintable(values.grossWeight || data.grossWeight || '');
  const meas = hblPrintable(values.measurement || data.chargeableWeight || '');
  const net = hblPrintable(values.netWeight || data.netWeight || '');
  const freight = hblPrintable(
    values.freightTermsNote || data.freightTermsNote || values.prepaidMark || '',
  );
  const containers = hblPrintable(values.containerNo || data.containerNo || '')
    .replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '')
    .split(/[,;/|]+/)
    .map((p) => hblPrintable(p))
    .filter(Boolean);

  if (acceptance) hblPutWrapped(page, fonts, frame, 24, 543.5, acceptance, SIZE, 140, 2, 9);
  if (loading) hblPutWrapped(page, fonts, frame, 170, 543.5, loading, SIZE, 120, 2, 9);
  if (discharge) hblPutWrapped(page, fonts, frame, 24, 512.5, discharge, SIZE, 140, 2, 9);
  if (delivery) hblPutWrapped(page, fonts, frame, 170, 512.5, delivery, SIZE, 120, 2, 9);
  if (vessel) hblPutWrapped(page, fonts, frame, 24, 485.5, vessel, SIZE, 250, 2, 9);

  const marksLine = marks || containers[0] || '';
  if (marksLine) hblPutWrapped(page, fonts, frame, 24, 446.5, marksLine, SIZE, 110, 3, 9);
  containers.slice(marks ? 0 : 1, 2).forEach((c, i) => {
    hblPutLine(page, fonts, frame, 24, 383.4 - i * 12, c, SIZE, 110);
  });
  if (pieces) hblPutLine(page, fonts, frame, 145.2, 446.5, hblPackagesLine(pieces), SIZE, 85);
  if (goods) hblPutWrapped(page, fonts, frame, 233, 420.5, goods, SIZE, 185, 4, 11);
  if (freight) hblPutLine(page, fonts, frame, 233, 367.3, freight, SIZE, 185);
  if (gross) hblPutLine(page, fonts, frame, 434, 446.5, hblWithUnit(gross, 'KGS'), SIZE, 70);
  if (meas) hblPutLine(page, fonts, frame, 512, 446.5, hblWithUnit(meas, 'CBM'), SIZE, 55);
  if (net) hblPutLine(page, fonts, frame, 426, 396.5, hblWithUnit(net, 'KGS'), SIZE, 80);

  strokeHblDraftFormat26SectionGrid(page);
}
