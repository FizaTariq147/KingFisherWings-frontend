import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import {
  hblFitWholeWords,
  hblPrintable,
  hblPutWrapped,
  hblRealMarksOnly,
  hblSplitContainerNumbers,
  hblWipe,
  hblWithUnit,
} from '../hblShared/hblBoundText';
import {
  HBL_DRAFT_FORMAT_6_CODE,
  type HblDraftFormat6ContainerRow,
} from './hblDraftFormat6.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);
/** Cargo band must stop above freight/totals footer (~y 194). */
const CARGO_FLOOR_Y = 210;
const ROW_STEP = 28;

const printable = hblPrintable;
const wipe = hblWipe;
const withUnit = hblWithUnit;

function put(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  x: number,
  y: number,
  text: string | undefined,
  size: number,
  maxWidth: number,
  wipeH = size + 3,
): void {
  const live = printable(text || '');
  if (!live) return;
  wipe(page, Math.max(0, x - 1), y - 1, maxWidth, wipeH, frame);
  let s = size;
  let line = hblFitWholeWords(fonts.latin, live, s, maxWidth);
  while (s > 5.5 && fonts.latin.widthOfTextAtSize(line, s) > maxWidth) {
    s -= 0.25;
    line = hblFitWholeWords(fonts.latin, live, s, maxWidth);
  }
  if (!line) return;
  page.drawText(line, {
    x,
    y,
    size: Math.max(5.5, Math.min(s, 18)),
    font: fonts.latin,
    color: INK,
  });
}

function parseContainerIdentity(marks: string): {
  containerLine: string;
  typeLine: string;
  marksOnly: string;
} {
  const raw = String(marks || '').trim();
  if (!raw) return { containerLine: '', typeLine: '', marksOnly: '' };
  // Bare marks (e.g. NIL MARKS) must never land in the container column.
  if (/^(NIL\s*MARKS?|N\/?A|NONE)$/i.test(raw) || /^MARKS?\b/i.test(raw)) {
    return { containerLine: '', typeLine: '', marksOnly: raw };
  }
  const parts = raw
    .split(/\s*\/\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  const typePart = parts.find((p) => /\d+'\s*[A-Z]+/i.test(p) || /\bX\s*\d+\b/i.test(p));
  const sealPart = parts.find((p) => /SEAL/i.test(p));
  const marksPart = parts.find((p) => /MARK/i.test(p) || /^NIL\b/i.test(p));
  const containerPart =
    parts.find((p) => p !== typePart && p !== sealPart && p !== marksPart) || '';
  // Do not fall back to marksPart as container identity.
  const containerLine = [containerPart, sealPart].filter(Boolean).join(' / ');
  const typeLine = typePart
    ? typePart.startsWith('/')
      ? typePart
      : `/ ${typePart.replace(/^\/\s*/, '')}`
    : '';
  return {
    containerLine,
    typeLine,
    marksOnly: marksPart || (!containerPart && !sealPart && !typePart ? raw : ''),
  };
}

function normalizeFreight(raw: string): string {
  const freightRaw = String(raw || '').trim();
  if (!freightRaw) return '';
  return /freight/i.test(freightRaw)
    ? freightRaw.toUpperCase()
    : `FREIGHT ${freightRaw.toUpperCase()}`;
}

/**
 * HBL Draft Report Format-6 (sea from-job BL draft): wipe pin demo routing/cargo
 * and stamp live job fields at the measured sample anchors (reference layout).
 */
export function stampHblDraftFormat6BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (face.code.toUpperCase() !== HBL_DRAFT_FORMAT_6_CODE || !data.entityBound) return;

  const stamp = (
    x: number,
    y: number,
    text: string | undefined,
    size: number,
    maxWidth: number,
    wipeH = size + 3,
  ) => put(page, fonts, frame, x, y, text, size, maxWidth, wipeH);

  // Bill of Lading No. — never a job number (JB…).
  const rawBl = String(values.hblNo || '').trim();
  const docNo =
    rawBl && !/^JB/i.test(rawBl) && !/\bJOB\b/i.test(rawBl) ? rawBl : '';
  if (docNo) stamp(302, 770, docNo, 9, 200);

  // Job No. cell (pin Job ref @ ~401,553.6 under "Job No." — wipe value band first).
  if (values.jobNumber) {
    wipe(page, 360, 548, 210, 16, frame);
    stamp(372, 553.6, `Job ref: ${values.jobNumber}`, 8, 190);
  }

  // Distinct routing fields (fall back to departure/destination when unset).
  const receipt = values.placeOfReceipt || values.departure || '';
  const loading = values.portOfLoading || values.departure || '';
  const vessel = values.flightDate || '';
  const discharge = values.portOfDischarge || values.destination || '';
  const delivery = values.placeOfDelivery || values.destination || '';
  const preCarriage = values.preCarriage || '';
  const numberOfBls = values.numberOfBls || '';

  if (receipt) stamp(20, 542.5, receipt, 8, 140);
  if (loading) stamp(170, 542.5, loading, 8, 120);
  // Pre-carriage value sits right of its label — never overwrite Job No. / POR values.
  if (preCarriage) stamp(390, 542.5, preCarriage, 8, 100);
  if (vessel) stamp(20, 515.5, vessel, 8, 140);
  if (discharge) stamp(170, 515.5, discharge, 8, 120);
  if (delivery) stamp(302, 515.5, delivery, 8, 140);
  if (numberOfBls) stamp(478.5, 515.5, numberOfBls, 8, 60);

  // Pin standalone unit glyphs @ (484.1,479.5) KGS and (555.2,479.5) CBM — wipe
  // before stamping combined "n KGS" / "n CBM" so units never double-print.
  wipe(page, 478, 476, 40, 16, frame);
  wipe(page, 548, 476, 30, 16, frame);

  const containerNos = hblSplitContainerNumbers(values.containerNo || '');
  const rows: HblDraftFormat6ContainerRow[] = data.containerRows?.length
    ? data.containerRows
    : containerNos.length || values.pieces || values.nature || values.marks
      ? containerNos.length
        ? containerNos.map((num, i) => ({
            marks: [
              num,
              i === 0 && values.containerType ? `${values.containerType} X 1` : '',
              i === 0 && values.sealNo ? `SEAL NO. : ${values.sealNo}` : '',
            ]
              .filter(Boolean)
              .join(' / '),
            packages: i === 0 && values.pieces ? `${values.pieces} PACKAGES` : '',
            description: i === 0 ? values.nature || '' : '',
            weight: i === 0 ? values.grossWeight || '' : '',
            measurement: i === 0 ? values.chargeableWeight || '' : '',
          }))
        : [
            {
              marks: '',
              packages: values.pieces ? `${values.pieces} PACKAGES` : '',
              description: values.nature || '',
              weight: values.grossWeight || '',
              measurement: values.chargeableWeight || '',
            },
          ]
      : [];

  let cursorY = 479.5;
  let lastMarks = '';
  let stampedFcl = false;
  let descriptionSeed = '';
  let anyContainerIdentity = false;
  const stampedContainerNos: string[] = [];

  for (let i = 0; i < rows.length; i += 1) {
    if (cursorY < CARGO_FLOOR_Y + ROW_STEP) break;
    const row = rows[i]!;
    const id = parseContainerIdentity(row.marks);
    if (id.containerLine) {
      anyContainerIdentity = true;
      stampedContainerNos.push(...hblSplitContainerNumbers(id.containerLine));
      stamp(21, cursorY, id.containerLine, 8, 145, 12);
    }
    if (row.packages) {
      const pkgs = /PACKAGES|CTN|PKGS/i.test(row.packages)
        ? row.packages
        : `${row.packages} PACKAGES`;
      // Same baseline as pin packages / weight / measurement (479.5).
      wipe(page, 164, cursorY - 2, 64, 14, frame);
      stamp(166.2, cursorY, pkgs, 8, 60, 12);
    }
    if (!stampedFcl && (id.containerLine || id.typeLine)) {
      stamp(233, cursorY - 1, 'FCL', 8, 40);
      stampedFcl = true;
    }
    if (row.weight) {
      // Wipe value + pin unit band so "100 KGS" appears once (no dual KGS).
      wipe(page, 420, cursorY - 2, 110, 14, frame);
      stamp(423.9, cursorY, withUnit(row.weight, 'KGS'), 8, 90, 12);
    }
    if (row.measurement) {
      wipe(page, 505, cursorY - 2, 72, 14, frame);
      stamp(510.6, cursorY, withUnit(row.measurement, 'CBM'), 8, 65, 12);
    }
    if (id.typeLine && cursorY - 10.8 >= CARGO_FLOOR_Y) {
      anyContainerIdentity = true;
      stamp(21, cursorY - 10.8, id.typeLine, 8, 140);
    }
    if (id.marksOnly) lastMarks = id.marksOnly;
    if (!descriptionSeed && row.description) descriptionSeed = row.description;
    cursorY -= anyContainerIdentity || row.packages ? ROW_STEP : 0;
    if (!anyContainerIdentity && !row.packages && (row.weight || row.measurement || row.description)) {
      // Weight/meas/desc without container still consume one band row once.
      cursorY = Math.min(cursorY, 479.5 - ROW_STEP);
    }
  }

  const natureRaw = printable(descriptionSeed || values.nature || '');
  const natureY = Math.min(442.5, Math.max(CARGO_FLOOR_Y, cursorY + 8));
  if (natureRaw && natureY >= CARGO_FLOOR_Y) {
    hblPutWrapped(page, fonts, frame, 233, natureY, natureRaw, 8, 200, 4, 10, {
      wipeCeiling: natureY + 10,
      floorY: CARGO_FLOOR_Y,
    });
  }

  // Marks & Nos. band — real marks only (never echo container numbers already stamped).
  const dedupeNos = [
    ...new Set([...containerNos, ...stampedContainerNos].map(printable).filter(Boolean)),
  ];
  const marksLive =
    hblRealMarksOnly(values.marks || lastMarks || '', dedupeNos) || 'NIL MARKS';
  stamp(21, 436.6, marksLive, 8, 140);

  const freight = normalizeFreight(values.prepaidMark || '');
  if (freight) {
    stamp(233, 421, freight, 8, 200);
    stamp(233, 410.3, "ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT", 8, 220);
  }

  const containerType = String(values.containerType || '').trim();
  const inWords =
    String(values.containersInWords || '').trim() ||
    (rows.length > 1
      ? `${rows.length} CONTAINERS ONLY`
      : containerType
        ? `ONE(1X${containerType}) CONTAINER ONLY`
        : values.pieces
          ? `TOTAL : (${values.pieces}) PACKAGES ONLY`
          : '');
  if (inWords) stamp(146, 194.5, inWords, 8, 240);
  if (values.executedOn) stamp(460, 188.3, values.executedOn, 8, 80);

  if (freight) {
    stamp(21, 153.5, freight, 8, 160);
    const payableAt = String(values.portOfLoading || values.departure || '').trim();
    if (payableAt) {
      stamp(21, 140.5, `PAYABLE AT : ${payableAt}`, 8, 180);
    }
    stamp(21, 127.7, 'AS ARRANGED', 8, 100);
  }

  // Branding `signatureBy` already paints "By {company}" — do not double-stamp.
  // Carrier under the signature line only (pin CMA CGM @ 309,44.5).
  const carrierName = String(values.carrier || '')
    .replace(/\/.*$/, '')
    .trim();
  if (carrierName && !/^\d+$/.test(carrierName) && !/zoyan|king\s*fisher/i.test(carrierName)) {
    wipe(page, 307, 42.5, 160, 14, frame);
    stamp(309, 44.5, carrierName, 8, 160, 12);
  }

  // Face skips y<55 when footer slots exist ("Place and Date of Issue" + "DRAFT"
  // are in that band). Stamp once after wipe — never double-paint.
  wipe(page, 19, 27.5, 110, 14, frame);
  stamp(21, 29.7, 'Place and Date of Issue', 8, 100, 12);
  const placeDate = [values.executedAt, values.executedOn]
    .map((p) => String(p || '').trim())
    .filter(Boolean)
    .join(' ');
  if (placeDate) {
    wipe(page, 119, 27.5, 200, 14, frame);
    stamp(121, 29.5, placeDate, 8, 200, 12);
  }
  wipe(page, 458, 27, 70, 16, frame);
  stamp(461.7, 30, 'DRAFT', 11, 60, 14);
}
