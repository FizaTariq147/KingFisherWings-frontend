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
import { strokeHblDraftFormat23SectionGrid } from './stampHblDraftFormat23Chrome';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const SIZE = 7;
const GAP = 10;
const COL_W = 268;
const LEFT_X = 23;

/** Container particulars band — labels sit @377.7; stay above freight note @151.5. */
const CONTAINER_LABEL_Y = 377.7;
const CONTAINER_VALUE_Y = 365.5;
const CONTAINER_ROW_GAP = 11;
const CONTAINER_FLOOR_Y = 165;
/** Cargo Container No(s) column — below header @490.5, above container label row. */
const CARGO_CONTAINER_FLOOR_Y = 385;

function normalizeFreight(raw: string): string {
  const freightRaw = String(raw || '').trim();
  if (!freightRaw) return '';
  return /freight/i.test(freightRaw)
    ? freightRaw.toUpperCase()
    : freightRaw.toUpperCase() === 'COLLECT' || freightRaw.toUpperCase() === 'PREPAID'
      ? freightRaw.toUpperCase()
      : `FREIGHT ${freightRaw.toUpperCase()}`;
}

function containerNumbers(values: Record<string, string>, data: OfficialFaceData): string[] {
  const raw = hblPrintable(values.containerNo || data.containerNo || '');
  const withoutSeal = raw.replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '').trim();
  const fromJoined = [
    ...new Set(
      withoutSeal
        .split(/[,;/|]+/)
        .map((p) => hblPrintable(p))
        .filter(Boolean),
    ),
  ];
  if (fromJoined.length) return fromJoined;

  const rows = data.containerRows || [];
  return [
    ...new Set(
      rows
        .map((row) => {
          const marks = hblPrintable(row.marks || '');
          return (
            marks
              .split(/[,;/|]+/)
              .map((p) => hblPrintable(p))
              .filter(Boolean)[0] || ''
          );
        })
        .filter(Boolean),
    ),
  ];
}

/**
 * HBL_DRAFT_REPORT_FORMAT_23 (Jasper 23) — pin-anchor chrome on page 1 only.
 * Owns parties + MTD No. + routing + cargo + dynamic container particulars so
 * live values wrap whole-word inside each cell (never mid-word truncate /
 * spill past section floors). Section grid restored after wipes.
 */
export function stampHblDraftFormat23BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!/^HBL_DRAFT_REPORT_FORMAT_23$/i.test(face.code) || !data.entityBound) return;

  const numbers = containerNumbers(values, data);
  const containerRows = Math.max(numbers.length, 1);
  const containerBandH = Math.min(
    CONTAINER_VALUE_Y - CONTAINER_FLOOR_Y + 4,
    Math.max(22, containerRows * CONTAINER_ROW_GAP + 6),
  );

  // Value bands only — wipeCeiling stays below printed section labels.
  hblWipe(page, 22, 722, 270, 55, frame);
  hblWipe(page, 22, 640, 270, 60, frame);
  hblWipe(page, 22, 558, 270, 60, frame);
  hblWipe(page, 352, 780, 190, 16, frame);
  // Routing value rows (keep Vessel / Place of Acceptance / Place of Delivery labels).
  hblWipe(page, 22, 528, 270, 14, frame);
  hblWipe(page, 22, 498, 270, 14, frame);
  hblWipe(page, 300, 492, 130, 14, frame);
  hblWipe(page, 432, 496, 95, 14, frame);
  // Cargo body (below Mark/Container/Packages/Gross/Measurement headers @~490).
  hblWipe(page, 22, 410, 165, 55, frame);
  hblWipe(page, 188, 405, 230, 60, frame);
  hblWipe(page, 422, 420, 140, 50, frame);
  // Dynamic container particulars value band (below Container No./Seal No. labels @377.7).
  hblWipe(page, 22, CONTAINER_VALUE_Y - containerBandH + 4, 520, containerBandH, frame);
  // Footer value row (below Freight Amount / Number of Original MTD labels @132).
  hblWipe(page, 22, 100, 530, 14, frame);
  hblWipe(page, 22, 45, 270, 35, frame);

  const rawBl = String(values.hblNo || '').trim();
  const docNo =
    rawBl && !/^JB/i.test(rawBl) && !/\bJOB\b/i.test(rawBl) ? rawBl : '';
  if (docNo) hblPutLine(page, fonts, frame, 359, 789.4, docNo, 9, 190);

  const shipper = (data.shipperLines || []).map(hblPrintable).filter(Boolean).join(' ');
  hblPutWrapped(page, fonts, frame, LEFT_X, 776.5, shipper, SIZE, COL_W, 6, GAP, {
    wipeCeiling: 798,
    floorY: 724,
  });

  const consignee = (data.consigneeLines || []).map(hblPrintable).filter(Boolean).join(' ');
  hblPutWrapped(page, fonts, frame, LEFT_X, 700.5, consignee, SIZE, COL_W, 6, GAP, {
    wipeCeiling: 716,
    floorY: 642,
  });

  const notify = (data.notifyLines || []).map(hblPrintable).filter(Boolean).join(' ');
  hblPutWrapped(page, fonts, frame, LEFT_X, 614.5, notify || consignee, SIZE, COL_W, 5, GAP, {
    wipeCeiling: 632,
    floorY: 560,
  });

  const vessel = hblPrintable(values.flightDate || values.vesselFlight || values.carrier || '');
  const receipt = hblPrintable(values.placeOfReceipt || values.departure || '');
  const delivery = hblPrintable(values.placeOfDelivery || values.destination || '');
  const discharge = hblPrintable(values.portOfDischarge || values.destination || '');

  // Routing cells — wrap inside each cell; never erase Vessel/Acceptance labels @547.5
  // or Place of Delivery / Port of Discharge / Freight Payable labels @517.5.
  if (vessel) {
    hblPutWrapped(page, fonts, frame, 22, 533.5, vessel, SIZE, 130, 2, 9, {
      wipeCeiling: 545,
      floorY: 520,
    });
  }
  if (receipt) {
    hblPutWrapped(page, fonts, frame, 162, 533.5, receipt, SIZE, 130, 2, 9, {
      wipeCeiling: 545,
      floorY: 520,
    });
  }
  if (delivery) {
    hblPutWrapped(page, fonts, frame, 22, 504.5, delivery, SIZE, 130, 2, 9, {
      wipeCeiling: 515,
      floorY: 490,
    });
  }
  if (discharge) {
    hblPutWrapped(page, fonts, frame, 162, 504.5, discharge, SIZE, 130, 2, 9, {
      wipeCeiling: 515,
      floorY: 490,
    });
  }
  if (delivery || discharge) {
    hblPutWrapped(page, fonts, frame, 302, 500.5, delivery || discharge, SIZE, 125, 2, 9, {
      wipeCeiling: 514,
      floorY: 488,
    });
  }
  if (discharge || delivery) {
    hblPutWrapped(page, fonts, frame, 443, 503.5, discharge || delivery, SIZE, 90, 2, 9, {
      wipeCeiling: 514,
      floorY: 488,
    });
  }

  // Marks only when real marks — not a container-number echo.
  const marks = hblPrintable(values.marks || '');
  const marksTokens = marks
    .split(/[,;/|]+/)
    .map((p) => hblPrintable(p))
    .filter(Boolean);
  const marksOnlyContainers =
    marksTokens.length > 0 &&
    marksTokens.every((t) => numbers.some((n) => n.toUpperCase() === t.toUpperCase()));
  const realMarks = marks && !marksOnlyContainers ? marks : '';
  if (realMarks) {
    hblPutWrapped(page, fonts, frame, 23, 468.5, realMarks, SIZE, 90, 3, 9, {
      wipeCeiling: 486,
      floorY: CARGO_CONTAINER_FLOOR_Y,
    });
  }

  // Cargo Container No(s) — one line per container, stays above Container No. label row.
  if (numbers.length) {
    const maxCargoContainerLines = Math.max(
      1,
      Math.floor((468.5 - CARGO_CONTAINER_FLOOR_Y) / 9) + 1,
    );
    numbers.slice(0, maxCargoContainerLines).forEach((num, i) => {
      const y = 468.5 - i * 9;
      if (y < CARGO_CONTAINER_FLOOR_Y) return;
      hblPutLine(page, fonts, frame, 119.3, y, num, SIZE, 68);
    });
  }
  if (values.pieces) {
    hblPutWrapped(page, fonts, frame, 192, 467.5, hblPackagesLine(values.pieces), SIZE, 120, 2, 9, {
      wipeCeiling: 486,
      floorY: 445,
    });
  }
  if (values.grossWeight) {
    hblPutWrapped(
      page,
      fonts,
      frame,
      432,
      468.5,
      hblWithUnit(values.grossWeight, 'KGS'),
      SIZE,
      65,
      2,
      9,
      { wipeCeiling: 486, floorY: 445 },
    );
  }
  if (values.measurement || values.chargeableWeight) {
    hblPutWrapped(
      page,
      fonts,
      frame,
      510,
      468.5,
      hblWithUnit(values.measurement || values.chargeableWeight, 'CBM'),
      SIZE,
      55,
      2,
      9,
      { wipeCeiling: 486, floorY: 445 },
    );
  }
  const goods = hblPrintable(values.nature || values.commodity || values.cargo || '');
  if (goods) {
    hblPutWrapped(page, fonts, frame, 192, 439.5, goods, SIZE, 220, 4, GAP, {
      wipeCeiling: 465,
      floorY: 400,
    });
  }
  if (values.netWeight) {
    hblPutWrapped(
      page,
      fonts,
      frame,
      432,
      430.1,
      hblWithUnit(values.netWeight, 'KGS'),
      SIZE,
      65,
      2,
      9,
      { wipeCeiling: 445, floorY: 400 },
    );
  }
  const freight = normalizeFreight(values.prepaidMark || '');
  if (freight) {
    hblPutWrapped(page, fonts, frame, 192, 420.8, freight, SIZE, 220, 2, 9, {
      wipeCeiling: 435,
      floorY: 400,
    });
  }

  // Dynamic container particulars — every job container as its own row under labels.
  const type = hblPrintable(values.containerType || '');
  const sealMatch = hblPrintable(values.containerNo || '').match(/\bSEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const seal = hblPrintable(values.sealNo || '') || hblPrintable(sealMatch?.[1] || '');
  numbers.forEach((num, i) => {
    const y = CONTAINER_VALUE_Y - i * CONTAINER_ROW_GAP;
    if (y < CONTAINER_FLOOR_Y) return;
    // Stay below Container No. / Seal No. / No. of Pcs labels (@377.7).
    if (y > CONTAINER_LABEL_Y - 8) return;
    const line = i === 0 && type ? `${num} - ${type}` : num;
    hblPutWrapped(page, fonts, frame, 22, y, line, 8, 148, 1, 9, {
      wipeCeiling: CONTAINER_LABEL_Y - 1,
      floorY: CONTAINER_FLOOR_Y,
    });
    if (i === 0 && seal) {
      hblPutWrapped(page, fonts, frame, 177, y, seal, 8, 100, 1, 9, {
        wipeCeiling: CONTAINER_LABEL_Y - 1,
        floorY: CONTAINER_FLOOR_Y,
      });
    }
    if (i === 0 && values.pieces) {
      hblPutWrapped(page, fonts, frame, 283.5, y, hblPackagesLine(values.pieces), 8, 70, 1, 9, {
        wipeCeiling: CONTAINER_LABEL_Y - 1,
        floorY: CONTAINER_FLOOR_Y,
      });
    }
    if (i === 0 && values.grossWeight) {
      hblPutWrapped(page, fonts, frame, 357.8, y, values.grossWeight, 8, 60, 1, 9, {
        wipeCeiling: CONTAINER_LABEL_Y - 1,
        floorY: CONTAINER_FLOOR_Y,
      });
    }
    if (i === 0 && values.netWeight) {
      hblPutWrapped(page, fonts, frame, 425.1, y, values.netWeight, 8, 60, 1, 9, {
        wipeCeiling: CONTAINER_LABEL_Y - 1,
        floorY: CONTAINER_FLOOR_Y,
      });
    }
  });

  if (freight) {
    hblPutWrapped(page, fonts, frame, 23, 107.2, freight, SIZE, 90, 2, 9, {
      wipeCeiling: 120,
      floorY: 95,
    });
  }
  if (discharge || delivery) {
    hblPutWrapped(page, fonts, frame, 122, 107.2, discharge || delivery, SIZE, 190, 2, 9, {
      wipeCeiling: 120,
      floorY: 95,
    });
  }
  if (values.numberOfBls) {
    hblPutWrapped(page, fonts, frame, 323, 106.2, values.numberOfBls, SIZE, 95, 2, 9, {
      wipeCeiling: 120,
      floorY: 95,
    });
  }
  const issue =
    values.executedAt ||
    hblPrintable((data.companyAddress || '').split(/[,\n]/)[0] || '') ||
    '';
  if (issue) {
    hblPutWrapped(page, fonts, frame, 433, 106.7, issue, SIZE, 120, 2, 9, {
      wipeCeiling: 120,
      floorY: 95,
    });
  }

  const agent = hblPrintable(data.companyName || '');
  if (agent) {
    hblPutWrapped(page, fonts, frame, 22, 78, agent, SIZE, 260, 2, 9, {
      wipeCeiling: 90,
      floorY: 70,
    });
    const city = hblPrintable((data.companyAddress || '').split(/[,\n]/)[0] || '');
    if (city) {
      hblPutWrapped(page, fonts, frame, 22, 68, city, SIZE, 260, 1, 9, {
        wipeCeiling: 76,
        floorY: 60,
      });
    }
    if (data.companyPhone) {
      hblPutWrapped(
        page,
        fonts,
        frame,
        22,
        58,
        `TEL: ${hblPrintable(data.companyPhone)}`,
        SIZE,
        260,
        1,
        9,
        { wipeCeiling: 66, floorY: 48 },
      );
    }
  }

  strokeHblDraftFormat23SectionGrid(page);
}
