/**
 * HBL Draft Format 118. The official PDF is one scanned picture, so its form is measured by eye here (190 dpi).
 * The scan carries another company's name and logo: the live organization stands in their place.
 */
const K = 72 / 190;
const r = (n) => Math.round(n * K * 100) / 100;
const INK = '#231f20';
/** [text, x, baseline, width, size, more] in scan pixels, size in points. */
const T = [
  ['MULTIMODAL TRANSPORT DOCUMENT', 91, 206, 686, 15.5, { b: 1 }], ['Consignor :', 97, 255, 101, 8.5], ['Consignee : (if "TO ORDER" so indicate)', 100, 427, 355, 8], ['Notify address :', 97, 604, 137, 8.5],
  ['MTD Number', 802, 262, 119, 8.5], ['Shipment reference no.', 802, 322, 203, 8.5], ['Place of acceptance', 100, 783, 176, 8], ['Port of Loading', 495, 783, 134, 8.5], ['Port of Discharge', 97, 877, 152, 8.5], ['Place of Delivery', 492, 877, 148, 8.5],
  ['Vessel & Voyage', 97, 951, 145, 8.5], ['Modes / means of transport', 800, 951, 240, 8.5], ['Route / Place of transhipment (if any)', 1133, 951, 324, 8.5],
  ['Container No. (s)', 100, 1038, 140, 8], ['Marks and numbers', 295, 1038, 165, 8], ['Number of packages, kind of packages,', 548, 1038, 325, 8], ['general description of goods', 548, 1061, 232, 8], ['Said to contain', 548, 1088, 124, 8], ['Gross Weight', 1045, 1038, 112, 8], ['Said to Weight', 1047, 1088, 123, 8], ['Measurement', 1293, 1038, 114, 8],
  ['Particulars above furnished by shipper / consignee', 564, 1724, 435, 8], ['Freight amount', 96, 1778, 132, 8.5], ['Freight payable at', 451, 1778, 156, 8.5], ['Number of Original MTD (s)', 798, 1778, 242, 8.5], ['Place and date of issue', 1087, 1778, 204, 8.5],
  ['Delivery Agent', 99, 1833, 126, 8], ['Other Particulars (if any)', 96, 1989, 213, 8.5], ['Weight and measurement of container not to be included', 243, 2034, 495, 8.5], ['(TERMS CONTINUED ON BACK HEREOF)', 243, 2060, 386, 8.5], ['Authorised Signatory', 1093, 1988, 182, 8.5],
  ['Taken in charge in apparently good condition herein at the place of receipt for', 799, 704, 667, 8], ['transport and delivery as mentioned above, unless otherwise started, The MTO', 799, 726, 667, 8], ['in accordance with the provisions contained in the MTD undertakes to perform', 799, 748, 667, 8], ['or to procure the performance of the multimodal transport from the place at', 799, 770, 667, 8], ['which the goods are taken in charge, to the place designated for delivery and', 799, 792, 667, 8], ['assumes responsibility for such transport.', 799, 814, 348, 8], ['One of MTD(s) must be surrendered, duly endorsed in exchange for the goods.', 799, 836, 667, 8], ['In witness whereof the original MTD all of this tenor and date have been signed', 799, 858, 667, 8], ['in the number indicated below one of which being accomplished the other(s) to', 799, 880, 667, 8], ['be void.', 799, 902, 65, 8],
];
const L = [
  [88, 223, 1479, 223], [785, 285, 1479, 285], [785, 347, 1479, 347], [88, 400, 785, 400], [88, 576, 785, 576], [785, 676, 1479, 676], [88, 754, 785, 754], [88, 851, 785, 851], [88, 918, 1476, 918], [88, 1001, 1466, 1001],
  [88, 223, 88, 1001], [785, 223, 785, 1001], [485, 754, 485, 918], [87, 1749, 1476, 1749], [87, 1810, 1476, 1810], [436, 1749, 436, 1810], [783, 1749, 783, 1810], [1075, 1749, 1075, 1810], [895, 1810, 895, 2078], [87, 1963, 895, 1963],
];
/** [value, x, baseline, room, limit, more] in points, where the official values stand. */
const F = [
  ['shipper', 37, 105.5, 258, 150], ['consignee', 37, 173.5, 258, 217], ['notify', 37, 240, 258, 284], ['house', 391, 98.6, 168, 107, { s: 9, b: 1 }], ['reference', 391, 123.6, 168, 131, { s: 9, b: 1 }],
  ['issuerAddress', 427.5, 226, 250, 254, { a: 'c', lh: 10 }], ['placeOfReceipt', 37, 308.5, 145, 321], ['pol', 186, 308.5, 109, 321], ['pod', 37, 341.5, 145, 346.5], ['placeOfDelivery', 186, 341.5, 109, 346.5], ['vesselVoyage', 37, 370.5, 258, 378], ['mode', 309, 370.5, 110, 378],
  ['contLines', 37, 428.5, 73, 638, { s: 7 }], ['marks', 112, 428.5, 92, 638], ['packagesGoods', 208, 428.5, 180, 638], ['weightKgs', 467, 428.5, 74, 440, { a: 'r' }], ['volumeCbm', 555, 428.5, 80, 440, { a: 'r' }],
  ['freightText', 37, 682.5, 126, 685.5], ['freightPayableAt', 172, 682.5, 122, 685.5], ['originals', 309, 682.5, 96, 685.5], ['issuePlaceDate', 412, 682.5, 146, 685.5], ['agent', 37, 705, 298, 742],
];
export const HAND = {
  code: 'HBL_DRAFT_REPORT_FORMAT_118', w: 595, h: 842, letterBottom: 0, letter: null, logo: { x: 340, y: 134, w: 178, h: 62 }, foot: { top: 852, bottom: 852, pinned: true }, rects: [],
  lines: L.map(([x1, y1, x2, y2]) => [r(x1), r(y1), r(x2), r(y2), 0.9, INK]),
  texts: [
    ...T.map(([t, x, y, w, s, more]) => ({ t, x: r(x), y: r(y), w: r(w), s, c: INK, ...more })),
    { t: '{issuerName}', x: 304, y: 212, w: 247, mw: 247, s: 11.5, b: 1, a: 'c', c: INK },
    { t: 'For {issuerName}', x: 348, y: 712, w: 205, mw: 205, s: 9.5, b: 1, a: 'c', c: INK },
  ],
  fields: F.map(([k, x, y, mw, lim, more]) => ({ k, x, y, mw, s: 8, c: '#000000', a: 'l', n: 1, lh: 10.7, cap: 99, lim, fit: 1, ...more })), tables: [],
};
