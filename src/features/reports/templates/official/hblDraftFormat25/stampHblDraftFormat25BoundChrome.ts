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
import { strokeHblDraftFormat25SectionGrid } from './stampHblDraftFormat25Chrome';
import { isHblDraftFormat25Code } from './hblDraftFormat25.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const SIZE = 7;
const GAP = 9;
/** Marks / container stack — below header @496.7, above freight transition @254. */
const CARGO_MARKS_FLOOR_Y = 268;
const CARGO_MARKS_TOP_Y = 482.5;
const CONTAINER_ROW_GAP = 11;
const MARKS_COL_W = 120;

/**
 * FORMAT_25: Booking/BL + routing + dynamic cargo containers + issue grid —
 * whole-word wrap inside each cell; section labels kept via wipeCeiling/floorY;
 * section grid restored after value-band wipes.
 */
export function stampHblDraftFormat25BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat25Code(face.code) || !data.entityBound) return;

  const booking = hblPrintable(
    values.bookingNo || values.referenceNo || data.bookingNo || data.referenceNo || '',
  );
  const hbl = hblPrintable(values.hblNo || data.hblNo || '');
  const preCarriage = hblPrintable(values.preCarriage || data.preCarriage || '');
  const receipt = hblPrintable(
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
  const move = hblPrintable(values.loadType || data.loadType || '');
  const marks = hblPrintable(values.marks || data.marks || '');
  const pieces = hblPrintable(values.pieces || data.pieces || '');
  const goods = hblPrintable(
    values.commodity || data.commodity || values.nature || data.nature || '',
  );
  const gross = hblPrintable(values.grossWeight || data.grossWeight || '');
  const net = hblPrintable(values.netWeight || data.netWeight || '');
  const meas = hblPrintable(values.measurement || data.chargeableWeight || '');
  const freight = hblPrintable(
    values.freightTermsNote || data.freightTermsNote || values.prepaidMark || '',
  );
  const type = hblPrintable(values.containerType || data.containerType || '');
  const seal = hblPrintable(values.sealNo || data.sealNo || '');
  const originals = hblPrintable(values.numberOfBls || data.numberOfBls || '');
  const issuePlace = hblPrintable(values.executedAt || data.executedAt || '');
  const issueDate = hblPrintable(values.executedOn || data.executedOn || data.invoiceDate || '');
  const freightPayable = hblPrintable(
    values.freightPayableAt || loading || receipt || issuePlace || '',
  );

  const containers = [
    ...new Set(
      hblPrintable(values.containerNo || data.containerNo || '')
        .replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '')
        .split(/[,;/|]+/)
        .map((p) => hblPrintable(p))
        .filter(Boolean),
    ),
  ];
  if (!containers.length && (data.containerRows || []).length) {
    for (const row of data.containerRows || []) {
      const n =
        hblPrintable(row.marks || '')
          .split(/[,;/|]+/)
          .map((p) => hblPrintable(p))
          .filter(Boolean)[0] || '';
      if (n && !containers.some((c) => c.toUpperCase() === n.toUpperCase())) {
        containers.push(n);
      }
    }
  }

  // —— Value-band wipes (keep section labels above wipeCeiling) ——
  // Booking / BL values under labels @741.5.
  hblWipe(page, 300, 722, 135, 16, frame);
  hblWipe(page, 439, 722, 130, 16, frame);
  // Routing value rows (labels PRE-CARRIAGE / PLACE OF RECEIPT @589.5,
  // VESSEL VOYAGE / PORT OF LOADING @563.5, POD / PLACE OF DELIVERY @536.5).
  hblWipe(page, 21, 548, 135, 28, frame);
  hblWipe(page, 163, 548, 135, 28, frame);
  hblWipe(page, 302, 548, 120, 28, frame);
  hblWipe(page, 21, 520, 135, 28, frame);
  hblWipe(page, 163, 520, 135, 28, frame);
  hblWipe(page, 21, 505, 135, 20, frame);
  hblWipe(page, 163, 505, 135, 20, frame);
  // Full marks / container column — clears pin CONTAINER NO / seal leftovers.
  hblWipe(
    page,
    21,
    CARGO_MARKS_FLOOR_Y,
    130,
    CARGO_MARKS_TOP_Y - CARGO_MARKS_FLOOR_Y + 8,
    frame,
  );
  hblWipe(page, 150, 430, 70, 55, frame);
  hblWipe(page, 220, 430, 205, 55, frame);
  // Weight / measurement values (keep WEIGHT / MEASUREMENT headers @496.7).
  hblWipe(page, 430, 448, 80, 30, frame);
  hblWipe(page, 508, 448, 60, 30, frame);
  if (net) hblWipe(page, 430, 420, 80, 18, frame);
  // Issue grid values (right of FREIGHT PAYABLE / No OF ORIGINAL / PLACE AND DATE).
  hblWipe(page, 400, 88, 170, 36, frame);

  if (booking) {
    hblPutWrapped(page, fonts, frame, 302, 729.5, booking, SIZE, 130, 2, GAP, {
      wipeCeiling: 740,
      floorY: 716,
    });
  }
  if (hbl) {
    hblPutWrapped(page, fonts, frame, 441, 729.5, hbl, SIZE, 125, 2, GAP, {
      wipeCeiling: 740,
      floorY: 716,
    });
  }

  if (preCarriage) {
    hblPutWrapped(page, fonts, frame, 22, 576.5, preCarriage, SIZE, 130, 2, GAP, {
      wipeCeiling: 587,
      floorY: 560,
    });
  }
  if (receipt) {
    hblPutWrapped(page, fonts, frame, 164, 576.5, receipt, SIZE, 130, 2, GAP, {
      wipeCeiling: 587,
      floorY: 560,
    });
  }
  if (move) {
    hblPutWrapped(page, fonts, frame, 303, 576.5, move, SIZE, 120, 2, GAP, {
      wipeCeiling: 587,
      floorY: 560,
    });
  }
  if (vessel) {
    hblPutWrapped(page, fonts, frame, 22, 550.5, vessel, SIZE, 130, 2, GAP, {
      wipeCeiling: 561,
      floorY: 530,
    });
  }
  if (loading) {
    hblPutWrapped(page, fonts, frame, 164, 550.5, loading, SIZE, 130, 2, GAP, {
      wipeCeiling: 561,
      floorY: 530,
    });
  }
  if (discharge) {
    hblPutWrapped(page, fonts, frame, 22, 523.5, discharge, SIZE, 130, 2, GAP, {
      wipeCeiling: 534,
      floorY: 510,
    });
  }
  if (delivery) {
    hblPutWrapped(page, fonts, frame, 164, 523.5, delivery, SIZE, 130, 2, GAP, {
      wipeCeiling: 534,
      floorY: 510,
    });
  }

  // Marks column: real marks only (never echo container-number fallback).
  const marksTokens = marks
    .split(/[,;/|]+/)
    .map((p) => hblPrintable(p))
    .filter(Boolean);
  const marksOnlyContainers =
    marksTokens.length > 0 &&
    marksTokens.every((t) => containers.some((c) => c.toUpperCase() === t.toUpperCase()));
  const realMarks = marks && !marksOnlyContainers ? marks : '';

  let cy = CARGO_MARKS_TOP_Y;
  if (realMarks) {
    hblPutWrapped(page, fonts, frame, 23, cy, realMarks, SIZE, MARKS_COL_W, 2, GAP, {
      wipeCeiling: 494,
      floorY: CARGO_MARKS_FLOOR_Y,
    });
    cy -= 18;
  }

  // Dynamic container stack — every job container under CONTAINER NO : (no hard cap).
  if (containers.length) {
    if (cy >= CARGO_MARKS_FLOOR_Y + CONTAINER_ROW_GAP) {
      hblPutLine(page, fonts, frame, 23, cy, 'CONTAINER NO :', SIZE, MARKS_COL_W);
      cy -= CONTAINER_ROW_GAP;
    }
    containers.forEach((c, i) => {
      if (cy < CARGO_MARKS_FLOOR_Y) return;
      const line = i === 0 && type ? `${c} - ${type}` : c;
      hblPutWrapped(page, fonts, frame, 23, cy, line, SIZE, MARKS_COL_W, 1, GAP, {
        wipeCeiling: 494,
        floorY: CARGO_MARKS_FLOOR_Y,
      });
      cy -= CONTAINER_ROW_GAP;
    });
    if (seal && cy >= CARGO_MARKS_FLOOR_Y) {
      hblPutWrapped(page, fonts, frame, 23, cy, `SEAL: ${seal}`, SIZE, MARKS_COL_W, 1, GAP, {
        wipeCeiling: 494,
        floorY: CARGO_MARKS_FLOOR_Y,
      });
    }
  }

  if (pieces) {
    hblPutWrapped(page, fonts, frame, 152, 482.5, hblPackagesLine(pieces), SIZE, 65, 2, GAP, {
      wipeCeiling: 494,
      floorY: 455,
    });
  }
  if (goods) {
    hblPutWrapped(page, fonts, frame, 222, 473.1, goods, SIZE, 200, 5, 10, {
      wipeCeiling: 494,
      floorY: 400,
    });
  }
  if (freight) {
    hblPutWrapped(page, fonts, frame, 222, 430, freight, SIZE, 200, 2, GAP, {
      wipeCeiling: 445,
      floorY: 400,
    });
  }
  if (gross) {
    hblPutWrapped(page, fonts, frame, 432, 455, hblWithUnit(gross, 'KGS'), SIZE, 75, 2, GAP, {
      wipeCeiling: 468,
      floorY: 440,
    });
  }
  if (meas) {
    hblPutWrapped(page, fonts, frame, 512, 473.1, hblWithUnit(meas, 'CBM'), SIZE, 55, 2, GAP, {
      wipeCeiling: 494,
      floorY: 450,
    });
  }
  if (net) {
    hblPutWrapped(page, fonts, frame, 432, 430, hblWithUnit(net, 'KGS'), SIZE, 75, 2, GAP, {
      wipeCeiling: 440,
      floorY: 415,
    });
  }

  // Issue grid — values stay right of labels; never nick FREIGHT PAYABLE /
  // No OF ORIGINAL B/Ls / PLACE AND DATE OF ISSUE.
  if (freightPayable) {
    hblPutWrapped(page, fonts, frame, 405, 117.5, freightPayable, SIZE, 160, 2, GAP, {
      wipeCeiling: 124,
      floorY: 108,
    });
  }
  if (originals) {
    hblPutWrapped(page, fonts, frame, 405, 105.5, originals, SIZE, 160, 2, GAP, {
      wipeCeiling: 112,
      floorY: 96,
    });
  }
  const issueLine = [issuePlace, issueDate].filter(Boolean).join(' ');
  if (issueLine) {
    hblPutWrapped(page, fonts, frame, 405, 93.5, issueLine, SIZE, 160, 2, GAP, {
      wipeCeiling: 101,
      floorY: 86,
    });
  }

  strokeHblDraftFormat25SectionGrid(page);
}
