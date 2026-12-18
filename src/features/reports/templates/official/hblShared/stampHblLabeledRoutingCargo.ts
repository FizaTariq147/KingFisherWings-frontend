import { type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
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
type TextRun = OfficialMeasuredFace['pages'][number]['texts'][number];

/**
 * Formats that already stamp routing + cargo at fixed pin anchors.
 * Shared label-relative stamps must not double-paint these.
 */
const OWNS_ROUTING_CARGO =
  /^(HBL_DRAFT_REPORT_FORMAT_(6|23|25|26|29|75|77|83|84|85|86|87|1(?:1[4689]|2[027-9]|3\d|4\d))|FG_HBL_(MAGICLOGISYS|FORMAT_1|FORMAT_10|FORMAT_14|FORMAT_16|FORMAT_20|HKG))$/i;

function findLabel(facePage: OfficialMeasuredFace['pages'][number], re: RegExp): TextRun | undefined {
  return facePage.texts
    .filter((run) => re.test(String(run[0] || '').trim()))
    .sort((a, b) => (b[2] || 0) - (a[2] || 0) || (a[1] || 0) - (b[1] || 0))[0];
}

/**
 * Label-relative routing + cargo for sparse HBL / FG_HBL measured faces.
 * Skips formats that already own full pin-anchor chrome.
 * Whole-word fit / wrap — never mid-word char-slice.
 */
export function stampHblLabeledRoutingCargo(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code' | 'widthPt'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!data.entityBound || !facePage) return;
  if (!/^(HBL_|FG_HBL_)/i.test(face.code)) return;
  if (OWNS_ROUTING_CARGO.test(face.code)) return;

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
    values.vesselFlight ||
      data.vesselFlight ||
      values.flightDate ||
      values.carrier ||
      data.carrier ||
      '',
  );
  const containerNos = hblSplitContainerNumbers(values.containerNo || data.containerNo || '');
  const realMarks = hblRealMarksOnly(values.marks || data.marks || '', containerNos);
  // Formats with only a Marks label: show real marks, else deduped containers once.
  const marks = realMarks || containerNos.join(', ');
  const pieces = hblPrintable(values.pieces || data.pieces || '');
  const goods = hblPrintable(
    values.commodity ||
      data.commodity ||
      values.nature ||
      data.nature ||
      values.cargo ||
      '',
  );
  const gross = hblPrintable(values.grossWeight || data.grossWeight || '');
  const meas = hblPrintable(values.measurement || data.chargeableWeight || '');
  const net = hblPrintable(values.netWeight || data.netWeight || '');
  const freight = hblPrintable(
    values.freightTermsNote ||
      data.freightTermsNote ||
      values.prepaidMark ||
      data.prepaidMark ||
      '',
  );
  const freightAt = hblPrintable(values.freightPayableAt || data.freightPayableAt || '');
  const onboard = hblPrintable(values.shippedOnBoardDate || data.shippedOnBoardDate || '');
  const originals = hblPrintable(values.numberOfBls || data.numberOfBls || '');
  const booking = hblPrintable(values.bookingNo || data.bookingNo || '');
  const masterRef = hblPrintable(values.referenceNo || data.referenceNo || values.mawbNo || '');
  const move = hblPrintable(values.loadType || data.loadType || '');

  const stampBelow = (labelRe: RegExp, text: string, maxWidth = 130, maxLines = 2) => {
    if (!text) return;
    const label = findLabel(facePage, labelRe);
    if (!label) return;
    const lx = label[1] || 0;
    const ly = label[2] || 0;
    const size = (label[3] as number | undefined) || 7.5;
    const startY = ly - (size + 1);
    if (maxLines <= 1) {
      hblPutLine(page, fonts, frame, lx, startY, text, size, maxWidth);
      return;
    }
    hblPutWrapped(page, fonts, frame, lx, startY, text, size, maxWidth, maxLines, size + 2, {
      wipeCeiling: ly - 0.5,
      floorY: startY - (maxLines - 1) * (size + 2) - 2,
    });
  };

  stampBelow(/^Place of Receipt\b/i, receipt, 140, 2);
  stampBelow(/^(?:Date\s*&\s*)?Place of [Aa]cceptance\b/i, receipt, 140, 2);
  stampBelow(/^Port of Loading\b/i, loading, 140, 2);
  stampBelow(/^Port of Discharge\b/i, discharge, 140, 2);
  stampBelow(/^(?:Final\s+place of delivery|Place of Delivery)\b/i, delivery, 140, 2);
  stampBelow(
    /^(?:Vessel(?:\s*Name)?(?:\s*\/\s*Voy(?:age|age No\.?)?)?|Ocean Vessel)\b/i,
    vessel,
    140,
    2,
  );
  stampBelow(/^Type of Move\b/i, move, 100, 1);
  stampBelow(/^(?:Carrier Reference|Export References?|Booking\s*No)\b/i, booking || masterRef, 120, 2);
  stampBelow(/^Marks(?:\s+and\s+Numbers)?/i, marks, 120, 3);
  stampBelow(
    /^(?:Number and(?:\s+kind of)?\s*Packages|No\.?\s*of\s*(?:Packages|Pkgs))\b/i,
    hblPackagesLine(pieces),
    120,
    1,
  );
  stampBelow(/^(?:Description of Goods|Particulars|Nature and Quantity)\b/i, goods, 200, 3);
  stampBelow(/^Gross Weight\b/i, hblWithUnit(gross, 'KGS'), 90, 1);
  stampBelow(/^Measurement\b/i, hblWithUnit(meas, 'CBM'), 70, 1);
  stampBelow(/^Net Weight\b/i, hblWithUnit(net, 'KGS'), 90, 1);
  stampBelow(/^Freight Payable at\b/i, freightAt, 120, 2);
  stampBelow(/^(?:Shipped on board date|Onboard Date)\b/i, onboard, 120, 1);
  stampBelow(/^No of originals\b/i, originals, 40, 1);

  if (freight) {
    const desc = findLabel(facePage, /^Description of Goods\b/i);
    if (desc) {
      const size = (desc[3] as number | undefined) || 7.5;
      hblPutWrapped(
        page,
        fonts,
        frame,
        desc[1] || 0,
        (desc[2] || 0) - (size + 1) * 3,
        freight,
        size,
        200,
        2,
        size + 2,
        {
          wipeCeiling: (desc[2] || 0) - (size + 1) * 2,
          floorY: (desc[2] || 0) - (size + 1) * 5,
        },
      );
    }
  }
}

export function hblOwnsRoutingCargoChrome(code: string): boolean {
  return OWNS_ROUTING_CARGO.test(code);
}
