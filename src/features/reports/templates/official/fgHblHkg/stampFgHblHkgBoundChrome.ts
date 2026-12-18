import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblRealMarksOnly, hblSplitContainerNumbers } from '../hblShared/hblBoundText';
import {
  FG_HBL_HKG_CODE,
  type FgHblHkgContainerRow,
} from './fgHblHkg.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);
/** Cargo band must stop above freight/totals footer (~y 194). */
const CARGO_FLOOR_Y = 210;
const ROW_STEP = 28;

/** Pin rpm_ref_245 section grid (measured face lines). */
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const COL_DIVIDER_X = 299.5;
const PARTY_RIGHT = 300;
const AGENT_LEFT = 299;
const AGENT_RIGHT = 574;
const AGENT_BAND_RIGHT = 575;
const SECTION_TH = 0.55;

/**
 * Restore Shipper / Consignee / Notify / Agent / routing cell rules after
 * branding + party wipes nick them (Format-29 strokeIssuerGrid pattern).
 */
export function strokeFgHblHkgSectionGrid(page: PDFPage): void {
  const color = INK;
  const th = SECTION_TH;
  const h = (y: number, x1: number, x2: number) =>
    page.drawLine({
      start: { x: x1, y },
      end: { x: x2, y },
      thickness: th,
      color,
    });
  const v = (x: number, y1: number, y2: number) =>
    page.drawLine({
      start: { x, y: y1 },
      end: { x, y: y2 },
      thickness: th,
      color,
    });

  // Center party | agent divider (full party+routing stack).
  v(COL_DIVIDER_X, 512, 791);

  // Header / BL band top + agent BL-cell floor.
  h(790.5, PAGE_LEFT, PAGE_RIGHT);
  h(776.5, PARTY_RIGHT, AGENT_BAND_RIGHT);

  // Shipper | Consignee (left only) — must meet center V.
  h(713.5, PAGE_LEFT, PARTY_RIGHT);
  // Consignee | Notify Party (left only) — Notify top.
  h(640.5, PAGE_LEFT, PARTY_RIGHT);
  // Agent band under logo (right of divider).
  h(701.5, AGENT_LEFT, AGENT_RIGHT);

  // Notify bottom / Place-of-Receipt top — full width (Notify cell closes here).
  h(565.5, PAGE_LEFT, PAGE_RIGHT);

  // Routing mid-grid horizontals.
  h(536.5, PAGE_LEFT, PAGE_RIGHT);
  h(511.5, PAGE_LEFT, PAGE_RIGHT);
  h(488.5, PAGE_LEFT, PAGE_RIGHT);

  // Routing column dividers (pin).
  v(168.5, 512, 566);
  v(420.5, 512, 537);
  v(420.5, 488, 512);
  v(500.5, 488, 512);
}

function printable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapTextToWidth(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
  maxLines: number,
): string[] {
  const cleaned = printable(text);
  if (!cleaned) return [];
  if (maxLines < 2 || font.widthOfTextAtSize(cleaned, size) <= maxWidth) {
    return [cleaned];
  }
  const words = cleaned.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  let i = 0;
  while (i < words.length) {
    const word = words[i]!;
    const next = current ? `${current} ${word}` : word;
    if (current && font.widthOfTextAtSize(next, size) > maxWidth) {
      lines.push(current);
      current = '';
      if (lines.length >= maxLines - 1) {
        lines.push(words.slice(i).join(' '));
        return lines.slice(0, maxLines);
      }
      continue;
    }
    current = next;
    i += 1;
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function wipe(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  frame?: PageFrame | null,
): void {
  let wx = Math.max(0, x);
  let wy = Math.max(0, y);
  let ww = Math.max(1, width);
  let wh = Math.max(1, height);
  if (frame) {
    wx = Math.max(frame.left, wx);
    wy = Math.max(frame.bottom, wy);
    const right = Math.min(frame.right, wx + ww);
    const top = Math.min(frame.top, wy + wh);
    ww = Math.max(1, right - wx);
    wh = Math.max(1, top - wy);
  }
  page.drawRectangle({
    x: wx,
    y: wy,
    width: ww,
    height: wh,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
}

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
  // Whole-word fit — never mid-word chop multi-word ports / vessel / freight.
  let printableLine = live;
  const words = live.split(/\s+/).filter(Boolean);
  if (fonts.latin.widthOfTextAtSize(live, size) > maxWidth && words.length > 1) {
    printableLine = '';
    for (const word of words) {
      const next = printableLine ? `${printableLine} ${word}` : word;
      if (printableLine && fonts.latin.widthOfTextAtSize(next, size) > maxWidth) break;
      printableLine = next;
    }
  } else {
    while (
      printableLine.length > 1 &&
      fonts.latin.widthOfTextAtSize(printableLine, size) > maxWidth
    ) {
      const breakAt = Math.max(
        printableLine.lastIndexOf('-'),
        printableLine.lastIndexOf('/'),
        printableLine.lastIndexOf('_'),
      );
      printableLine =
        breakAt > 4 ? printableLine.slice(0, breakAt) : printableLine.slice(0, -1);
    }
  }
  if (!printableLine) return;
  page.drawText(printableLine, {
    x,
    y,
    size: Math.max(4, Math.min(size, 18)),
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

function withUnit(value: string, unit: string): string {
  const v = String(value || '').trim();
  if (!v) return '';
  return new RegExp(unit, 'i').test(v) ? v : `${v} ${unit}`;
}

/**
 * FG_HBL_HKG (rpm_ref_245): stamp live job fields at pin anchors.
 */
export function stampFgHblHkgBoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!/^FG_HBL_HKG$/i.test(face.code)) return;

  const stamp = (
    x: number,
    y: number,
    text: string | undefined,
    size: number,
    maxWidth: number,
    wipeH = size + 3,
  ) => put(page, fonts, frame, x, y, text, size, maxWidth, wipeH);

  // Pin always shows DRAFT at bottom-right — keep it for catalogue unbound too.
  stamp(461.7, 30, 'DRAFT', 11, 60);

  // Live routing / cargo / BL no. only when a job is bound (MASTER_PROMPT).
  if (!data.entityBound) return;

  // Bill of Lading No. — never a job number (JB…).
  const rawBl = String(values.hblNo || '').trim();
  const docNo =
    rawBl && !/^JB/i.test(rawBl) && !/\bJOB\b/i.test(rawBl) ? rawBl : '';
  if (docNo) stamp(385, 779.9, docNo, 9, 180);

  // Job No. cell (pin Job ref @ ~401,553.6 under "Job No." — wipe value band first).
  if (values.jobNumber) {
    wipe(page, 360, 548, 210, 16, frame);
    stamp(372, 553.6, `Job ref: ${values.jobNumber}`, 8, 190);
  }

  // Distinct routing fields (fall back to departure/destination when unset).
  const receipt = values.placeOfReceipt || values.departure || '';
  const loading = values.portOfLoading || values.departure || '';
  const vessel = values.flightDate || values.vesselFlight || values.carrier || '';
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

  // Pin leaves standalone KGS / CBM unit glyphs beside the cargo value cells.
  wipe(page, 480, 476, 32, 14, frame);
  wipe(page, 548, 476, 32, 14, frame);

  const identityParts = [
    values.containerNo,
    values.containerType ? `${values.containerType} X 1` : '',
  ].filter(Boolean);
  const rows: FgHblHkgContainerRow[] =
    data.containerRows?.length
      ? data.containerRows
      : values.containerNo || values.pieces || values.nature || values.marks
        ? [
            {
              // Keep cargo marks out of the identity string — they stamp at y≈436.
              marks: identityParts.join(' / '),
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

  for (let i = 0; i < rows.length; i += 1) {
    if (cursorY < CARGO_FLOOR_Y + ROW_STEP) break;
    const row = rows[i]!;
    const id = parseContainerIdentity(row.marks);
    if (id.containerLine) {
      anyContainerIdentity = true;
      stamp(21, cursorY, id.containerLine, 8, 145, 12);
    }
    if (row.packages) {
      const pkgs = /PACKAGES|CTN|PKGS/i.test(row.packages)
        ? row.packages
        : `${row.packages} PACKAGES`;
      stamp(166.2, cursorY, pkgs, 8, 60);
    }
    if (!stampedFcl && (id.containerLine || id.typeLine)) {
      stamp(233, cursorY - 1, 'FCL', 8, 40);
      stampedFcl = true;
    }
    if (row.weight) {
      // Wipe value + pin unit band so "100 KGS" appears once (no dual KGS).
      wipe(page, 420, cursorY - 2, 95, 14, frame);
      stamp(423.9, cursorY, withUnit(row.weight, 'KGS'), 8, 90);
    }
    if (row.measurement) {
      wipe(page, 505, cursorY - 2, 70, 14, frame);
      stamp(510.6, cursorY, withUnit(row.measurement || '', 'CBM'), 8, 65);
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
    const natureLines = wrapTextToWidth(fonts.latin, natureRaw, 8, 200, 4);
    natureLines.forEach((line, index) => {
      const y = natureY - index * 10;
      if (y >= CARGO_FLOOR_Y) stamp(233, y, line, 8, 200);
    });
  }

  // Marks & Nos. band — never echo marksFromJob container fallback beside stack.
  const marksLive = hblRealMarksOnly(
    values.marks || lastMarks || '',
    hblSplitContainerNumbers(values.containerNo || ''),
  );
  if (marksLive) stamp(21, 436.6, marksLive, 8, 140);

  const freight = normalizeFreight(values.prepaidMark || values.freightTermsNote || '');
  if (freight) {
    stamp(233, 421, freight, 8, 200);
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
  }

  // Branding `signatureBy` already paints "By {company}" — do not double-stamp.
  const carrierName = String(values.carrier || '')
    .replace(/\/.*$/, '')
    .trim();
  if (carrierName && !/^\d+$/.test(carrierName)) {
    stamp(309, 44.5, carrierName, 8, 160);
  }

  stamp(21, 29.7, 'Place and Date of Issue', 8, 100);
  const placeDate = [values.executedAt, values.executedOn]
    .map((p) => String(p || '').trim())
    .filter(Boolean)
    .join(' ');
  if (placeDate) stamp(121, 29.5, placeDate, 8, 200);
  // DRAFT already stamped for all HKG generates (bound + unbound).
  strokeFgHblHkgSectionGrid(page);
}
