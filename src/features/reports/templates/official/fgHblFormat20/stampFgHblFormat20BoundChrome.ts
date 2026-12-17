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
import { strokeFgHblFormat20SectionGrid } from './stampFgHblFormat20Chrome';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const SIZE = 8;
/** Container particulars band floor — stay above charges transition H 238. */
const CONTAINER_FLOOR_Y = 250;
const CONTAINER_ROW_GAP = 12;

function normalizeFreight(raw: string): string {
  const freightRaw = String(raw || '').trim();
  if (!freightRaw) return '';
  return /freight/i.test(freightRaw)
    ? freightRaw.toUpperCase()
    : freightRaw.toUpperCase() === 'COLLECT' || freightRaw.toUpperCase() === 'PREPAID'
      ? freightRaw.toUpperCase()
      : `FREIGHT ${freightRaw.toUpperCase()}`;
}

/** Short freight word for the Freight Terms cell (pin: PREPAID). */
function freightTermsWord(raw: string): string {
  const t = hblPrintable(raw).toUpperCase();
  if (!t) return '';
  if (/\bCOLLECT\b/.test(t)) return 'COLLECT';
  if (/\bPREPAID\b/.test(t)) return 'PREPAID';
  return t.slice(0, 24);
}

/** All container identities from joined containerNo and/or containerRows. */
function allContainerRows(
  values: Record<string, string>,
  data: OfficialFaceData,
): Array<{ number: string; type: string; seal: string }> {
  const type = hblPrintable(values.containerType || data.containerType || '');
  const sealGlobal = hblPrintable(values.sealNo || data.sealNo || '');
  const raw = hblPrintable(values.containerNo || data.containerNo || '');
  const withoutSeal = raw.replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '').trim();
  const fromJoined = withoutSeal
    .split(/[,;/|]+/)
    .map((p) => hblPrintable(p))
    .filter(Boolean)
    .filter((p, i, all) => all.findIndex((x) => x.toUpperCase() === p.toUpperCase()) === i);

  if (fromJoined.length) {
    return fromJoined.map((number, i) => ({
      number,
      type: i === 0 ? type : '',
      seal: i === 0 ? sealGlobal : '',
    }));
  }

  const rows = data.containerRows || [];
  if (!rows.length) return [];
  return rows
    .map((row) => {
      const marks = hblPrintable(row.marks || '');
      const number =
        marks
          .split(/[,;/|]+/)
          .map((p) => hblPrintable(p))
          .filter(Boolean)[0] || '';
      return { number, type: '', seal: '' };
    })
    .filter((r) => r.number)
    .filter(
      (r, i, all) =>
        all.findIndex((x) => x.number.toUpperCase() === r.number.toUpperCase()) === i,
    )
    .map((r, i) => ({
      ...r,
      type: i === 0 ? type : '',
      seal: i === 0 ? sealGlobal : '',
    }));
}

/**
 * FG_HBL_FORMAT_20 — live routing / container / cargo / footer at pin anchors.
 * Parties stay on the generic Shipper band; label colors untouched.
 * Multi-container jobs stamp every container identity row (dynamic).
 */
export function stampFgHblFormat20BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!/^FG_HBL_FORMAT_20$/i.test(face.code) || !data.entityBound) return;

  hblWipe(page, 22, 512, 270, 14, frame);
  hblWipe(page, 22, 484, 270, 14, frame);
  hblWipe(page, 22, 456, 270, 14, frame);
  // Cargo + multi-container particulars band.
  hblWipe(page, 22, CONTAINER_FLOOR_Y, 510, 418.5 - CONTAINER_FLOOR_Y + 8, frame);
  // Footer VALUE bands only — never nick labels
  // (Type/Place @189.5, Originals/Date @160.5–161.5, Freight/SOB @131.5, Charges @216.5).
  hblWipe(page, 22, 198, 170, 14, frame); // Charges Name values under label @216.5
  hblWipe(page, 202, 198, 90, 14, frame); // Terms values
  hblWipe(page, 302, 198, 250, 14, frame); // Invoice Party values
  hblWipe(page, 22, 168, 130, 14, frame); // Type of Service value @175.5
  hblWipe(page, 160, 168, 130, 14, frame); // Place of Issue value @175.5
  hblWipe(page, 22, 140, 130, 14, frame); // Originals value @147.5
  hblWipe(page, 160, 140, 130, 14, frame); // Date of Issue value @147.5
  hblWipe(page, 22, 114, 130, 10, frame); // Freight Terms value @117.5
  hblWipe(page, 160, 114, 130, 10, frame); // Shipped on Board value @117.5
  // Top Booking / Bill of Lading chips (pin samples skipped when bound).
  hblWipe(page, 300, 734, 128, 16, frame);
  hblWipe(page, 434, 734, 136, 16, frame);
  // Bottom "Bill of Lading Number" value (label @23,23.3 stays).
  hblWipe(page, 138, 18, 220, 14, frame);

  const blNo = hblPrintable(values.hblNo || data.hblNo || '');
  const bookingNo = hblPrintable(values.bookingNo || data.bookingNo || '');
  if (bookingNo) hblPutLine(page, fonts, frame, 302, 742.3, bookingNo, SIZE, 120);
  if (blNo) {
    hblPutLine(page, fonts, frame, 436, 742.3, blNo, SIZE, 130);
    hblPutLine(page, fonts, frame, 141, 23.3, blNo, 10, 200);
  }

  const receipt = values.placeOfReceipt || values.departure || '';
  const loading = values.portOfLoading || values.departure || '';
  const vessel = values.flightDate || values.vesselFlight || values.carrier || '';
  const discharge = values.portOfDischarge || values.destination || '';
  const delivery = values.placeOfDelivery || values.destination || '';
  const preCarriage = values.preCarriage || '';

  if (preCarriage) {
    hblPutWrapped(page, fonts, frame, 24, 520.5, preCarriage, SIZE, 130, 2, 9, {
      wipeCeiling: 532,
      floorY: 505,
    });
  }
  if (receipt) {
    hblPutWrapped(page, fonts, frame, 164, 520.5, receipt, SIZE, 130, 2, 9, {
      wipeCeiling: 532,
      floorY: 505,
    });
  }
  if (vessel) {
    hblPutWrapped(page, fonts, frame, 24, 492.5, vessel, SIZE, 130, 2, 9, {
      wipeCeiling: 504,
      floorY: 477,
    });
  }
  if (loading) {
    hblPutWrapped(page, fonts, frame, 164, 492.5, loading, SIZE, 130, 2, 9, {
      wipeCeiling: 504,
      floorY: 477,
    });
  }
  if (discharge) {
    hblPutWrapped(page, fonts, frame, 24, 464.5, discharge, SIZE, 130, 2, 9, {
      wipeCeiling: 476,
      floorY: 449,
    });
  }
  if (delivery) {
    hblPutWrapped(page, fonts, frame, 162, 464.5, delivery, SIZE, 130, 2, 9, {
      wipeCeiling: 476,
      floorY: 449,
    });
  }

  const rows = allContainerRows(values, data);
  const containerNos = rows.map((r) => r.number).filter(Boolean);

  // Marks column: real marks only. marksFromJob often falls back to joined
  // container nos — never echo those again above the container stack.
  const marks = hblPrintable(values.marks || '');
  const marksTokens = marks
    .split(/[,;/|]+/)
    .map((p) => hblPrintable(p))
    .filter(Boolean);
  const marksOnlyContainers =
    marksTokens.length > 0 &&
    marksTokens.every((t) =>
      containerNos.some((c) => c.toUpperCase() === t.toUpperCase()),
    );
  const realMarks = marks && !marksOnlyContainers ? marks : '';
  if (realMarks) {
    hblPutWrapped(page, fonts, frame, 23, 418.5, realMarks, SIZE, 70, 3, 10, {
      wipeCeiling: 426,
      floorY: 390,
    });
  }
  if (values.pieces) hblPutLine(page, fonts, frame, 192, 418.5, values.pieces, SIZE, 50);
  const goods = hblPrintable(values.nature || values.commodity || values.cargo || '');
  if (goods) {
    hblPutWrapped(page, fonts, frame, 252, 418.5, goods, SIZE, 200, 3, 10, {
      wipeCeiling: 426,
      floorY: 390,
    });
  }
  if (values.grossWeight) {
    hblPutLine(page, fonts, frame, 512.9, 418.5, hblWithUnit(values.grossWeight, 'KGS'), SIZE, 70);
  }
  const freightRaw =
    values.prepaidMark || values.freightTermsNote || values.incoterm || '';
  const freight = normalizeFreight(freightRaw);
  if (freight) hblPutLine(page, fonts, frame, 252, 386.3, freight, SIZE, 200);

  // Dynamic container particulars — one row per container (not first-only).
  rows.forEach((row, i) => {
    const y = 351.5 - i * CONTAINER_ROW_GAP;
    if (y < CONTAINER_FLOOR_Y) return;
    if (row.number) hblPutLine(page, fonts, frame, 23, y, row.number, SIZE, 95);
    if (row.type) hblPutLine(page, fonts, frame, 127, y, row.type, SIZE, 90);
    if (row.seal) hblPutLine(page, fonts, frame, 231, y, row.seal, SIZE, 90);
    if (i === 0 && values.pieces) {
      hblPutLine(page, fonts, frame, 342, y, hblPackagesLine(values.pieces), SIZE, 120);
    }
    if (i === 0 && values.grossWeight) {
      hblPutLine(page, fonts, frame, 476, y, values.grossWeight, SIZE, 80);
    }
  });

  // Charges Name / Terms / Invoice Party (pin labels @216.5; values under H 225).
  const chargesName = hblPrintable(
    (data.lines || [])
      .map((line) => hblPrintable(line.description || ''))
      .filter(Boolean)[0] ||
      data.remarks ||
      '',
  );
  if (chargesName) {
    hblPutWrapped(page, fonts, frame, 23, 206.5, chargesName, SIZE, 170, 2, 9, {
      wipeCeiling: 216,
      floorY: 198,
    });
  }
  const termsCell = freightTermsWord(freightRaw);
  if (termsCell) hblPutLine(page, fonts, frame, 202, 206.5, termsCell, SIZE, 90);
  const invoiceParty = hblPrintable(
    (data.billToLines || []).map(hblPrintable).filter(Boolean)[0] ||
      (data.consigneeLines || []).map(hblPrintable).filter(Boolean)[0] ||
      '',
  );
  if (invoiceParty) {
    hblPutWrapped(page, fonts, frame, 302, 206.5, invoiceParty, SIZE, 250, 2, 9, {
      wipeCeiling: 216,
      floorY: 198,
    });
  }

  // Type of Service / Place of Issue / Originals / Date / Freight / SOB (pin ys).
  // Values sit under labels — keep wipeCeiling below label baselines.
  const service = hblPrintable(values.loadType || data.loadType || '');
  if (service) hblPutLine(page, fonts, frame, 22, 175.5, service, SIZE, 130);
  const issuePlace = hblPrintable(values.executedAt || data.executedAt || '');
  if (issuePlace) {
    hblPutWrapped(page, fonts, frame, 162, 175.5, issuePlace, SIZE, 130, 1, 9, {
      wipeCeiling: 184,
      floorY: 168,
    });
  }
  const originals = hblPrintable(values.numberOfBls || data.numberOfBls || '');
  if (originals) hblPutLine(page, fonts, frame, 22, 147.5, originals, SIZE, 130);
  const issueDate = hblPrintable(
    values.executedOn ||
      data.executedOn ||
      (data as OfficialFaceData & { invoiceDate?: string }).invoiceDate ||
      '',
  );
  if (issueDate) hblPutLine(page, fonts, frame, 162, 147.5, issueDate, SIZE, 130);
  if (termsCell) hblPutLine(page, fonts, frame, 22, 117.5, termsCell, SIZE, 130);
  const sob = hblPrintable(
    values.shippedOnBoardDate ||
      data.shippedOnBoardDate ||
      (data as OfficialFaceData & { onBoardDate?: string }).onBoardDate ||
      '',
  );
  if (sob) hblPutLine(page, fonts, frame, 162, 117.5, sob, SIZE, 130);

  strokeFgHblFormat20SectionGrid(page);
}
