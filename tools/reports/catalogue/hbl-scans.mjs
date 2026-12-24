/**
 * House bills of lading whose official PDF is a scanned picture of the form, plus the company's own form for
 * FG_HBL_FORMAT_1. There is no text to read, so each form is measured by eye here, in pixels of the scan.
 * The scans carry other companies' names, logos and registration numbers: the live organization stands in their
 * place and the numbers are left out.
 */
const rd = (n) => Math.round(n * 100) / 100;

/** Shapes and labels in scan pixels, sizes in points; fields in points, where the official values stand. */
function form({ code, dpi = 190, h = 842, ink, rule, lw = 0.7, logo, rects = [], L = [], T = [], F = [] }) {
  const K = 72 / dpi; const p = (n) => rd(n * K);
  return {
    code, w: 595, h, letterBottom: 0, letter: null, logo, foot: { top: h + 10, bottom: h + 10, pinned: true },
    rects: rects.map(([x, y, w, q, c]) => [p(x), p(y), p(w), p(q), c]),
    lines: L.map(([x1, y1, x2, y2, c, w]) => [p(x1), p(y1), p(x2), p(y2), w ?? lw, c ?? rule]),
    texts: T.map(([t, x, y, s, w = 0, more = {}]) => ({ t, x: p(x), y: p(y), w: p(w), s, c: ink, ...(t.includes('{') ? { mw: p(w) } : {}), ...more })),
    fields: F.map(([k, x, y, mw, lim, more]) => ({ k, x, y, mw, s: 8, c: '#000000', a: 'l', n: 1, lh: 10.7, cap: 99, lim, fit: 1, ...more })), tables: [],
  };
}
const box = (x0, y0, x1, y1) => [[x0, y0, x1, y0], [x0, y1, x1, y1], [x0, y0, x0, y1], [x1, y0, x1, y1]];
const B = { b: 1 };
const paragraph = (lines, x, y, step, s, w, more) => lines.map((t, i) => [t, x, y + i * step, s, w, more]);

const BLUE = '#006db0'; const LABEL = '#1f4e8c'; const WHITE = '#ffffff';
const f122 = form({
  code: 'HBL_DRAFT_REPORT_FORMAT_122', ink: LABEL, rule: '#1f4e8c', lw: 0.6, logo: { x: 332, y: 87, w: 202, h: 47, a: 'c' },
  rects: [[52, 52, 1463, 85, BLUE], [67, 889, 1432, 37, BLUE], [67, 2105, 629, 7, '#26395b'], [696, 2105, 803, 7, BLUE]],
  L: [
    [67, 140, 1499, 140], [788, 140, 788, 889], [1161, 140, 1161, 222], [788, 222, 1499, 222], [67, 317, 788, 317], [788, 452, 1496, 452], [67, 507, 788, 507], [67, 725, 1499, 725], [413, 725, 413, 889], [1161, 725, 1161, 889], [67, 806, 1499, 806],
    [67, 1008, 1499, 1008], [378, 926, 378, 1346], [568, 926, 568, 1346], [1161, 926, 1161, 1346], [1311, 926, 1311, 1346], [378, 1540, 378, 1573], [568, 1540, 568, 1573], [1161, 1540, 1161, 1573], [1311, 1540, 1311, 1573],
    [67, 1573, 1499, 1573], [277, 1573, 277, 1629], [67, 1629, 689, 1629], [689, 1573, 689, 2105], [194, 1813, 685, 1813], [65, 1889, 687, 1889],
    ...[...box(52, 1346, 1517, 1540), [52, 1385, 1517, 1385], [52, 1429, 1517, 1429], [793, 1385, 793, 1540]].map((l) => [...l, '#000000', 0.7]),
  ],
  T: [
    ['BILL OF LADING', 73, 96, 12, 222, { ...B, c: WHITE }], ['FOR COMBINED TRANSPORT OR PORT TO PORT SHIPMENT', 73, 126, 7.5, 562, { ...B, c: WHITE }], ['CREATED', 1376, 94, 10, 125, { c: WHITE }],
    ['Shipper', 81, 162, 8], ['Bill / Lading Number :', 802, 163, 8.5], ['No of Original Bill of Lading', 1175, 163, 8.5], ['Consignee', 81, 339, 8], ['AGENT DETAILS', 802, 479, 8.5],
    ['Notify Address (it is agreed that no responsibility shall attach to the carrier', 81, 529, 7.6, 671], ['or its Agents for failure to notify)', 81, 556, 7.6, 295],
    ['Vessel', 81, 747, 8], ['Voyage', 426, 747, 8], ['Pre- carriage by', 802, 747, 8], ['Pier or Port of Receipt', 1175, 747, 8], ['Port of Loading', 81, 828, 8], ['Port of Discharge', 426, 828, 8], ['Place of Delivery  / Final Destination', 802, 828, 8, 325], ['Country of Origin', 1175, 828, 8],
    ['PARTICULARS FURNISHED BY THE SHIPPER  - NOT CHECKED BY CARRIER  - CARRIER NOT RESPONSIBLE', 317, 910, 7.6, 932, { ...B, c: WHITE }],
    ['Container No. / Seal No.', 67, 948, 8, 311, { a: 'c' }], ['Marks & Numbers', 67, 975, 8, 311, { a: 'c' }], ['Number of', 378, 948, 8, 190, { a: 'c' }], ['containers or', 378, 975, 8, 190, { a: 'c' }], ['packages', 378, 1002, 8, 190, { a: 'c' }], ['Kind of packages / description of goods', 568, 978, 8, 593, { a: 'c' }], ['Gross Weight', 1161, 977, 8, 150, { a: 'c' }], ['Measurement', 1311, 977, 8, 188, { a: 'c' }],
    ['SAID TO CONTAIN', 575, 1056, 8, 186, { c: '#000000' }], ['CARGO DESCRIPTION', 575, 1085, 8, 228, { c: '#000000' }], ['CONTR NO / SIZE / SEAL NO / PKGS / GR WT / VOLUME', 98, 1236, 8, 556, { c: '#000000' }],
    ['DESCRIPTION OF GOODS', 52, 1376, 10, 1465, { a: 'c', c: '#000000' }], ['MARKS & NUMBERS', 52, 1415, 10, 741, { a: 'c', c: '#000000' }], ['DESCRIPTION OF GOODS', 793, 1415, 10, 724, { a: 'c', c: '#000000' }], ["SHIPPER'S LOAD COUNT AND SEAL", 694, 1567, 7.4, 342, { ...B, c: '#000000' }],
    ['Freight & Charges :', 87, 1609, 8], ['Cargo shall not delivered unless freight', 290, 1595, 8, 351], ['and charges not paid', 290, 1622, 8, 188], ['Freight & Charges:', 81, 1650, 8], ['Prepaid', 348, 1650, 8], ['Collect', 522, 1650, 8], ['Total :', 81, 1867, 8], ['Freight Payable at :', 81, 1921, 8], ['Mode of Shipment:', 81, 2002, 8], ['Shipped on board :', 450, 2002, 8],
    ...paragraph(['Received by the carrier the Goods as specified above in apparent good order and', 'condition unless otherwise stated, to be transported to such place as agreed,', 'authorised or permitted herein and subject to all the terms and conditions appearing', 'on the front and reverse of this bill of lading to which the merchant agrees by', 'accepting the bill of lading, any local privileges and customs notwithstanding.', 'The particulars given above stated by the shipper and the weight, measure, quantity,', 'condition, contents and value of the goods are unknown to the carrier.', 'In WITNESS whereof one (1) original bill of lading has been signed if not otherwise', 'stated above, the same being accomplished the other(s) if any, to be void, if required', 'by the carrier one (1) original bill of lading must be surrendered duly endorsed in', 'exchange for the Goods or delivery order.'], 703, 1621, 27.1, 7.5),
    ['Place and date of issue :', 703, 1946, 8], ['Signed as Agents of the Carrier  / Agents', 703, 2027, 8], ['Authorised Signatory', 1270, 2081, 8],
  ],
  F: [
    ['shipper', 37, 70.5, 256, 118], ['consignee', 37, 141, 256, 190], ['notify', 37, 223, 256, 272], ['house', 302, 75.6, 134, 82, { s: 9 }], ['originals', 503, 75.6, 122, 82, { a: 'c', s: 9 }], ['issuerName', 433, 145, 262, 148, { a: 'c', s: 11, b: 1, c: BLUE }], ['issuerAddress', 433, 152.5, 262, 170, { a: 'c', s: 6.5, lh: 7.4 }], ['agent', 304, 194, 260, 272],
    ['vessel', 37, 301.5, 116, 304], ['voyage', 167, 301.5, 128, 304], ['preCarriage', 304, 301.5, 132, 304], ['placeOfReceipt', 447, 301.5, 118, 304], ['pol', 34, 330.5, 120, 335], ['pod', 167, 330.5, 128, 335], ['placeOfDelivery', 302, 330.5, 134, 335],
    ['packages', 146, 389.5, 68, 440], ['containerCountType', 218, 389.5, 215, 392], ['annexure', 218, 421.7, 215, 440], ['annexure', 37, 481.5, 250, 506], ['weightKgs', 494, 389.5, 52, 392, { a: 'r' }], ['volumeCbm', 566, 389.5, 66, 392, { a: 'r' }],
    ['marks', 23, 549.5, 274, 581], ['goodsText', 303, 549.5, 268, 581], ['freightPayableAt', 105, 728.5, 151, 733], ['onBoard', 171, 771, 86, 776], ['issuePlaceDate', 358, 737.4, 206, 740],
  ],
});

const GREEN = '#0b9444'; const INK = '#231f20';
const f127 = form({
  code: 'HBL_DRAFT_REPORT_FORMAT_127', ink: INK, rule: GREEN, lw: 0.9, logo: { x: 306, y: 122.5, w: 233, h: 44, a: 'c' },
  L: [
    ...box(121, 120, 1446, 2096), [121, 178, 1446, 178], [783, 178, 783, 955], [121, 363, 783, 363], [121, 548, 783, 548], [121, 734, 783, 734], [121, 807, 783, 807], [121, 881, 1446, 881], [121, 955, 1446, 955], [452, 734, 452, 955], [783, 316, 1446, 316], [783, 448, 1446, 448], [783, 662, 1446, 662], [783, 791, 1446, 791], [1114, 881, 1114, 955],
    ...box(1066, 196, 1416, 297), [1066, 246, 1416, 246], [121, 1775, 1446, 1775], [121, 1847, 1446, 1847], [452, 1775, 452, 1847], [783, 1775, 783, 2096], [1114, 1775, 1114, 1847],
  ],
  T: [
    ['MULTI-MODAL TRANSPORT DOCUMENT / BILL OF LADING', 135, 158, 9.4, 697, B], ['CREATED', 1140, 170, 11, 138, B], ['Consignor', 128, 199, 7.4], ['Consignee (Or To Order)', 128, 384, 7.4], ['Notify Address', 128, 570, 7.4], ['MTD Number', 920, 229, 8], ['Shipment Reference No.', 813, 278, 8, 242],
    ['MTO Registration Number :', 848, 648, 8.2, 268, { ...B, c: GREEN }],
    ...paragraph(['Taken in charge in apparently good condition herein at the place of receipt for transport', '& delivery as mentioned above unless otherwise stated.  The MTO in accordance with', 'the provision contained in the MTD undertakes to perform or to procure the performance', 'of the multimodal transport from the place at which the goods are taken in charges, to the', 'place designated for delivery & assume responsibility for such transport.'], 794, 684, 23.6, 6.2, 641), ...paragraph(['One of the MTD (S) must be surrendered, duly endorsed in exchange for the goods in', 'witness where of the original MTD all of this tenor & date have been signed in the', 'number indicated below one of which being accomplished the other(s) to be void.'], 794, 817, 23.6, 6.4, 641),
    ['Pre-Carriage by', 128, 756, 7.6], ['Place of Receipt', 459, 756, 7.6], ['Ocean Vessel', 128, 829, 7.6], ['Voy No.', 325, 829, 7.6], ['Port of Loading', 459, 829, 7.6], ['Port of Discharge', 128, 902, 7.6], ['Place of Delivery', 459, 902, 7.6], ['Modes means of Transport', 790, 901, 7.4], ['Route / Place of Transshipment (if any)', 1121, 901, 7.4, 298],
    ['Container No.(s)', 132, 981, 7.6], ['Marks & Numbers', 347, 981, 7.6], ['Number of Packages, Kind of Packages, General', 575, 981, 7.6, 417], ['Description of Goods (said to contain)', 575, 1004, 7.6, 417, { a: 'c' }], ['Gross Weight', 1118, 981, 7.6, 119, { a: 'c' }], ['Kgs.', 1118, 1004, 7.6, 119, { a: 'c' }], ['Measurement', 1296, 981, 7.6, 121, { a: 'c' }], ['M3', 1296, 1004, 7.6, 121, { a: 'c' }],
    ['Particulars above furnished by Consignee / Consignor.', 547, 1763, 7.6, 474], ['Freight & Charges Amount', 121, 1797, 7.6, 331, { a: 'c' }], ['Freight Payable at', 452, 1797, 7.6, 331, { a: 'c' }], ['Number of Original MTD(s)', 783, 1797, 7.6, 331, { a: 'c' }], ['Place and Date of issue', 1114, 1797, 7.6, 331, { a: 'c' }],
    ['Delivery Agent', 128, 1868, 7.6], ['For {issuerName}', 793, 1887, 12, 643, { ...B, c: GREEN, a: 'c' }], ['Weight and Measurement of Container not to be included', 351, 2065, 6.8, 419], ['(TERMS CONTINUED ON BACK HEREOF)', 351, 2082, 5.6, 279], ['( Authorised Signatory )', 1174, 2074, 8, 205, { c: GREEN }],
  ],
  F: [
    ['shipper', 49, 83.5, 245, 135], ['consignee', 49, 153.5, 245, 206], ['notify', 49, 225, 245, 276], ['house', 408, 88.6, 126, 92, { s: 9, b: 1 }], ['reference', 408, 105.6, 126, 111, { s: 9, b: 1 }], ['issuerName', 422.5, 185, 244, 190, { a: 'c', s: 13, b: 1, c: GREEN }], ['issuerAddress', 422.5, 199, 244, 236, { a: 'c', s: 9, lh: 10.8 }],
    ['preCarriage', 49, 296.5, 118, 303], ['placeOfReceipt', 174, 296.5, 120, 303], ['vessel', 49, 329.5, 86, 332], ['voyage', 169, 329.5, 40, 332, { a: 'r' }], ['pol', 174, 329.5, 120, 332], ['pod', 49, 353.5, 120, 360], ['placeOfDelivery', 174, 353.5, 120, 360], ['mode', 304, 353.5, 112, 360],
    ['contLines', 49, 408.5, 82, 655, { s: 7.4 }], ['marks', 134, 408.5, 75, 655], ['packagesGoods', 212, 408.5, 190, 655], ['weightKgs', 480, 408.5, 74, 412, { a: 'r' }], ['volumeCbm', 543, 408.5, 60, 412, { a: 'r' }],
    ['freightText', 108.5, 689.5, 118, 697, { a: 'c' }], ['freightPayableAt', 177, 689.5, 116, 697], ['originals', 359.5, 689.5, 118, 697, { a: 'c' }], ['issuePlaceDate', 485, 689.5, 120, 697, { a: 'c' }], ['agent', 49, 719, 242, 772],
  ],
});

const BLACK = '#111111';
const f130 = form({
  code: 'HBL_DRAFT_REPORT_FORMAT_130', ink: BLACK, rule: BLACK, lw: 1, logo: { x: 281, y: 25, w: 150, h: 42 },
  L: [
    [1221, 65, 1503, 65], [1221, 65, 1221, 143], [1503, 65, 1503, 143], [1221, 143, 1503, 143], [63, 180, 708, 180], [708, 180, 708, 685], [63, 336, 708, 336], [63, 525, 708, 525], [63, 685, 708, 685], ...box(738, 263, 1503, 488), [738, 299, 1503, 299],
    [63, 704, 1503, 704], [1503, 704, 1503, 863], [63, 782, 1503, 782], [63, 863, 1503, 863], [533, 704, 533, 863], [816, 704, 816, 863], [1098, 704, 1098, 863],
    [63, 895, 1503, 895], [1503, 895, 1503, 1698], [63, 961, 1503, 961], [63, 1698, 1503, 1698], [323, 895, 323, 1698], [573, 895, 573, 1698], [1301, 895, 1301, 1698],
    [63, 1729, 1503, 1729], [63, 1781, 1503, 1781], [982, 1729, 982, 1781], [1250, 1729, 1250, 1781], [1503, 1729, 1503, 1781], ...box(851, 1806, 1503, 2153), [851, 1861, 1503, 1861], [851, 2047, 1503, 2047],
    ...[[180, 685], [704, 863], [895, 1698], [1729, 1781]].map(([a, b]) => [63, a, 63, b, '#c4c4c4', 0.5]),
  ],
  T: [
    ['MULTIMODAL TRANSPORT DOCUMENT', 136, 135, 9.6, 498, B], ['Regd.No.', 213, 165, 8.2, 90, B], ['MTD/BL No.', 1233, 87, 8.8], ['Shipper :', 71, 201, 8], ['Consignee (If "To Order" so Indicate)', 71, 357, 8, 322], ['Notify Party', 71, 546, 8], ['{issuerName}', 743, 210, 11.4, 758, B], ['Shipment Reference No:', 748, 288, 8, 215], ['Destination Delivery Agent:', 748, 321, 8, 236],
    ...paragraph(['Taken in charge in apparently good condition herein at the place of receipt for transportation and delivery', 'as mentioned above unless otherwise stated. The MTO in accordance with the provisions contained in', 'the MTD. Undertakes to perform or to procure the performance of the multimodal transport from the', 'place at which the goods are taken in charge to be place designated for delivery and assumes', 'responsibility for such transport.', 'One of the MTD(s) must be surrendered duly endorsed in exchange for the goods, in witness where of', 'the original MTD all of this tenor and date have been signed in number indicated below one of which', 'being accomplished the order(s) to be void.'], 742, 512, 22.6, 6.3, 757),
    ['Ocean Vessel', 71, 732, 8], ['Voyage No:', 327, 734, 8], ['Place of Acceptance', 533, 732, 8, 283, { a: 'c' }], ['Date of Acceptance', 816, 732, 8, 282, { a: 'c' }], ['Modes means of Transport', 1098, 732, 8, 405, { a: 'c' }], ['Port of Loading', 71, 807, 8], ['Port of Discharge', 533, 807, 8, 283, { a: 'c' }], ['Place of Delivery', 816, 807, 8, 282, { a: 'c' }], ['Route/Place of Transshipment-if any', 1098, 812, 8, 405, { a: 'c' }],
    ['Marks and Numbers', 63, 956, 8, 260, { a: 'c' }], ['No of Packages or', 323, 922, 8, 250, { a: 'c' }], ['Shipping Units', 323, 948, 8, 250, { a: 'c' }], ['Description of Packages and Goods', 573, 956, 8, 728, { a: 'c' }], ['Gross Weight of', 1301, 922, 8, 202, { a: 'c' }], ['Cargo/Measurement', 1301, 949, 8, 202, { a: 'c' }], ['Said To Contain (Particulars Furnished by the Consignor/Consignee)', 638, 989, 8, 598], ['Weight and Measurement of container not to be included', 690, 1692, 8, 492],
    ['Freight Amount:', 76, 1749, 8], ['Freight Payable at:', 1034, 1748, 7.6], ['Number of Originals', 1290, 1748, 7.6], ['Place of Issue:', 866, 1827, 7.8], ['Date:', 1225, 1827, 7.8], ['For {issuerName}', 861, 1921, 9.4, 632, { ...B, a: 'c' }], ['by:', 867, 2040, 8], ['(Authorized Signatory)', 1239, 2069, 8, 208],
  ],
  F: [
    ['shipper', 27, 84.5, 236, 124], ['consignee', 27, 144.5, 236, 196], ['notify', 27, 217, 236, 257], ['house', 464, 42.8, 103, 50, { b: 1 }], ['issuerAddress', 281.5, 86, 286, 99.3, { s: 6, lh: 6 }], ['reference', 408, 109.8, 158, 113, { b: 1 }], ['agent', 284, 134, 282, 183],
    ['vesselVoyage', 27, 288.5, 172, 295], ['placeOfReceipt', 205, 288.5, 102, 295], ['mode', 447, 288.5, 118, 295], ['pol', 27, 316.5, 172, 325], ['pod', 205, 316.5, 102, 325], ['placeOfDelivery', 312, 316.5, 102, 325],
    ['contMarks', 27, 388.5, 93, 640], ['packages', 137, 388.5, 77, 640], ['packagesGoods', 260, 388.5, 228, 633], ['weightKgs', 566, 388.5, 70, 392, { a: 'r' }], ['volumeCbm', 566, 402, 70, 406, { a: 'r' }],
    ['freightText', 95, 662.5, 270, 673], ['freightPayableAt', 422.5, 671, 97, 674, { a: 'c' }], ['originals', 521.5, 671, 92, 674, { a: 'c' }], ['issuePlace', 382, 692.4, 78, 702], ['issueDate', 486, 692.4, 80, 702],
  ],
});

const f132 = form({
  code: 'HBL_DRAFT_REPORT_FORMAT_132', ink: INK, rule: BLACK, lw: 0.9, logo: { x: 306, y: 131, w: 64, h: 57 },
  L: [
    ...box(79, 153, 1496, 2090), [783, 153, 783, 1037], [79, 367, 783, 367], [79, 581, 783, 581], [79, 795, 1496, 795], [79, 876, 783, 876], [79, 956, 1496, 956], [79, 1037, 1496, 1037], [458, 795, 458, 1037], [783, 503, 1496, 503], [783, 669, 1496, 669], [783, 743, 1496, 743], [1139, 956, 1139, 1037], ...box(1121, 165, 1482, 267), [1121, 216, 1482, 216],
    [79, 1782, 1496, 1782], [79, 1873, 1496, 1873], [497, 1782, 497, 1873], [824, 1782, 824, 1873], [1152, 1782, 1152, 1873], [968, 1873, 968, 2090],
  ],
  T: [
    ['MULTI-MODAL TRANSPORT DOCUMENT', 480, 143, 12.4, 616, B], ['Reference No.', 1156, 138, 8.4], ['Consignor', 93, 179, 8], ['Consignee (or order)', 93, 392, 8], ['Notify Address', 93, 606, 8], ['MTD/BL NO', 971, 198, 9, 131], ['Shipment Reference No.', 842, 247, 9, 268], ['Registration No.', 840, 540, 11, 209, B], ['FMC REG NO.:', 1029, 604, 8.4, 148, B],
    ...paragraph(['Taken in charge in apparently good condition herein at the place of receipt for transport and delivery as mentioned', 'above, unless otherwise stated. The MTO in accordance with the provisions contained in the MTD undertakes to perform', 'or to procure the performance of the multimodal transport from the place at which the goods are taken in charge, to the', 'place designated for delivery and assumes responsibility for such transport.'], 794, 689, 16, 5, 688), ...paragraph(['One of the MTD(s) must be surrendered, duly endorsed in exchange for the goods. In witness where of the original MTD', 'all of this tenure and date have been signed in the number indicated below one of which being accomplished the other(s)', 'to be void.'], 794, 760, 15.5, 5, 688),
    ['Pre-Carriage by', 94, 819, 8], ['Place of Receipt', 472, 819, 8], ['Delivery Agent', 798, 819, 8], ['Ocean Vessel', 92, 899, 8], ['Voy No.', 297, 899, 8], ['Port of Loading', 472, 899, 8], ['Port of Discharge', 92, 981, 8], ['Place of Delivery', 472, 981, 8], ['Mode / Means of Transport', 798, 981, 8], ['Route / Place of Transshipment', 1157, 981, 8, 293],
    ['Container No.(s)', 92, 1065, 8], ['Marks and Numbers', 326, 1065, 8], ['Number of packages, kinds of packages, general', 591, 1065, 8, 437], ['description of goods. (said to contain)', 591, 1088, 8, 437, { a: 'c' }], ['Gross Weight', 1114, 1065, 8, 122, { a: 'c' }], ['Kgs.', 1114, 1088, 8, 122, { a: 'c' }], ['Measurement', 1322, 1065, 8, 125, { a: 'c' }], ['M3', 1322, 1088, 8, 125, { a: 'c' }],
    ['Particulars above furnished by shipper/consignor', 559, 1772, 8, 456], ['Freight & Charges Amount', 94, 1807, 8], ['Freight Payable at', 497, 1807, 8, 327, { a: 'c' }], ['Number of Original MTD(s)', 824, 1807, 8, 328, { a: 'c' }], ['Place and Date of issue', 1152, 1807, 8, 344, { a: 'c' }],
    ['Other Particulars (if any)', 94, 1898, 8], ['For {issuerName}', 976, 1913, 9, 508, { ...B, a: 'c' }], ['Weight and measurement of container not to be included', 257, 2045, 8, 529], ['(TERMS CONTINUED ON BACK HEREOF)', 257, 2069, 8, 417], ['Authorised Signatory', 1239, 2070, 8.4, 243],
  ],
  F: [
    ['shipper', 37, 76.5, 256, 137], ['consignee', 37, 157.5, 256, 218], ['notify', 37, 241, 256, 299], ['house', 427, 75.6, 132, 80, { s: 9, b: 1 }], ['reference', 427, 94.5, 132, 100, { s: 9, b: 1 }], ['issuerName', 432, 126, 260, 130, { a: 'c', s: 14, b: 1, c: '#3b3a97' }], ['issuerAddress', 561, 141, 184, 189, { a: 'r', s: 8.6, lh: 10.6, b: 1 }],
    ['preCarriage', 37, 324.2, 132, 330], ['placeOfReceipt', 175, 324.2, 119, 330], ['agent', 304, 324, 258, 361], ['vessel', 37, 355.2, 98, 361], ['voyage', 169, 355.2, 30, 361, { a: 'r' }], ['pol', 175, 355.2, 119, 361], ['pod', 37, 380.5, 132, 391], ['placeOfDelivery', 175, 380.5, 119, 391], ['mode', 304, 380.5, 124, 391],
    ['contLines', 37, 423.5, 84, 660], ['marks', 124, 423.5, 84, 660], ['packagesGoods', 212, 423.5, 200, 660], ['weightNumber', 468, 423.5, 60, 428, { a: 'r' }], ['volumeNumber', 548, 423.5, 60, 428, { a: 'r' }],
    ['freightText', 37, 697.5, 148, 707], ['freightPayableAt', 192, 697.5, 117, 707], ['originals', 374, 697.5, 118, 707, { a: 'c' }], ['issuePlaceDate', 501.5, 697.5, 124, 707, { a: 'c' }],
  ],
});

const NAVY = '#29378c'; const FRAME = '#3b4aa0'; const GREY = '#2b2b33';
/** Tab with a slanted end: its rows get shorter downwards. */
const tab = (x, y, x1, h, slant) => Array.from({ length: h }, (_, i) => [x, y + i, x1 - (slant * i) / h - x, 2.4, NAVY]);
/** Bar that runs from dark to light blue. */
const bar = (y) => Array.from({ length: 64 }, (_, i) => { const mix = (a, b) => Math.round(a + ((b - a) * i) / 63).toString(16).padStart(2, '0'); const x = 52 + (1463 * i) / 64; return [x, y, 1515 - x, 34, `#${mix(41, 74)}${mix(55, 166)}${mix(140, 222)}`]; });
const slash = (x) => [[x, 1225, x + 24, 1187], [x + 8, 1225, x + 32, 1187]];
const f10 = form({
  code: 'FG_HBL_FORMAT_10', ink: GREY, rule: FRAME, lw: 0.6, logo: { x: 338, y: 37, w: 184, h: 50, a: 'c' },
  rects: [...bar(52), ...bar(2087), ...tab(82, 139, 216, 32, 20), ...tab(82, 370, 250, 32, 20), ...tab(82, 599, 281, 32, 20), ...tab(82, 1148, 281, 32, 20), ...tab(790, 370, 1019, 32, 20), ...tab(790, 599, 1002, 32, 20), [1145, 882, 330, 31, NAVY], ...tab(82, 1887, 420, 33, 20)],
  L: [
    ...box(82, 178, 766, 357), ...box(82, 408, 766, 588), ...box(82, 692, 766, 872), ...box(790, 272, 1474, 357), ...box(790, 408, 1474, 588), ...box(790, 692, 1474, 872),
    ...[882, 972, 1063].flatMap((y) => [...box(82, y, 414, y + 77), ...box(434, y, 766, y + 77), ...box(790, y, 1122, y + 77)]), ...box(1145, 882, 1474, 1049), ...box(1144, 1063, 1475, 1140),
    ...box(82, 1187, 1475, 1225), ...slash(404), ...slash(536), ...slash(666), ...slash(1050), ...slash(1268), ...box(82, 1232, 1475, 1558),
    ...box(82, 1568, 1475, 1920), [700, 1568, 700, 1920], [82, 1607, 404, 1607], [404, 1607, 428, 1568], [82, 1887, 700, 1887], [912, 1596, 1440, 1596, '#888888', 0.4], ...box(82, 1930, 1475, 2073), [700, 1930, 700, 2073], ...box(104, 1955, 132, 1983), ...box(104, 2022, 132, 2050), [763, 2046, 1434, 2046, '#888888', 0.5],
  ],
  T: [
    ['DRAFT', 553, 1460, 126, 0, { ...B, c: '#e4e4e6', turn: 45 }],
    ...[['SHIPPER', 90, 163], ['CONSIGNEE', 90, 393], ['NOTIFY PARTY', 90, 622], ['PARTICULARS', 90, 1172], ['DELIVERY AGENT', 798, 393], ['NOTIFY PARTY 2', 798, 622], ['ORIGINAL BILL OF LADING NO.', 1155, 906, 308], ['TOTAL AMOUNT DUE', 90, 1911]].map(([t, x, y, w]) => [t, x, y, 8.6, w, { ...B, c: WHITE }]),
    ['ORIGINAL BILL OF LADING (NEGOTIABLE)', 790, 316, 12, 684, { ...B, a: 'c' }], ['for Multimodal Transport and Port to Port Transport', 790, 341, 8.4, 684, { a: 'c' }],
    ...[82, 790].flatMap((x) => [['(No liability shall attach to the Carrier or to his Agent for failure', x, 656, 8.2, 660], ['to notify)', x, 682, 8.2]]),
    ['Place of Receipt (Multimodal Transport only)', 88, 902, 6.6, 302], ['Pre-carriage by', 442, 902, 7], ['Port of Loading', 800, 902, 7], ['Vessel', 88, 992, 7], ['Voyage No.', 444, 992, 7], ['Port of Transshipment', 802, 992, 7], ['Port of Discharge', 88, 1083, 7], ['Place of Delivery (Multimodal Transport only)', 444, 1083, 6.6, 303], ['Movement', 802, 1083, 7], ['Freight Payable at', 1156, 1083, 7],
    ['FURNISHED BY SHIPPER - CARRIER NOT RESPONSIBLE', 290, 1175, 8.4, 589], ['Marks and Numbers', 82, 1212, 7.2, 316, { a: 'c' }], ['Quantity', 428, 1212, 7.2, 116, { a: 'c' }], ['Pieces', 560, 1212, 7.2, 114, { a: 'c' }], ['Description of Goods', 690, 1212, 7.2, 366, { a: 'c' }], ['Gross Weight kgs', 1074, 1212, 7.2, 202, { a: 'c' }], ['Measurement', 1292, 1212, 7.2, 183, { a: 'c' }],
    ['OCEANFREIGHT AND CHARGES', 91, 1596, 8.2, 301, B], ['Prepaid', 456, 1596, 8.2, 76, B], ['Collect', 582, 1596, 8.2, 68, B], ['Rates, Weight and/or Measurement', 99, 1628, 6.6, 250], ['subject to correction', 99, 1649, 6.6, 147], ['Declared Cargo Value', 730, 1596, 7.2, 174, B], ['NO VALUE DECLARED', 918, 1594, 7, 180],
    ...paragraph(["If Merchant enters a value, Carrier's per package limitation of liability shall not apply and the valorem rate will be charged.", 'Received by the carrier, as far as ascertained by reasonable means of checking, in apparent good order and condition', 'unless otherwise herein stated, the total number or quantity of containers or other packages or units indicated in the box', "and entitled 'number of packages' for carriage from the port of loading (or the place of receipt, if mentioned above) to the", 'port of discharge (or the place of delivery, if mentioned above), such carriage being always subject to the terms, rights,', 'defences, provisions, conditions, exceptions, limitations, and liberties hereof (INCLUDING ALL THOSE TERMS &', "CONDITIONS ON THE REVERSE HEREOF NUMBER 1-25 AND THOSE TERMS & CONDITIONS CONTAINED IN THE CARRIER'S", "APPLICABLE TARIFF) and the Merchant's attention is drawn in particular to the Carrier's liberties in respect of on Deck", 'Stowage (see Clause 19). The merchant is obliged to surrender one original Bill of Lading, duly endorsed, in exchange for', 'the goods. The carrier accepts a duty of reasonable care to check that any such document which the merchant surrenders', 'as a Bill of Lading is genuine and original. If the carrier complies with this duty, it will be entitled to deliver the goods', "against what it reasonably believes to be a genuine and original Bill of Lading, such delivery discharging the carrier's", 'delivery obligations. In acceptance this Bill of Lading, any local customs or privileges to the contrary notwithstanding, the', 'merchant agrees to be bound by all Terms & Conditions stated herein whether written, printed, stamped or incorporated', 'on the face or reverse side hereof, as fully as if they were all signed by the merchant.', 'IN WITNESS WHEREOF the carrier by its agent has signed {originals} Original Bills of Lading all of this tenor and date and as', 'soon as at least 1 (ONE) original is surrendered the others shall be void.'], 730, 1617, 16.1, 5, 730),
    ['Place and date of issue:', 730, 1899, 6.6, 168, B], ['Shipped on board*', 143, 1975, 7.2, 151, B], ['Receipt only*', 143, 2042, 7.2, 108, B], ['Date:', 351, 1975, 7.2, 43, B], ['Shipped on Board Vessel:', 351, 2010, 7.2, 208, B], ['Shipped from Port of Loading:', 351, 2044, 7.2, 247, B], ['By', 730, 2047, 7.2, 20, B],
  ],
  F: [
    ['shipper', 34, 78.5, 250, 133], ['consignee', 34, 164.5, 250, 221], ['notify', 34, 272.5, 250, 328], ['issuerName', 432.5, 99, 254, 102, { a: 'c', s: 10.5, b: 1 }], ['agent', 306, 164.5, 248, 221], ['placeOfReceipt', 34, 355.5, 120, 361], ['preCarriage', 167, 355.5, 120, 361], ['pol', 302, 355.5, 120, 361], ['house', 439, 360.6, 116, 395, { s: 9, b: 1 }],
    ['vessel', 34, 386.5, 120, 396], ['voyage', 167, 386.5, 120, 396], ['pod', 34, 422.5, 120, 430], ['placeOfDelivery', 167, 422.5, 120, 430], ['loadType', 302, 422.5, 120, 430], ['freightPayableAt', 439, 422.5, 116, 430],
    ['contMarks', 36, 477.5, 116, 588], ['containerCountType', 156, 497.5, 58, 588], ['piecesNumber', 218, 497.5, 40, 588], ['packagesGoods', 261, 497.5, 140, 588], ['weightKgs', 481, 497.5, 74, 502, { a: 'r' }], ['volumeCbm', 556, 497.5, 68, 502, { a: 'r' }],
    ['prepaidWord', 173, 618, 45, 625], ['collectWord', 221, 618, 42, 625], ['issuePlaceDate', 347, 719.6, 207, 724], ['onBoard', 152, 748.5, 110, 752], ['vessel', 214, 761.7, 48, 766, { s: 7 }], ['pol', 229, 774.6, 34, 779, { s: 7 }], ['issuerName', 277, 746.5, 278, 750, { s: 10, b: 1 }],
  ],
});

const DARK = '#0b2a42'; const ORANGE = '#f37021'; const LINE = '#4a5c6b';
const O = { ...B, c: ORANGE };
const f1 = form({
  code: 'FG_HBL_FORMAT_1', dpi: 110, ink: DARK, rule: LINE, lw: 0.6, logo: { x: 272, y: 63, w: 156, h: 64, a: 'c' },
  rects: [[8, 476, 880, 41, DARK]],
  L: [
    [8, 27, 888, 27], [403, 27, 403, 476], [618, 27, 618, 72], [618, 72, 888, 72], [8, 118, 403, 118], [8, 213, 888, 213], [8, 337, 888, 337], [8, 371, 403, 371], [8, 405, 403, 405], [213, 337, 213, 476],
    [8, 552, 888, 552], [229, 517, 229, 833], [310, 517, 310, 833], [669, 517, 669, 833], [779, 517, 779, 690], [8, 833, 888, 833],
    [14, 853, 894, 853], [14, 893, 624, 893], [14, 908, 624, 908], [219, 893, 219, 1063], [292, 853, 292, 1229], [409, 853, 409, 1063], [514, 893, 514, 1063], [624, 853, 624, 1063], [624, 925, 894, 925], [624, 967, 894, 967], [624, 1001, 894, 1001], [14, 1063, 894, 1063], [443, 1063, 443, 1229], [552, 1063, 552, 1229], [292, 1229, 552, 1229],
    ...[...box(427, 360, 852, 463), ...[377, 394, 411, 428, 446].map((y) => [427, y, 852, y]), [650, 360, 650, 377], [650, 394, 650, 463], [748, 360, 748, 377], [748, 394, 748, 463]].map((l) => [...l, '#333333', 0.5]),
  ],
  T: [
    ...[['PERIOD', "20' GP", "40'GP / HC"], ['FIRST 5 DAYS FREE'], ['6 TO 9 PER DAY', '150', '300'], ['10 TO 15 PER DAY', '300', '600'], ['16 TO 20 PER DAY', '500', '1000'], ['THEREAFTER', '800', '1600']].flatMap(([a, b, c], i) => [[a, 432, 373 + i * 17.2, 7.2, 0, { c: '#222222' }], ...(b ? [[b, i ? 652 : 655, 373 + i * 17.2, 7.2, i ? 92 : 0, { c: '#222222', ...(i ? { a: 'c' } : {}) }], [c, i ? 750 : 754, 373 + i * 17.2, 7.2, i ? 98 : 0, { c: '#222222', ...(i ? { a: 'c' } : {}) }]] : [])]),
    ['Shipper/Exporter (Complete Name & Address)', 20, 46, 10], ['Consignee (Complete Name & Address)', 22, 134, 9, 0, B], ['DRAFT', 472, 63, 17, 82, { ...B, c: '#000000' }], ['Bill of Lading Number', 627, 43, 8],
    ['Notify Party (Complete Name & Address) (It is agreed that no responsibility', 18, 226, 7.4, 383, O], ['shall be attached to the Carrier or its Agents, for failure to notify)', 16, 241, 7.4, 318, B], ['For Delivery of Goods, please apply to:', 411, 228, 8, 220, B],
    ['Place of Receipt', 25, 349, 7.6, 0, B], ['Pre-carriage By', 221, 351, 7.6, 0, B], ['Vessel & Voyage Number', 19, 382, 7.2, 0, B], ['Port of Loading', 221, 382, 7.2, 0, B], ['Port of Discharge', 19, 418, 7.2, 0, B], ['Final Destination (If Applicable)', 221, 418, 7.2, 160, B], ['Subject further to the conditions of the vessel\'s Bill of Lading covering this Shipment.', 411, 351, 7.6, 467],
    ['PARTICULARS DECLARED BY THE SHIPPER BUT NOT ACKNOWLEDGED BY THE CARRIER', 214, 492, 7.8, 489, { ...B, c: WHITE }], ['( Weight/s, Measurement/s, Quantity/s, Condition/s, Content/s, Value of Good/s are unknown to the Carrier )', 150, 508, 7.8, 614, { c: WHITE }],
    ['Container Nos. & Seal Nos.', 14, 531, 7.8, 215, { ...O, a: 'c' }], ['Marks & Numbers', 14, 548, 7.8, 215, { ...O, a: 'c' }], ['Quantity &', 229, 531, 7.8, 81, { ...O, a: 'c' }], ['Packages', 229, 548, 7.8, 81, { ...O, a: 'c' }], ['Description of Goods', 310, 539, 7.8, 359, { ...O, a: 'c' }], ['Gross Weight (KGs)', 669, 539, 6.9, 110, { ...O, a: 'c' }], ['Measurement (M3)', 779, 539, 6.9, 109, { ...O, a: 'c' }],
    ['All Terminal Charges/Demurrage', 675, 763, 7.4, 208, { ...B, c: '#000000', a: 'c' }], ['Etc at the port of discharge', 675, 776, 7.4, 208, { ...B, c: '#000000', a: 'c' }], ["Destination as per Line's Tariff &", 675, 790, 7.4, 208, { ...B, c: '#000000', a: 'c' }], ['At the Account of Consignee', 675, 804, 7.4, 208, { ...B, c: '#000000', a: 'c' }],
    ['Freight & Charges Payable at / By:', 19, 870, 8, 197, B], ['Type of Movement', 295, 867, 7.6, 100, B], ['Originals To Be Released At:', 411, 869, 8, 161, B], ['Tariff Item', 14, 904, 7.6, 205, { ...B, a: 'c' }], ['Freighted As', 219, 904, 6.8, 73, { ...B, a: 'c' }], ['Rate', 292, 904, 7.6, 117, { ...B, a: 'c' }], ['Prepaid', 409, 904, 7.6, 105, { ...B, a: 'c' }], ['Collect', 514, 904, 7.6, 110, { ...B, a: 'c' }],
    ['In witness whereof {originals} Original Bills of Lading', 636, 878, 7.8, 254, { c: '#000000' }], ['has been signed, one of which being', 626, 894, 7.8, 0, { c: '#000000' }], ['accomplished other(s) to be void.', 626, 915, 7.8, 0, { c: '#000000' }],
    ['Date Laden On-Board', 626, 941, 8, 0, B], ['Bill of Lading Dated', 626, 981, 8, 0, B], ['Signed By:', 626, 1017, 8, 0, O], ['{issuerName}', 560, 1174, 8.4, 322, { ...O, a: 'c' }], ['AS AGENTS FOR THE CARRIER', 560, 1192, 7.6, 322, { ...O, a: 'c' }],
    ...paragraph(['RECEIVED by the Carrier, Goods as specified above in', 'apparent good order and condition unless otherwise', 'stated, to be transported to such place as agreed,', 'authorized or permitted herein and subject to all', 'terms and conditions appearing on the face and', 'reverse of this Bill of Lading, to which the Merchant', 'agrees by accepting and/or surrendering this Bill of', 'Lading, notwithstanding to any local privileges &', 'customs.'], 13, 1086, 14.3, 7.2, 275, { c: '#000000' }),
  ],
  F: [
    ['shipper', 14, 40, 246, 76], ['consignee', 14, 97.5, 246, 138], ['notify', 12, 168, 248, 219], ['house', 410, 41, 164, 46, { s: 10, b: 1 }], ['issuerName', 434, 86, 144, 100, { s: 12, b: 1, c: '#1c4b72', lh: 14 }], ['issuerAddress', 434, 110, 144, 138, { s: 7, lh: 8.4 }], ['agent', 269, 162, 308, 219],
    ['placeOfReceipt', 14, 239.5, 122, 242], ['preCarriage', 145, 239.5, 115, 242], ['vesselVoyage', 14, 261, 122, 264], ['pol', 145, 261, 115, 264], ['pod', 14, 287, 122, 310], ['placeOfDelivery', 145, 287, 115, 310],
    ['contMarks', 8, 374, 139, 542], ['packages', 153, 374, 47, 542], ['packagesGoods', 206, 374, 228, 542], ['weightKgs', 507, 374, 66, 379, { a: 'r' }], ['volumeCbm', 579, 374, 66, 379, { a: 'r' }], ['loadType', 509, 486, 130, 490, { a: 'c', s: 9, b: 1 }], ['freightText', 581, 555, 130, 557.5, { a: 'r', s: 9, b: 1, c: ORANGE }],
    ['freightPayableAt', 12, 581, 176, 584], ['loadType', 194, 580, 72, 584], ['issuePlace', 269, 581, 136, 584], ['freightText', 13, 625, 126, 630, { s: 9, b: 1, c: ORANGE }], ['prepaidWord', 302, 607, 64, 620, { a: 'c' }], ['collectWord', 372, 607, 66, 620, { a: 'c' }], ['onBoard', 410, 628.5, 170, 632.5], ['issueDate', 498, 642.5, 84, 655],
  ],
});

export const SCANS = [f122, f127, f130, f132, f10, f1];
/** Second page of format 122: the containers it refers to as its annexure. */
const cell = (k, h, x0, x1, a) => ({ k, h, x0, x1, a, p: 2, s: 10, c: '#000000' });
const cols = [cell('no', 'NO.', 35, 85, 'l'), cell('container', 'CONTAINER', 85, 175, 'l'), cell('sealNo', 'SEAL NO', 175, 255, 'l'), cell('b21', 'NO. OF PACKAGES', 255, 335, 'l'), cell('b2', 'G/W KGS', 335, 405, 'r'), cell('b3', 'M3', 405, 475, 'r')];
const head = [['NO.', 37, 72.4, 18], ['CONTAINER', 87, 72.4, 60], ['SEAL NO', 177, 72.4, 45], ['NO. OF', 257, 72.4, 36], ['PACKAGES', 257, 87.4, 56], ['G/W', 360, 72.4, 21], ['KGS', 359.4, 87.4, 22], ['M3', 433, 72.4, 15]].map(([t, x, y, w]) => ({ t, x, y, w, s: 10, c: '#000000' }));
const RULE = [0.5, '#000000'];
export const ANNEXURE = {
  code: 'HBL_DRAFT_REPORT_FORMAT_122_CONTAINERS', w: 595, h: 842, letterBottom: 0, letter: null, logo: null, foot: { top: 820, bottom: 822, pinned: true }, rects: [],
  lines: [[35, 62, 475, 62], [35, 92, 475, 92], ...[35, 85, 175, 255, 335, 405, 475].map((x) => [x, 62, x, 92])].map((l) => [...l, ...RULE]),
  texts: [{ t: 'ANNEXURE FOR BL NO : {house} /VSL: {vesselVoyage}', x: 23, y: 37.2, w: 280, mw: 540, s: 8, c: '#000000' }], fields: [],
  tables: [{ k: 'charges', x0: 35, x1: 475, hTop: 62, hBot: 92, bot: 122, cols, head, sum: null, row: { h: 30, rule: RULE, v: RULE, end: RULE, top: 1 } }],
};
