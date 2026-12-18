import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getHblFormatUiLayout } from '../data/hblFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  FG_HBL_FORMAT_1_CODE,
  isFgHblFormat1Code,
} from '../templates/official/fgHblFormat1/fgHblFormat1.types';
import {
  cleanLines,
  formatPrintedDate,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type OrgBlock,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import {
  hblRealMarksOnly,
  hblSplitContainerNumbers,
} from '../templates/official/hblShared/hblBoundText';

export { FG_HBL_FORMAT_1_CODE, isFgHblFormat1Code };

/**
 * HBL Draft Jasper 1 — Format-45-family ocean BL.
 * Typography matches pin rpm_ref_776 (Arial via Arimo, 7pt labels/body, 9pt DRAFT).
 * Jasper-1 label variants: DRAFT, Bill of Lading Number, AS AGENT FOR THE CARRIER.
 */

const PAGE_W = 595;
const PAGE_H = 838;
/** Near-black ink — Format-45 pin (not navy/blue). */
const INK = rgb(0, 0, 0);
const RULE = rgb(0, 0, 0);
const TH = 0.5;

const L = 20;
const R = 575;
const MID = 299.5;
/** Pin typography (fg_hbl_format45_rpm_ref_776). */
const LABEL_SIZE = 7;
const BODY_SIZE = 7;
const MICRO_SIZE = 6;
const CHIP_SIZE = 9;
const LINE_H = 9.4;

const PARTICULARS =
  'PARTICULARS DECLARED BY THE SHIPPER BUT NOT ACKNOWLEDGED BY THE CARRIER';
const PARTICULARS_NOTE =
  '( Weight/s, Measurement/s, Quantity/s, Condition/s, Content/s, Value of Good/s are unknown to the Carrier )';
const NOTIFY_LINE1 =
  'Notify Party (Complete Name & Address)(It is agreed that no responsibility shall be';
const NOTIFY_LINE2 =
  "attached to the Carrier or it's Agents, for failure to notify)";
const SUBJECT_FURTHER =
  "Subject further to the conditions of the vessel's Bill of Lading covering this Shipment.";
const WITNESS =
  'In witness whereof 03 Original Bills of Lading has been signed, one of which being accomplished other(s) to be void.';
const RECEIVED =
  'RECEIVED by the Carrier, Goods as specified above in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, authorized or permitted herein and subject to all terms and conditions appearing on the face and reverse of this Bill of Lading, to which the Merchant agrees by accepting and/or surrendering this Bill of Lading, notwithstanding to any local privileges & customs.';
const TERMINAL_NOTE =
  "All Terminal Charges/Demurrage Etc at the port of discharge Destination as per Line's Tariff & At the Account of Consignee";

async function loadFontBytes(url: string): Promise<Uint8Array | null> {
  try {
    const response = await fetch(url);
    if (response.ok) return new Uint8Array(await response.arrayBuffer());
  } catch {
    /* Node/vitest — fall through to public/ */
  }
  if (url.startsWith('/reports-fonts/')) {
    try {
      const { readFileSync } = await import('node:fs');
      const { resolve } = await import('node:path');
      return new Uint8Array(readFileSync(resolve(process.cwd(), `public${url}`)));
    } catch {
      return null;
    }
  }
  return null;
}

function t(v: string | undefined): string {
  return safePdfText(v || '', '').trim();
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const field = (key: string) =>
    scrubFresa(demo.fieldGrid?.find((f) => f.k.toLowerCase() === key.toLowerCase())?.v || '');
  const hasCargo = Boolean(data.tableRows?.length || data.commodity || data.containerNo);
  return {
    ...data,
    shipperLines: data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyLeft?.lines),
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines),
    notifyLines: data.notifyLines?.length ? data.notifyLines : demoLines(demo.partyNotify?.lines),
    hblNo:
      data.hblNo || data.hawbNo || field('Bill of Lading No.') || field('HBL No.') || 'PLMAAJEA00081',
    referenceNo: data.referenceNo || field('Booking Ref.') || '',
    jobNumber: data.jobNumber || field('Job No.') || '',
    vesselFlight: data.vesselFlight || field('Vessel / Voyage') || 'CMA CGM / 9887',
    voyageNo: data.voyageNo || field('Voyage Number') || '9887',
    carrier: data.carrier || field('Ocean Vessel') || 'CMA CGM',
    placeOfReceipt: data.placeOfReceipt || field('Place of Receipt') || 'CHENNAI (EX MADRAS), INDIA',
    pol: data.pol || data.portOfLoading || field('Port of Loading') || 'CHENNAI (EX MADRAS), INDIA',
    portOfLoading: data.portOfLoading || data.pol || field('Port of Loading'),
    pod:
      data.pod ||
      data.portOfDischarge ||
      field('Port of Discharge') ||
      'JEBEL ALI, UNITED ARAB EMIRATES',
    portOfDischarge: data.portOfDischarge || data.pod || field('Port of Discharge'),
    placeOfDelivery:
      data.placeOfDelivery || field('Place of Delivery') || 'JEBEL ALI, UNITED ARAB EMIRATES',
    preCarriage: data.preCarriage || field('Pre-carriage by') || '',
    numberOfBls: data.numberOfBls || field('No. of Bills of Lading') || '1(ONE)',
    freightTermsNote: data.freightTermsNote || field('Freight') || 'PREPAID',
    pieces: data.pieces || '125',
    grossWeight: data.grossWeight || field('Gross Weight') || '18,000.000 KGS',
    measurement: data.measurement || field('Measurement') || '24.000 CBM',
    containerNo: data.containerNo || (hasCargo ? data.containerNo : 'ABCU9877666'),
    containerType: data.containerType || "20' DC",
    sealNo: data.sealNo || 'SL345566',
    commodity: data.commodity || 'STC: VALVE MATERIALS FOR MACHINERY PARTS',
    marks: data.marks || 'NIL MARKS',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '28-JAN-19',
    executedAt: data.executedAt || 'CHENNAI',
    loadType: data.loadType || 'FCL',
  };
}

function normalizeFreight(raw: string): string {
  const freightRaw = t(raw);
  if (!freightRaw) return '';
  if (/freight/i.test(freightRaw)) return freightRaw.toUpperCase();
  return `FREIGHT ${freightRaw.toUpperCase()}`;
}

function withUnit(value: string, unit: string): string {
  const v = t(value);
  if (!v) return '';
  return new RegExp(unit, 'i').test(v) ? v : `${v} ${unit}`;
}

function vesselCombined(src: InvoiceFormatPdfData): string {
  const voy = t(src.voyageNo);
  const v = t(src.vesselFlight || src.carrier);
  if (voy && v) {
    const vessel = v.replace(/\s*\/\s*[^/]+$/, '').trim() || v;
    return `${vessel}/${voy}`;
  }
  return v || voy;
}

function hLine(page: PDFPage, y: number, x1: number, x2: number): void {
  page.drawLine({
    start: { x: x1, y },
    end: { x: x2, y },
    thickness: TH,
    color: RULE,
  });
}

function vLine(page: PDFPage, x: number, y1: number, y2: number): void {
  page.drawLine({
    start: { x, y: Math.min(y1, y2) },
    end: { x, y: Math.max(y1, y2) },
    thickness: TH,
    color: RULE,
  });
}

/**
 * Section rules only — same family as Format-45 pin.
 * No continuous outer V/H page frame (pin has none).
 */
function strokeFormGrid(page: PDFPage): void {
  // Top band + BL chip floor (no full-page outer box).
  hLine(page, 817.5, L, R);
  hLine(page, 796, 399.8, R);

  // Consignee top (left) + Notify / Delivery-agent band.
  hLine(page, 735.5, L, 300);
  hLine(page, 652.5, L, R);

  // Party | letterhead divider + BL chip left.
  vLine(page, MID, 462, 817);
  vLine(page, 400, 795.8, 817);

  // Routing + cargo header.
  hLine(page, 564.5, L, R);
  hLine(page, 530.5, L, 299);
  hLine(page, 496.5, L, 299);
  hLine(page, 461.5, L, R);
  hLine(page, 437.5, L, R);
  hLine(page, 411.5, L, R);
  vLine(page, 159.5, 462, 564);

  // Cargo column Vs.
  vLine(page, 122, 231, 411);
  vLine(page, 230, 231, 411);
  vLine(page, 430, 231, 411);
  vLine(page, 501, 231, 411);
  hLine(page, 231, L, R);

  // Freight / witness / signature band.
  hLine(page, 225.5, L, R);
  hLine(page, 194.5, L, 400);
  hLine(page, 179.5, L, 400);
  hLine(page, 175.5, 400, R);
  hLine(page, 148.5, 400, R);
  hLine(page, 122.5, 400, R);
  hLine(page, 93.5, L, R);
  vLine(page, 230.5, 21, 225);
  vLine(page, 274.5, 94, 225);
  vLine(page, 400.5, 94, 225);
  vLine(page, 300.5, 21, 94);
  vLine(page, 364.5, 21, 94);
  // Short bottom rule under signature (pin) — not a full page border.
  hLine(page, 20.5, 230, 365);
}

function put(
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  y: number,
  size: number,
  opts: { bold?: PDFFont; color?: ReturnType<typeof rgb>; maxW?: number } = {},
): void {
  const cleaned = t(text);
  if (!cleaned) return;
  const f = opts.bold || font;
  let sizeUse = size;
  const maxW = opts.maxW;
  if (maxW) {
    while (sizeUse > 5 && f.widthOfTextAtSize(cleaned, sizeUse) > maxW) sizeUse -= 0.25;
  }
  page.drawText(cleaned, {
    x,
    y,
    size: sizeUse,
    font: f,
    color: opts.color || INK,
    maxWidth: maxW,
  });
}

function putLines(
  page: PDFPage,
  font: PDFFont,
  lines: string[],
  x: number,
  yTop: number,
  size: number,
  lineH: number,
  maxW: number,
  maxLines = 8,
): void {
  const wrapped: string[] = [];
  for (const line of lines) {
    wrapped.push(...wrapLines(font, line, size, maxW));
  }
  wrapped.slice(0, maxLines).forEach((line, i) => {
    put(page, font, line, x, yTop - i * lineH, size, { maxW });
  });
}

function strokeForm(page: PDFPage, fonts: { font: PDFFont; bold: PDFFont }): void {
  strokeFormGrid(page);
  const { font, bold } = fonts;
  // Pin: regular 7pt black labels (Arial metrics via Arimo) — never navy/bold field labels.
  const lab = (text: string, x: number, y: number, size = LABEL_SIZE) =>
    put(page, font, text, x, y, size);

  lab('Shipper/Exporter (Complete Name & Address)', 21, 808.5);
  lab('Bill of Lading Number', 408, 808.5, CHIP_SIZE);
  // Jasper-1 chip (pin uses NON NEGOTIABLE at same slot / 9pt).
  put(page, bold, 'DRAFT', 310.5, 801.9, CHIP_SIZE);

  lab('Consignee (Complete Name & Address)', 21, 726.5);
  // Notify label + disclaimer as on pin (two lines, 7pt).
  lab(NOTIFY_LINE1, 21, 644.5);
  lab(NOTIFY_LINE2, 21, 635.1);

  lab('For Delivery of Goods, please apply to:', 303, 644.6, MICRO_SIZE);
  put(page, font, SUBJECT_FURTHER, 303, 556.6, MICRO_SIZE, { maxW: 265 });

  lab('Place of Receipt', 21, 556.5);
  lab('Pre-carriage By', 162, 556.5);
  lab('Vessel & Voyage Number', 21, 522.5);
  lab('Port of Loading', 163, 522.5);
  lab('Port of Discharge', 21, 487.5);
  lab('Final Destination (If Applicable)', 163, 487.5);

  const partW = font.widthOfTextAtSize(PARTICULARS, LABEL_SIZE);
  put(page, font, PARTICULARS, L + (R - L - partW) / 2, 453.5, LABEL_SIZE);
  const noteW = font.widthOfTextAtSize(PARTICULARS_NOTE, LABEL_SIZE);
  put(page, font, PARTICULARS_NOTE, L + (R - L - noteW) / 2, 442.5, LABEL_SIZE);

  lab('Container Nos. & Seal Nos.', 27.2, 429.5);
  lab('Marks & Numbers', 42, 420.1);
  lab('Quantity &', 158.7, 429.5);
  lab('Packages', 159.6, 420.1);
  lab('Description of Goods', 296.3, 429.5);
  lab('Gross Weight(KGs)', 437.4, 429.5);
  lab('Measurement(M3)', 514.8, 429.5);

  lab('Freight & Charges Payable at / By:', 21, 216.5);
  lab('Tariff Item', 55.3, 185.5);
  lab('Freighted As', 156.2, 185.5);
  lab('Type of', 217.5, 217.5);
  lab('Rate', 244.6, 185.5);
  lab('Movement', 232, 208.1);
  lab('Originals To Be Released At:', 275, 217.5);
  lab('Prepaid', 293.4, 185.5);
  lab('Collect', 357.8, 185.5);

  putLines(page, font, wrapLines(font, WITNESS, LABEL_SIZE, 165), 402, 210.5, LABEL_SIZE, 9.4, 165, 5);
  lab('Date Laden On-Board', 403, 167.5);
  lab('Bill of Lading Dated', 403, 139.5);
  lab('Signed By :', 403, 114.5);

  putLines(page, font, wrapLines(font, RECEIVED, LABEL_SIZE, 200), 21, 83.5, LABEL_SIZE, 9.4, 200, 10);
  put(page, font, 'AS AGENT FOR THE CARRIER', 379, 23.5, LABEL_SIZE);
}

function cargoBlocks(src: InvoiceFormatPdfData): {
  marks: string;
  pkgs: string;
  desc: string;
  gw: string;
  cbm: string;
} {
  const containerNos = hblSplitContainerNumbers(src.containerNo || '');
  const type = t(src.containerType);
  const seal = t(src.sealNo);
  // One line per container; suppress marks that only echo those numbers.
  const containerLines = containerNos.map((num, i) =>
    i === 0 && type ? `${num} - ${type}` : num,
  );
  const realMarks = hblRealMarksOnly(src.marks, containerNos);
  const marksParts = [
    ...containerLines,
    seal ? `Seal No. : ${seal}` : '',
    realMarks || (containerNos.length ? 'NIL MARKS' : ''),
  ].filter(Boolean);

  const pcs = t(src.pieces);
  const pkgs = pcs
    ? /PACKAGES|CTN|PKGS|PKG/i.test(pcs)
      ? pcs
      : `${pcs} PACKAGES`
    : '';

  const descParts = [t(src.commodity)].filter(Boolean);
  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  if (freight) descParts.push(freight);
  if (descParts.length) descParts.push("ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT");

  return {
    marks: marksParts.join('\n'),
    pkgs,
    desc: descParts.join('\n'),
    gw: withUnit(src.grossWeight || '', 'KGS'),
    cbm: withUnit(src.measurement || '', 'CBM'),
  };
}

function stampLive(
  page: PDFPage,
  fonts: { font: PDFFont; bold: PDFFont },
  src: InvoiceFormatPdfData,
  org: OrgBlock,
  logo: Awaited<ReturnType<typeof embedOrganizationPdfLogo>>,
): void {
  const { font } = fonts;
  const shipper = cleanLines(src.shipperLines);
  const consignee = cleanLines(src.consigneeLines);
  const notifyRaw = cleanLines(src.notifyLines);
  const notifySame =
    notifyRaw.length &&
    consignee.length &&
    notifyRaw.join(' ').replace(/\s+/g, ' ').toLowerCase() ===
      consignee.join(' ').replace(/\s+/g, ' ').toLowerCase();
  const notify = notifySame ? ['SAME AS CONSIGNEE'] : notifyRaw;

  const bl = (() => {
    const raw = t(src.hblNo || src.hawbNo);
    return raw && !/^JB/i.test(raw) ? raw : '';
  })();

  // BL value under chip — pin uses 9pt on the B/L line.
  put(page, font, bl, 408, 788, CHIP_SIZE, { maxW: 160 });

  // Logo in letterhead cell (Format-45 right cell under B/L).
  if (logo?.image) {
    const lw = Math.min(logo.width, 110);
    const lh = Math.min(logo.height, 44);
    page.drawImage(logo.image, {
      x: 310,
      y: 700 - lh,
      width: lw,
      height: lh,
    });
  }

  // Delivery agent under "For Delivery…" — regular 7pt black.
  putLines(
    page,
    font,
    cleanLines([
      org.company,
      ...org.address.split(/\r?\n/).slice(0, 2),
      org.phone ? `TEL: ${org.phone}` : '',
      org.email ? `EMAIL: ${org.email}` : '',
    ]),
    303,
    632.5,
    BODY_SIZE,
    9.5,
    260,
    5,
  );

  putLines(page, font, shipper, 23, 797.5, BODY_SIZE, LINE_H, 270, 6);
  putLines(page, font, consignee, 23, 715.5, BODY_SIZE, LINE_H, 270, 5);
  putLines(page, font, notify, 23, 623.5, BODY_SIZE, LINE_H, 270, 4);

  const receipt = t(src.placeOfReceipt || src.pol);
  const preCarriage = t(src.preCarriage);
  const vessel = vesselCombined(src);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);

  put(page, font, receipt, 23, 545.5, BODY_SIZE, { maxW: 130 });
  put(page, font, preCarriage, 163, 545.5, BODY_SIZE, { maxW: 130 });
  put(page, font, vessel, 23, 511.5, BODY_SIZE, { maxW: 130 });
  put(page, font, loading, 163, 511.5, BODY_SIZE, { maxW: 130 });
  put(page, font, discharge, 23, 476.5, BODY_SIZE, { maxW: 130 });
  put(page, font, delivery, 163, 476.5, BODY_SIZE, { maxW: 130 });

  const cargo = cargoBlocks(src);
  putLines(page, font, cargo.marks.split('\n'), 22, 403.5, BODY_SIZE, LINE_H, 95, 8);
  putLines(page, font, cargo.pkgs.split('\n'), 128, 403.5, BODY_SIZE, LINE_H, 95, 4);
  putLines(page, font, cargo.desc.split('\n'), 232, 403.5, BODY_SIZE, LINE_H, 185, 14);
  put(page, font, cargo.gw, 438, 403.5, BODY_SIZE, { maxW: 58 });
  put(page, font, cargo.cbm, 514, 403.5, BODY_SIZE, { maxW: 55 });

  const loadType = t(src.loadType) || 'FCL';
  const movement = /LCL/i.test(loadType) ? 'LCL/LCL' : 'FCL/FCL';
  // Right-of-cargo movement notes — regular black (reference CY/CY FCL/FCL).
  put(page, font, 'CY/CY', 466, 320, BODY_SIZE);
  put(page, font, movement, 510, 320, BODY_SIZE);
  putLines(page, font, wrapLines(font, TERMINAL_NOTE, BODY_SIZE, 130), 455, 308, BODY_SIZE, 9, 130, 4);
  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  if (freight) put(page, font, `"${freight}"`, 455, 268, BODY_SIZE, { maxW: 130 });

  const payable = t(src.freightPayableAt) || receipt;
  put(page, font, payable, 23, 203.5, BODY_SIZE, { maxW: 160 });
  put(page, font, freight || '', 23, 110, BODY_SIZE, { maxW: 200 });

  const originals = t(src.numberOfBls) || '1(ONE)';
  put(page, font, originals, 277, 206.5, BODY_SIZE, { maxW: 110 });
  put(page, font, movement, 232, 198.8, BODY_SIZE, { maxW: 70 });

  const onboard = t(src.shippedOnBoardDate || src.onBoardDate || src.invoiceDate);
  const issueDate = t(src.executedOn || src.invoiceDate) || formatPrintedDate(src);
  const issuePlace = t(src.executedAt) || receipt;
  put(page, font, onboard, 402, 156, BODY_SIZE, { maxW: 160 });
  put(page, font, [issuePlace, issueDate].filter(Boolean).join(' '), 402, 128, BODY_SIZE, {
    maxW: 160,
  });

  // Signature: org company regular 7pt + AS AGENT label already drawn.
  putLines(page, font, wrapLines(font, org.company, BODY_SIZE, 195), 372, 68, BODY_SIZE, 9, 195, 3);
}

/**
 * FG_HBL_FORMAT_1 / HBL Draft Jasper 1.
 * Fixed reference layout + job/org binding. Skips HAWB measured pin + html2canvas.
 */
export async function generateFgHblFormat1Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgHblFormat1Code(code)) return null;

  const layout = getHblFormatUiLayout(FG_HBL_FORMAT_1_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);

  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const arimoBytes = await loadFontBytes('/reports-fonts/Arimo-Regular.ttf');
  const arimoBoldBytes = await loadFontBytes('/reports-fonts/Arimo-Bold.ttf');
  const font = arimoBytes
    ? await pdf.embedFont(arimoBytes, { subset: true })
    : await pdf.embedFont(StandardFonts.Helvetica);
  const bold = arimoBoldBytes
    ? await pdf.embedFont(arimoBoldBytes, { subset: true })
    : await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts = { font, bold };
  const page = pdf.addPage([PAGE_W, PAGE_H]);

  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 48,
    allowProductFallback: true,
  });

  strokeForm(page, fonts);
  stampLive(page, fonts, src, org, logo);

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
