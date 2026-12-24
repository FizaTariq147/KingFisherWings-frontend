/**
 * node tools/reports/catalogue/build-catalogue-faces.mjs [code] : measures the official references of the
 * delivery orders and arrival notices that had no layout of their own and writes one face per reference.
 *
 * `at`   printed values: 'y|x' -> [name, width, lines printed below it down to y, options]
 * `t`    sentences with values in them. `add` values the sample left empty. `out` sample values with no live source.
 * `end`  bottom of a table including its total row.
 */
import fs from 'node:fs';
import { logicalArabic, readReference } from '../accounts/read-reference.mjs';
import { sanitizeText } from '../accounts/classify.mjs';
import { financeFace } from '../accounts/finance-face.mjs';

const FILES = 'reports/references/files';
const OUT = 'src/features/reports/catalogue/faces';
/** Jasper documents print a plain text footer below the frame. */
const JASPER = { footTop: 808.5, footBottom: 822, keepLines: 1 };
const right = (xr) => ({ a: 'r', xr });
/** The two columns of labelled values: rows of [y, left key, right key]. */
const pairs = (xl, wl, xr, wr, rows) => Object.fromEntries(rows.flatMap(([y, a, b]) => [...(a ? [[`${y}|${xl}`, [a, wl]]] : []), ...(b ? [[`${y}|${xr}`, [b, wr]]] : [])]));
const put = (k, x, y, mw, like, cap = 1) => ({ k, x, y, mw, like, cap });

const USA_LEFT = { '131.5|22': ['consignee', 270, 174], '197.5|22': ['shipper', 270, 240], '264.5|22': ['notify', 270, 307] };
const USA_NOTICE = {
  ...JASPER,
  at: {
    ...USA_LEFT, '132.3|300': ['invoiceNumber', 130], '154.3|300': ['printedBy', 132], '154.3|438': ['companyEmail', 134], '176.3|300': ['master', 132], '176.3|438': ['jobNumber', 132], '197.5|300': ['house', 132], '253.5|300': ['carrier', 132],
    '285.3|300': ['vessel', 132], '285.3|438': ['voyage', 132], '307.3|300': ['pod', 134], '307.3|438': ['eta', 132], '352.3|300': ['pol', 134], '418.3|300': ['loadType', 132], '486.3|300': ['freightText', 132],
  },
  add: [put('invoiceDate', 438, 132.3, 132, '154.3|438'), put('placeOfDelivery', 300, 330, 134, '307.3|300'), put('placeOfReceipt', 438, 352.3, 134, '307.3|438'), put('remarks', 22, 464, 270, '131.5|22', 2)],
  out: ['486.3|438'],
  head: [490, 503], end: 544, rowH: 28, box: 1, cols: 'goods b1 contLines b2 b3', x: [20, 230, 290, 435, 505, 575], sum: { label: 'Total :', h: 13, lx: 230 },
};
const VN_META = (y) => pairs(128.3, 165, 409.4, 165, [[y[0], 'vesselVoyage', 'eta'], [y[1], 'master', 'house']]);

const SPECS = {
  DELIVERY_ORDER_REPORT_FORMAT_3: {
    file: 'fg_delivery_order_format3_rpm_ref_629.pdf', oneRow: 1, ...JASPER,
    at: { '384.9|112': ['pod', 165], '399.3|112': ['eta', 165], '412.9|112': ['containerNos', 165], '427.3|112': ['containerType', 165], '441.3|112': ['house', 165], '454.9|112': ['master', 165], '468.9|112': ['vesselVoyage', 165], '496.9|112': ['carrier', 165], '318.4|22': ['goods', 545] },
    add: [put('shipper', 24, 198, 266, '384.9|112', 5), put('consignee', 304, 198, 266, '384.9|112', 5), put('today', 352, 161, 80, '384.9|112'), put('referenceNo', 338, 274, 74, '384.9|112'), put('jobNumber', 419, 274, 74, '384.9|112')],
    head: [277, 289], end: 309, rowH: 20, box: 1, cols: 'marks b2 weightUnit b21 b18', x: [20, 255, 335, 415, 495, 575],
  },
  DELIVERY_ORDER_REPORT_FORMAT_8: {
    file: 'fg_delivery_order_sea_format8_rpm_ref_940.pdf', ...JASPER,
    at: { '140.6|523': ['today', 50], ...pairs(105, 186, 387, 184, [[189.6, 'house'], [202.6, 'master'], [228.3, 'notifyName'], [241.6, 'consigneeName', 'placeOfDelivery'], [254.3, null, 'pod'], [267.3, 'pol', 'jobNumber'], [280.6, 'vesselVoyage'], [293.3, 'eta'], [306.6, 'loadType']]), '393.6|110': ['marks', 450] },
    add: [put('placeOfReceipt', 105, 254.3, 186, '267.3|105'), put('igmNo', 387, 293.3, 184, '267.3|105')], out: ['215.3|387', '214.3|387'],
    head: [310, 324], end: 382, rowH: 20, top: 1, endRule: 1, cols: 'container containerType sealNo b21 goods b3 b2 b5', x: [22, 105, 168, 227, 291, 414, 471, 525, 574],
  },
  DELIVERY_ORDER_REPORT_FORMAT_9: {
    file: 'fg_delivery_order_format9_rpm_ref_803.pdf', footFields: 1, footTop: 744.5, footBottom: 822, keepLines: 1, noTable: true,
    at: { '147.5|23': ['issuer', 245, 186], '148.5|275': ['shipmentNumber', 145], '208.5|275': ['issuer', 295, 247], '230.5|23': ['consigneeName', 244], '334.5|24': ['pol', 134], '334.5|275': ['master', 146], '334.5|427': ['house', 146], '362.5|427': ['vesselVoyage', 146], '390.5|275': ['pol', 147], '390.5|427': ['etd', 146], '418.5|275': ['pod', 147], '418.5|427': ['eta', 146], '506.5|23': ['contMarks', 125, 660], '506.5|153': ['piecesNumber', 45], '506.5|203': ['goods', 205, 660], '506.5|413': ['weightKgs', 75], '506.5|493': ['volumeCbm', 78], '766.5|193.7': ['freight', 90], '816.5|122': ['printedBy', 175] },
    add: [put('today', 427, 148.5, 146, '148.5|275'), put('referenceNo', 275, 178, 290, '148.5|275'), put('consignee', 23, 262, 244, '148.5|275', 5), put('carrier', 275, 362.5, 147, '148.5|275'), put('remarks', 23, 690, 545, '148.5|275', 5)],
  },
  DELIVERY_ORDER_REPORT_FORMAT_10: {
    file: 'fg_delivery_order_format10_rpm_ref_835.pdf', half: 418, letterBottom: 112, footTop: 414, footBottom: 416, keepLines: 1, noTable: true,
    t: { '117.5|466': '{copyName}', '316.5|52': 'Total charges in {currencyCode}' },
    at: { '146.5|438.6': ['carrier', 105], '164.5|283.3': ['today', 60], '189.5|181.6': ['shipperName', 178, 0, { x: 143 }], '221.5|171.5': ['consigneeName', 178, 0, { x: 143 }], '233.5|278.3': ['consignee1', 366, 0, { x: 143 }], '245.5|237.1': ['consignee2', 366, 0, { x: 143 }], '257.5|310.2': ['consignee3', 366, 0, { x: 143 }], '292.5|413': ['weightNumber', 240, 0, right(447)], '304.5|347': ['commodity', 240, 0, right(447)], '316.5|428.5': ['total', 240, 0, right(447)], '353.5|359.6': ['shipperName', 180, 0, { x: 321 }], '365.5|392.8': ['today', 180, 0, { x: 321 }] },
    out: ['189.5|447.2', '221.5|447.2', '269.5|205.2'],
  },
  DELIVERY_ORDER_REPORT_FORMAT_13: {
    file: 'fg_delivery_order_format13_rpm_ref_886.pdf', footFields: 1, rounded: [[47, 127, 303, 212, 20], [311, 130, 570, 163, 10], [23, 217, 572, 394, 20], [210, 689, 327, 722, 10], [26, 727, 285, 787, 10]], footTop: 684, footBottom: 822, keepLines: 1, noTable: true,
    at: { '139.5|61': ['shipper', 222, 178], '241.6|442': ['pol', 126, 253], '272.5|54': ['house', 86], '272.5|162.2': ['eta', 74], '301.5|30': ['companyName', 238], '330.5|34': ['consignee', 330, 387], '422.5|22': ['packages', 96], '422.5|122': ['goods', 296, 660], '422.5|448.2': ['weightKgs', 70], '712.5|250.5': ['freight', 62], '763.5|32': ['shipperName', 240] },
    add: [put('today', 330, 156, 94, '139.5|61'), put('jobNumber', 432, 156, 126, '139.5|61'), put('carrier', 30, 245, 205, '139.5|61'), put('contSeals', 22, 470, 96, '139.5|61', 20)], out: ['290.5|296'],
  },
  DELIVERY_ORDER_REPORT_FORMAT_14: {
    file: 'fg_delivery_order_format14_rpm_ref_896.pdf', footFields: 1, footTop: 653.5, footBottom: 822, keepLines: 1, noTable: true,
    at: { '251.5|301': ['master', 134], '251.5|439': ['house', 132], '302.5|432': ['eta', 70], '327.5|302': ['carrier', 270], '351.5|302': ['pol', 270], '390.5|300': ['container', 59], '390.5|360': ['containerType', 39], '390.5|400': ['sealNo', 49], '390.5|450': ['weightNumber', 39], '485.9|22': ['contSeals', 116, 648], '504.6|142': ['goods', 176, 648], '476.5|365.9': ['packages', 54, 0, { x: 323, mw: 96 }], '476.5|456.4': ['weightKgs', 76, 0, right(498)], '476.5|534.1': ['volumeCbm', 70, 0, right(573)], '675.5|153.7': ['freight', 110], '694.5|22': ['companyName', 245], '705.5|122': ['printedBy', 145] },
    t: { '745.5|22': 'CARRIER: {carrier}' },
    add: [put('today', 330, 156, 94, '327.5|302'), put('jobNumber', 432, 156, 126, '327.5|302'), put('shipper', 22, 229, 272, '327.5|302', 5), put('consignee', 22, 305, 272, '327.5|302', 5), put('referenceNo', 439, 276.5, 132, '327.5|302'), put('remarks', 78, 768, 490, '327.5|302', 3)],
  },
  DELIVERY_ORDER_REPORT_FORMAT_16: {
    file: 'delivery_order_format16_house_rpm_ref_1133.pdf', oneRow: 1, letterBottom: 82,
    t: { '116.5|208.3': 'DELIVERY ORDER / MBL No - {master}' },
    at: { '152.5|331.1': ['consignee', 435, 177], ...pairs(169.3, 245, 545.8, 225, [[195.3, 'shipmentNumber', 'jobNumber'], [208.8, 'master', 'house'], [222.3, null, 'pol'], [235.8, 'pod', 'placeOfDelivery'], [249.3, 'placeOfDelivery', 'etd'], [262.8, 'eta', 'carrier'], [276.3, 'vesselVoyage', 'loadType'], [289.8, 'freight']]), '460|371.1': ['totalWords', 640, 0, right(674)], '460|727.5': ['total', 90, 0, right(771)], '475.8|19.8': ['collected', 745] },
    add: [put('placeOfReceipt', 169.3, 222.3, 245, '235.8|169.3'), put('remarks', 177, 493.8, 580, '235.8|169.3')], out: ['475.8|177.3', '475.8|249.1'],
    head: [329, 355], end: 444, rowH: 40, box: 1, cols: 'house origin dest parties b1 b3 b2 chargeLines remarks', x: [19, 106, 152, 212, 390, 429, 469, 517, 696, 772], sum: { label: '', h: 14, lx: 0 },
    more: [{ k: 'cargo', head: [295, 310], end: 324, rowH: 14, box: 1, cols: 'container containerType sealNo', x: [19, 158, 223, 320] }],
  },
  DELIVERY_ORDER_REPORT_FORMAT_FCL_VIETNAM: {
    file: 'd.o_fcl_vietnam_rpm_ref_411.pdf', letterBottom: 71,
    t: { '130.4|122.1': 'HẢI QUAN KHU VỰC : {pod}', '141.5|122.1': 'PHÒNG KHAI THÁC : {pod}' },
    at: { '157|504.9': ['jobNumber', 250, 0, { ...right(577.5), pre: 'Job : ' }], '173.6|129': ['consignee', 445, 196], ...VN_META([210.7, 222.8]), '235|128.3': ['containerCountType', 165], '235|409.4': ['loadType', 165] },
    head: [240, 264], end: 323, rowH: 35, box: 1, cols: 'contSeal b24 goods b22 b23', x: [16, 98, 156, 448, 528, 578], sum: { label: 'TỔNG CỘNG', h: 24, lx: 97 },
  },
  DELIVERY_ORDER_REPORT_FORMAT_LCL_VIETNAM_WITHOUT_STAMP: {
    file: 'd.o_lcl_vietnam_without_stamp_rpm_ref_427.pdf', letterBottom: 71,
    t: { '131.5|163.9': 'HẢI QUAN KHU VỰC : {pod}', '142.6|163.9': 'PHÒNG KHAI THÁC : {pod}', '153.7|163.9': 'KHO HÀNG LẺ ({pod})' },
    words: { '246.6|16.4': 'Khối lượng (Measurement)' },
    at: { '168.6|504.9': ['jobNumber', 250, 0, { ...right(577.5), pre: 'Job : ' }], '185.2|163.9': ['consignee', 410, 208], ...VN_META([222.3, 234.5]), '246.6|409.4': ['loadType', 165] },
    add: [put('volumeColon', 126, 246.6, 170, '234.5|128.3')], out: ['257.7|16.4', '246.6|128.3'],
    head: [263, 276], end: 301, rowH: 12.5, box: 1, cols: 'contSeal b21 goods b22 b23', x: [16, 159, 248, 348, 481, 578], sum: { label: 'TỔNG CỘNG', h: 12.7, lx: 158 },
  },
  FG_ARRIVAL_NOTICE: {
    file: 'fg_arrival_notice_rpm_ref_399.pdf', aside: [545, 607, 295], ...JASPER,
    at: { '131.5|22': ['consignee', 270, 174], '132.3|300': ['house', 132], '132.3|438': ['jobNumber', 132], '154.3|300': ['shipmentNumber', 132], '154.3|438': ['jobNumber', 132], '176.3|300': ['master', 132], '220.3|300': ['carrier', 270], '242.3|300': ['vesselVoyage', 270], '264.3|300': ['pol', 134], '286.3|22': ['shipperName', 270], '286.3|300': ['pod', 134], '286.3|438': ['etd', 68], '286.3|511': ['eta', 62], '308.3|22': ['notifyName', 270], '308.3|300': ['placeOfDelivery', 134], '396.3|300': ['loadType', 132], '440.3|316': ['freightText', 118], '563.3|548.5': ['total', 90, 0, right(573)] },
    t: { '440.3|305': '{freightTick}', '562.3|401.6': '*** TOTAL DUE ({currencyCode}) ***' },
    add: [put('placeOfReceipt', 438, 264.3, 134, '264.3|300'), put('remarks', 22, 421, 270, '264.3|300', 2)], out: ['440.3|440', '440.3|451'],
    head: [445, 458], end: 527, rowH: 20, box: 1, cols: 'container containerType sealNo goods b1 b8 b2 b6 b3 b7', x: [20, 80, 140, 190, 305, 348, 391, 451, 491, 540, 575], sum: { label: 'Total :', h: 13, lx: 305 },
    more: [{ k: 'os', head: [530, 542], end: 554, rowH: 12, box: 1, cols: 'description b17', x: [296, 496, 575] }],
  },
  FG_ARRIVAL_NOTICE_FORMAT_2: {
    ...USA_NOTICE, file: 'fg_arrival_notice_format2_rpm_ref_593.pdf', aside: [555, 620, 297], out: [...USA_NOTICE.out, '252.4|438', '260.4|438'],
    // The sample shipment has no charges, so its charges box is empty. It is drawn as in Arrival Notice Format-4.
    ink: { rects: [[298, 545.5, 277, 12, '#f2f2f2'], [298, 569.5, 277, 12, '#f2f2f2']], lines: [[298, 545.5, 575, 545.5], [298, 557.5, 575, 557.5], [298, 569.5, 575, 569.5], [298, 581.5, 575, 581.5], [500, 545.5, 500, 581.5]], runs: [[554, 300, 'Particulars/Charges'], [554, 546, 'Amount'], [566, 300, 'x'], [578, 390, '*** TOTAL DUE ({currencyCode}) ***'], [578, 548, 'total']] },
    at: { ...USA_NOTICE.at, '578|548': ['total', 72, 0, right(573)] }, t: { '578|390': '*** TOTAL DUE ({currencyCode}) ***' },
    more: [{ k: 'os', head: [545.5, 557.5], end: 569.5, rowH: 12, box: 1, cols: 'description b17', x: [298, 500, 575] }],
  },
  FG_ARRIVALNOTICE_WITHOUT_CHG_RPM_REF_633: { ...USA_NOTICE, file: 'fg_arrivalnotice_without_chg_rpm_ref_633.pdf' },
  FG_ARRIVAL_NOTICE_FORMAT_3: {
    file: 'fg_arrival_notice_format3_rpm_ref_893.pdf', aside: [655, 720, 295], ...JASPER, noTable: true,
    at: { '131.8|22': ['shipper', 270, 174], '131.8|300': ['master', 134], '131.8|438': ['house', 134], '153.8|300': ['jobNumber', 134], '197.5|22': ['consignee', 270, 240], '197.5|300': ['vesselVoyage', 134], '218.5|300': ['pol', 198], '218.5|503': ['etd', 70], '240.5|300': ['pod', 198], '240.5|503': ['eta', 70], '263.5|22': ['notify', 270, 306], '284.5|300': ['placeOfDelivery', 198], '430.5|21': ['contMarks', 137, 469], '430.5|161': ['packages', 78], '449.2|241': ['goods', 178, 469], '477.5|370': ['freightText', 100], '487.5|370': ['loadType', 100], '430.5|457': ['weightNumber', 90, 0, right(492)], '430.5|551.6': ['volumeNumber', 70, 0, right(573)] },
    t: { '662.7|300': 'Invoice No : {invoiceNumber}', '662.7|482': 'Due Date : {dueDate}' },
    add: [put('referenceNo', 438, 153.8, 134, '153.8|300'), put('placeOfDelivery', 300, 262.5, 198, '153.8|300'), { ...put('total', 573, 791.7, 74, '153.8|300'), ...right(573) }, put('remarks', 24, 712, 268, '153.8|300', 7)],
    more: [{ k: 'os', head: [665, 677], end: 689, rowH: 12, box: 1, cols: 'description b17', x: [298, 499, 575] }],
  },
  FG_CARGO_ARRIVAL_NOTICE: {
    file: 'fg_cargo_arrival_notice_rpm_ref_233.pdf', ...JASPER, footTop: 810, drop: [[790, 808]],
    at: { '175.5|23': ['shipper', 275, 213], '237.5|23': ['consignee', 275, 275], '302.5|23': ['notify', 275, 340], '368.5|23': ['marks', 270], ...pairs(386, 186, 0, 0, [[166.3, 'master'], [177.8, 'house'], [188.8, 'etdEta'], [200.8, 'vesselVoyage'], [211.8, 'pol'], [222.8, 'pod'], [233.8, 'placeOfDelivery'], [266.8, 'pieces'], [277.8, 'freight'], [300.8, 'shipmentNumber']]), '244.8|386': ['weightNumber', 44], '244.8|432': ['weightUnit', 40], '255.3|386': ['volumeNumber', 44], '535.5|554': ['tax', 62, 0, right(574)], '553.5|300.7': ['totalWords', 460, 0, right(489)], '553.5|549.5': ['total', 80, 0, right(574)] },
    add: [put('commodity', 302, 368.5, 268, '300.8|386'), put('remarks', 66, 569.5, 500, '300.8|386')], out: ['288.8|386'],
    head: [375, 400], end: 449, rowH: 22, box: 1, cols: 'container containerType sealNo goods b1 b8 b2 b3', x: [20, 100, 160, 230, 362, 410, 460, 520, 575], sum: { label: 'Total :', h: 14, lx: 362 },
    more: [
      { k: 'os', head: [454, 478], end: 499, rowH: 21, box: 1, cols: 'description b11 currency b12 b13 b14 b15 taxName b16 b17', x: [20, 165, 190, 230, 270, 320, 375, 420, 460, 510, 575] },
      { k: 'tax', head: [501, 514], end: 527, rowH: 13, box: 1, cols: 'taxLabel b19', x: [460, 510, 575] },
    ],
  },
  FG_PROOF_OF_DELIVERY: {
    file: 'fg_proof_of_delivery_rpm_ref_847.pdf', footTop: 563, footBottom: 575, keepLines: 1, arabic: 1,
    t: { '108.7|301.7': 'PROOF OF DELIVERY / HBL NO - {house}', '556.5|24': 'WAREHOUSE SUPERVISOR SIGN' },
    at: { ...pairs(137, 236, 513, 250, [[120.5, 'client', 'notifyName'], [133.6, 'consigneeName', 'shipperName'], [146.6, null, 'boeNo'], [159.6, 'jobNumber'], [172.6, 'master', 'house'], [185.6, 'etd', 'eta'], [198.6, 'carrier', 'vesselVoyage'], [211.6, 'pol', 'pod'], [224.6, 'placeOfDelivery'], [237.6, 'boeNo']]), '348.6|516': ['consigneeName', 250] },
    add: [put('consigneeName', 137, 146.6, 236, '159.6|137'), put('placeOfDelivery', 513, 224.6, 262, '159.6|137'), put('remarks', 140, 309.6, 640, '159.6|137'), put('referenceNo', 137, 533.5, 220, '159.6|137')],
    head: [242, 267], end: 299, rowH: 32, box: 1, cols: 'container containerType b1 b3 b4 b2 b5 goods remarks', x: [20, 80, 155, 230, 280, 345, 410, 470, 710, 822],
  },
  CARGO_ARRIVAL_NOTICE_SEA_RPM_REF_27: {
    file: 'cargo_arrival_notice_sea_rpm_ref_27.pdf', letterBottom: 64, cutFrom: 747, footOf: 'd.o_lcl_vietnam_without_stamp_rpm_ref_427.pdf',
    t: { '89.5|140.9': 'CARGO ARRIVAL NOTICE / HBL No. - {house}' },
    at: { '116.7|134.3': ['clientBlock', 156, 171], '116.7|415.2': ['shipper', 158, 162], '185.6|134.3': ['consignee', 156, 213], '185.6|415.2': ['notify', 158, 213], ...pairs(128.2, 190, 409.2, 166, [[241.6, 'jobNumber', 'shipmentNumber'], [251.8, 'master', 'house'], [261.9, null, 'pod'], [272.1, 'pol', 'placeOfDelivery'], [282.3, 'placeOfDelivery'], [292.5, 'loadType', 'etd'], [302.6, 'eta', 'carrier'], [312.8, 'vesselVoyage', 'igmNo'], [323, null, 'freight']]), '491.5|557': ['tax', 40, 0, right(577)], '504.5|303.2': ['totalWords', 490, 0, right(514)], '504.5|551.5': ['total', 60, 0, right(577)] },
    add: [put('placeOfReceipt', 128.2, 261.9, 190, '251.8|128.2'), put('remarks', 134, 516.3, 430, '251.8|128.2')], out: ['323|128.2'],
    head: [327, 338], end: 367, rowH: 18, box: 1, cols: 'container containerType goods b1 b3 b4 b2 b5', x: [16, 85, 118, 289, 346, 383, 437, 504, 578],
    more: [
      { k: 'cargo', head: [370.5, 382], end: 393, rowH: 11, box: 1, cols: 'count type', x: [16, 96, 128], once: 1 },
      { k: 'os', head: [396, 416], end: 458, rowH: 20, box: 1, cols: 'description unit b11 currency b12 b13 b14 b15 taxName b16 b17', x: [16, 145, 203, 218, 254, 290, 337, 400, 458, 484, 529, 578], sum: { label: 'TOTAL :', h: 16, lx: 287 } },
      { k: 'tax', head: [462, 473], end: 483.5, rowH: 10.5, box: 1, cols: 'taxLabel b19', x: [477, 532, 578] },
    ],
  },
  FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT_3: {
    file: 'fg_cargo_arrival_notice_sea_format3_rpm_ref_1322.pdf', ...JASPER,
    t: { '115.1|110.6': 'CARGO ARRIVAL NOTICE / HBL NO. - {house}' },
    at: { '143.6|110': ['clientBlock', 205, 177], ...pairs(111, 195, 382, 188, [[228.6, 'jobNumber', 'shipmentNumber'], [241.6, 'master', 'house'], [254.6, null, 'pod'], [267.6, 'pol'], [280.6, 'placeOfDelivery'], [293.6, 'etd', 'eta'], [306.6, null, 'vesselVoyage']]) },
    add: [put('shipper', 382, 143.6, 188, '143.6|110', 4), put('consignee', 111, 184.6, 195, '143.6|110', 4), put('placeOfReceipt', 111, 254.6, 195, '293.6|111'), put('placeOfDelivery', 382, 267.6, 188, '293.6|111'), put('loadType', 382, 280.6, 188, '293.6|111'), put('freight', 111, 306.6, 195, '293.6|111'), put('remarks', 112, 387.6, 455, '293.6|111')],
    head: [318, 331], end: 344, rowH: 13, box: 1, cols: 'container containerType goods b1 b3 b2', x: [20, 100, 170, 370, 440, 515, 575],
  },
  MAWB_ORIGINAL_PREPRINTED_KC_REPORT_FORMAT: {
    // Printed on carrier stationery: the page holds the values only.
    file: 'mawb-original-preprinted-kc-report-format.pdf', noTable: true, fixed: 1, noLetter: true, keepLines: 1, footTop: 922, footBottom: 923,
    t: { '328.3|309': '{currencyCode}' },
    at: { '63.2|54': ['mawb', 200], '63.2|476': ['mawb', 200], '89.3|53': ['shipper', 300, 126], '161.3|56': ['consignee', 300, 174], '235.5|56': ['companyName', 232], '236.4|488': ['freightText', 200], '306.5|54': ['pol', 240], '328.3|89': ['carrier', 210], '328.3|350.8': ['ppcc', 20], '328.3|379.8': ['ppcc', 20], '328.3|440.3': ['declaredCarriage', 75], '328.3|521': ['declaredCustoms', 120], '356.2|52': ['pod', 110], '356.2|205': ['flightDate', 112], '356.2|322': ['insurance', 80], '380.3|52': ['handling', 560], '403|52': ['totalPackages', 400], '453.3|56.7': ['piecesNumber', 30], '453.3|130': ['weightLetter', 20], '453.3|182.1': ['chargeableNumber', 60, 0, right(221)], '453.3|411': ['goods', 270], '502.3|52': ['marks', 240], '586.7|56.7': ['piecesNumber', 30], '729.7|350.3': ['companyName', 300], '777.7|271.8': ['executedOn', 100], '777.7|381.5': ['executedAt', 90], '777.7|476': ['printedBy', 200], '809.2|458': ['mawb', 200] },
    add: [{ ...put('weightNumber', 85, 453.3, 48, '453.3|130'), ...right(121) }, { ...put('weightNumber', 85, 586.7, 48, '453.3|130'), ...right(121) }],
    out: ['328.3|52', '453.3|322.5', '626|95.8', '761|95.8'],
  },
  // Fresa lists this air waybill under the name of the house record list.
  JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1: {
    file: 'mawb-draft-report-format-1.pdf', noTable: true, fixed: 1, noLetter: true, keepLines: 1, footTop: 843, footBottom: 844,
    t: { '322.5|304.5': '{currencyCode}' },
    at: {
      '16.9|13': ['mawb', 200], '16.9|513.1': ['mawb', 200, 0, right(584)], '43.5|13': ['shipper', 272, 66], '143.5|13': ['consignee', 272, 155], '58.7|345': ['carrier', 230], '227.5|13': ['companyName', 272], '289.7|440': ['freightText', 130], '297.5|13': ['pol', 272],
      '321.5|40': ['carrier', 125], '320.8|331.8': ['ppcc', 12], '320.8|368.8': ['ppcc', 14], '322.3|442.7': ['declaredCarriage', 60], '322.3|517.9': ['declaredCustoms', 62], '344.5|12': ['pod', 152], '345.8|181.1': ['flightDate', 108], '346.2|328.8': ['insurance', 46],
      '370.5|12': ['handling', 565], '392|12': ['totalPackages', 400], '441.5|30.3': ['piecesNumber', 32], '441.5|89.9': ['weightNumber', 56, 0, right(121)], '441.5|124': ['weightLetter', 8], '441.5|198.9': ['chargeableNumber', 38, 0, right(230)], '436.5|363': ['goods', 216], '471.5|16': ['marks', 46],
      '597.2|30.3': ['piecesNumber', 32], '597.2|88.9': ['weightNumber', 56, 0, right(120)], '722.8|345.8': ['companyName', 230], '754.5|222': ['carrier', 340], '778.1|272.1': ['executedOn', 80], '778.1|360.8': ['executedAt', 62], '778.1|492.2': ['printedBy', 88, 0, { x: 430, mw: 150 }], '806.7|521.8': ['mawb', 200, 0, right(583)],
    },
    out: ['323.1|16.8', '441.5|138', '441.6|338.4', '598.2|340.4', '629.1|65.9', '768.1|65.9'],
    lims: { shipper: 118, consignee: 203, handling: 383, goods: 602, marks: 585, companyName: 252 },
  },
};
/** House air waybills. `raw` values: [name, x, y, width, lowest y, options]; the sample value at that place is dropped. */
const HAWB_CARGO = (x) => [['piecesNumber', 37.5 + x, 441.55, 48, 445, { a: 'c' }], ['weightNumber', 121 + x, 441.55, 54, 445, { a: 'r' }], ['weightLetter', 124, 441.55, 9, 445], ['chargeableNumber', 230, 441.55, 34, 445, { a: 'r' }], ['zeroTotal', 354, 441.55, 60, 445, { a: 'r' }], ['cartons', 16 + x, 471.55, 46, 585], ['piecesNumber', 37.5 + x, 597.19, 48, 601, { a: 'c' }], ['weightNumber', 120 + x, 597.19, 54, 601, { a: 'r' }], ['zeroTotal', 355 + x, 598.19, 60, 602, { a: 'r' }]];
const HAWB_ROUTE = (x) => [['pol', 13 + x, 297.55, 270, 301], ['firstCarrier', 40, 321.48, 60, 325, { s: 7 }], ['toCode', 24 + x, 323, 25, 326, { a: 'c', s: 7 }], ['currencyCode', 309 + x, 322.48, 30, 326, { a: 'c', s: 7 }], ['ppMark', 353.5 + x, 320.79, 16, 324, { a: 'c', s: 7 }], ['ccMark', 371.5 + x, 320.79, 16, 324, { a: 'c', s: 7 }], ['ppMark', 390.5 + x, 320.79, 18, 324, { a: 'c', s: 7 }], ['ccMark', 410.5 + x, 320.79, 18, 324, { a: 'c', s: 7 }], ['declaredCarriage', 467.5, 322.48, 90, 326, { a: 'c', s: 7 }], ['declaredCustoms', 549.5, 322.48, 66, 326, { a: 'c', s: 7 }], ['pod', 12, 344.55, 154, 348], ['flightDate', 230 + x, 346, 116, 349, { a: 'c' }], ['insurance', 334.5, 346, 78, 349, { a: 'c' }], ['handling', 12, 370.55, 565, 386], ['totalPackages', 12, 391.99, 400, 396]];
const HAWB_FOOT = (x) => [['zeroPrepaid', 73 + x, 629.1, 70, 631, { a: 'c', s: 7 }], ['zeroCollect', 187, 629.1, 50, 631, { a: 'c', s: 7 }], ['zeroPrepaid', 73 + x, 768.1, 70, 770, { a: 'c', s: 7 }], ['zeroCollect', 167, 768.1, 70, 770, { a: 'c', s: 7 }], ['companyName', 401.5 + x, 722.83, 340, 727, { a: 'c' }], ['executedOn', 289 + x, 778.1, 86, 780.5, { a: 'c', s: 7 }], ['executedAt', 376 + x, 778.1, 84, 780.5, { a: 'c', s: 7 }]];
const HAWB = { noTable: true, fixed: 1, noLetter: true, keepLines: 1, footTop: 843, footBottom: 844 };
SPECS.HAWB_DRAFT_REPORT_FORMAT = {
  ...HAWB, file: 'hawb-draft-report-format.pdf', at: {}, dash: [[219, 583, 728], [221, 583, 781]],
  t: { '216.55|13': "Issuing Carrier's Agent Name and city" },
  raw: [['awbStrip', 13, 16.89, 240, 20, { s: 11, b: 1 }], ['mawb', 584, 16.89, 200, 20, { a: 'r', s: 11, b: 1 }], ['shipper', 13, 43.55, 272, 119], ['consignee', 13, 143.55, 272, 204], ['carrier', 345, 58.69, 232, 100, { s: 10 }], ['companyName', 13, 227.55, 272, 252], ['freightText', 440, 289.69, 138, 300], ...HAWB_ROUTE(0), ...HAWB_CARGO(0), ['goods', 363, 436.48, 216, 602, { s: 7 }], ...HAWB_FOOT(0), ['carrier', 222, 754.55, 350, 765], ['printedBy', 500, 778.1, 150, 780.5, { a: 'c', s: 7 }], ['mawbDigits', 583, 806.69, 200, 810, { a: 'r', s: 10 }]],
};
SPECS.HAWB_DRAFT_REPORT_FORMAT_1 = {
  ...HAWB, file: 'hawb-draft-report-format-1.pdf', footTop: 840, footBottom: 841, at: {}, barcode: 1, dash: [[229, 573, 738], [231, 573, 791]], logoBox: [432, 47, 84.93, 41],
  raw: [
    ['mawbLabel', 23, 26.55, 330, 30, { s: 11, b: 1 }], ['houseLabel', 573, 43.05, 180, 47, { a: 'r', s: 11, b: 1 }], ['shipper', 23, 52.49, 252, 128, { s: 9 }], ['companyName', 282, 97.16, 288, 117, { s: 11 }], ['consignee', 23, 152.49, 252, 214, { s: 9 }],
    ['jobLabel', 285, 163.4, 285, 167, { s: 9 }], ['mawbLabel', 285, 174.4, 285, 178, { s: 9 }], ['houseLabel', 285, 185.4, 285, 188, { s: 9 }], ['agentLabel', 284, 195.66, 286, 198.5], ['phoneLabel', 317, 204.72, 252, 208], ['notify', 23, 236.49, 252, 283, { s: 9 }],
    ['pol', 23, 306.49, 252, 311, { s: 9 }], ['toCode', 32, 329.3, 21, 333, { a: 'c', b: 1 }], ['firstCarrier', 46, 330.34, 74, 334, { s: 9 }], ['currencyCode', 297.5, 331.66, 30, 335, { a: 'c' }], ['ppMark', 323.5, 332.66, 16, 335, { a: 'c', s: 10 }], ['ccMark', 341.5, 332.66, 16, 335, { a: 'c', s: 10 }], ['ppMark', 360.5, 332.66, 18, 335, { a: 'c', s: 10 }], ['ccMark', 380.5, 332.66, 18, 335, { a: 'c', s: 10 }],
    ['declaredCarriage', 440, 331.66, 96, 335, { a: 'c', s: 9 }], ['declaredCustoms', 532, 331.66, 80, 335, { a: 'c', s: 9 }], ['pod', 22, 353.49, 154, 358, { s: 9 }], ['flightDate', 229.5, 355.3, 98, 359, { a: 'c', s: 9 }], ['insurance', 322, 355.3, 78, 359, { a: 'c', s: 9 }], ['freightText', 390, 378.4, 180, 384, { s: 9 }], ['handling', 22, 379.49, 350, 392, { s: 9 }], ['totalPackages', 22, 399.88, 400, 405, { s: 9 }],
    ['goods', 353, 442.49, 216, 605, { s: 9 }], ['piecesNumber', 50, 458.3, 54, 462, { a: 'c', s: 9 }], ['weightNumber', 142.7, 458.3, 60, 462, { a: 'r', s: 9 }], ['weightLetter', 149, 458.3, 10, 462, { s: 9 }], ['chargeableNumber', 219.6, 458.3, 56, 462, { a: 'r', s: 9 }], ['arranged', 281.49, 458.3, 66, 462, { s: 9 }], ['cartons', 26, 477.49, 52, 595, { s: 9 }], ['piecesNumber', 50.5, 603.49, 54, 607, { a: 'c', s: 9 }], ['weightNumber', 142.7, 603.49, 60, 607, { a: 'r', s: 9 }],
    ['arrangedPrepaid', 76, 638.6, 90, 643, { a: 'c' }], ['arrangedCollect', 176, 638.6, 90, 643, { a: 'c' }], ['arrangedPrepaid', 73.7, 781.6, 90, 785, { a: 'c' }], ['arrangedCollect', 176, 781.6, 90, 785, { a: 'c' }], ['carrier', 232, 773.3, 335, 777, { b: 1 }],
    ['executedOn', 281, 787.3, 90, 790, { a: 'c', s: 9 }], ['executedAt', 363.7, 787.3, 72, 790, { a: 'c', s: 9 }], ['printedBy', 420, 787.3, 150, 790, { s: 9 }], ['houseLabel', 392, 812.05, 180, 815.5, { s: 11, b: 1 }],
  ],
};
SPECS.HAWB_DRAFT_REPORT_FORMAT_2 = {
  ...HAWB, file: 'hawb-draft-report-format-2.pdf', at: {}, dash: [[218, 585, 784]], diagonal: [[237, 425, 285, 405]], logoBox: [387, 21, 80.79, 39], out: ['95.35|426.84', '455.24|365'],
  t: { '216.55|12': "Issuing Carrier's Agent Name and city" },
  raw: [
    ['houseLabel', 408.55, 15.09, 172, 18.5, { s: 9, b: 1 }], ['shipper', 12, 43.55, 273, 119], ['companyName', 437.5, 72.83, 285, 76, { a: 'c', s: 12 }], ['issuerPlace', 437.5, 84.63, 285, 107, { a: 'c' }], ['consignee', 12, 143.55, 273, 204], ['companyName', 12, 227.55, 272, 252], ['freightText', 447, 274.69, 130, 278], ['mawbDigits', 389, 294.09, 190, 298, { s: 9 }],
    ...HAWB_ROUTE(-1), ...HAWB_CARGO(-1), ['goodsDims', 365, 436.48, 214, 602, { s: 7 }], ...HAWB_FOOT(-1), ['companyName', 503.5, 778.1, 150, 781, { a: 'c', s: 6 }], ['houseLabel', 407.55, 807.09, 172, 810.5, { s: 9, b: 1 }],
  ],
};
const SAMPLE = /fresa|\bC(EXP|S[FI]I?|AE)\d|4G |CMA CGM|CHENNAI|MUMBAI|JEBEL|\bRAM\b|\bINR\b|\bUSD\b|DUBAI|MAEU|MBLCOPY|PLMAA|\d{2}-[A-Z]{3}-\d{2}|\d,\d{3}|24\.0+|sharjah|EVERGREEN|KRYPTON|DART|hapag|PALESTAR|CÁT LÁI|SBILL|\b(PREPAID|DRAFT)$/i;
const HAWB_VALUE = /^(176|EK9876|AL NASER|BABU|144\/78B|30 AL|NEELANKARAI|SIGNAL, NEEL|AL NABHA|ROUND ABOUT|EMIRATES$|FRESA|CHENNAI|MUMBAI|INR$|N\.?V\.?D|N\.C\.V|AS PER INV|AS ARRANGED|PP$|DXB$|NIL$|DUBAI|CTN|TOTAL : \(|FREIGHT PREPAID|STC:|100$|100 |1,250|0\.00|K$|S$|RAM$|18-FEB|HAWB NO|MAWB NO|JOB NO|AGENT:|PHONE:)/;
const at = (r, key) => { const [y, x] = key.split('|').map(Number); return Math.abs(r.y - y) < 1.1 && Math.abs(r.x - x) < 1.1; };

function reference(s) {
  const p = readReference(`${FILES}/${s.file}`, 0);
  if (s.half) {
    p.runs = p.runs.filter((r) => r.y < s.half); p.rects = p.rects.filter((r) => r.y < s.half);
    p.lines = p.lines.filter((l) => Math.min(l.y1, l.y2) < s.half - 0.5).map((l) => ({ ...l, y1: Math.min(l.y1, l.y2), y2: Math.min(s.half - 3, Math.max(l.y1, l.y2)) }));
  }
  if (s.footOf) {
    const q = readReference(`${FILES}/${s.footOf}`, 0);
    p.lines = p.lines.map((l) => ({ ...l, y2: Math.min(l.y2, 781) }));
    p.runs = p.runs.filter((r) => r.y < s.cutFrom);
    p.runs.push(...q.runs.filter((r) => r.y > 785)); p.rects.push(...q.rects.filter((r) => r.y > 775)); p.lines.push(...q.lines.filter((l) => Math.min(l.y1, l.y2) > 779));
  }
  // Rounded boxes: the reader returns the straight sides only.
  for (const [x0, y0, x1, y1, q] of s.rounded ?? []) for (const [cx, cy, from] of [[x0 + q, y0 + q, 180], [x1 - q, y0 + q, 270], [x1 - q, y1 - q, 0], [x0 + q, y1 - q, 90]]) for (let i = 0; i < 6; i += 1) {
    const [a, b] = [i, i + 1].map((n) => ((from + n * 15) * Math.PI) / 180).map((n) => [cx + q * Math.cos(n), cy + q * Math.sin(n)]).sort((m, n) => m[1] - n[1]);
    p.lines.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], w: 0.5, c: '#000000' });
  }
  for (const [y, x, t] of s.ink?.runs ?? []) p.runs.push({ x, y, s: 7.5, b: 0, c: '#000000', words: [{ t, x, e: x + t.length * 3.6 }] });
  for (const [x, y, w, h, c] of s.ink?.rects ?? []) p.rects.push({ x, y, w, h, c });
  for (const [x1, y1, x2, y2] of s.ink?.lines ?? []) p.lines.push({ x1, y1, x2, y2, w: 0.5, c: '#000000' });
  if (s.arabic) for (const r of p.runs) {
    const t = r.words.map((w) => w.t).join(' ');
    if (/[\u0600-\u06FF\uFB50-\uFEFF]/.test(t)) r.words = [{ t: logicalArabic(t), x: r.x, e: r.words.at(-1).e }];
  }
  for (const [k, t] of Object.entries(s.words ?? {})) for (const r of p.runs) if (at(r, k)) r.words = [{ t, x: r.x, e: r.x + t.length * r.s * 0.45 }];
  // Some samples print the user's e-mail in capitals; the shared clean-up reads it in small letters.
  for (const r of p.runs) for (const w of r.words) if (/@FRESA/.test(w.t)) w.t = w.t.toLowerCase();
  p.runs = p.runs.filter((r) => !(s.out ?? []).some((k) => at(r, k)));
  // House air waybills: every sample value is taken off, the live ones are placed by `raw`.
  if (s.raw) p.runs = p.runs.filter((r) => !HAWB_VALUE.test(r.words.map((w) => w.t).join(' ')));
  if (s.barcode) { const bars = p.rects.filter((q) => q.w < 4 && q.y < 30); const x = Math.min(...bars.map((q) => q.x)); p.barcode = { x, y: bars[0].y, w: Math.max(...bars.map((q) => q.x + q.w)) - x, h: bars[0].h }; p.rects = p.rects.filter((q) => !bars.includes(q)); p.lines = p.lines.filter((l) => !(l.x1 === l.x2 && Math.abs(l.y1 - p.barcode.y) < 1 && Math.abs(l.y2 - p.barcode.y - p.barcode.h) < 1)); }
  for (const [x1, y1, x2, y2] of s.diagonal ?? []) p.lines.push({ x1, y1, x2, y2, w: 0.5, c: '#000000' });
  // Dashed rules.
  for (const [x1, x2, y] of s.dash ?? []) {
    const n = p.lines.findIndex((l) => l.y1 === l.y2 && Math.abs(l.y1 - y) < 1 && Math.abs(l.x1 - x1) < 3 && Math.abs(l.x2 - x2) < 3);
    const [solid] = n < 0 ? [{ y1: y, w: 0.5, c: '#000000' }] : p.lines.splice(n, 1);
    for (let x = x1; x < x2; x += 5) p.lines.push({ x1: x, y1: solid.y1, x2: Math.min(x + 3, x2), y2: solid.y1, w: solid.w, c: solid.c });
  }
  return p;
}

fs.mkdirSync(OUT, { recursive: true });
let bad = 0;
for (const [code, s] of Object.entries(SPECS)) {
  if (process.argv[2] && process.argv[2] !== code) continue;
  try {
    const ref = reference(s);
    const f = Object.fromEntries(Object.entries(s.t || {}).map(([k, t]) => [k, { t, ...(+k.split('|')[0] < 130 && +k.split('|')[1] > 105 ? { a: 'c' } : {}) }]));
    for (const [k, [name, mw, to, more]] of Object.entries(s.at)) {
      const [y, x] = k.split('|').map(Number);
      const own = ref.runs.find((r) => at(r, k)); const size = own?.s ?? 8;
      const under = to ? ref.runs.filter((r) => r.y > y + 2 && r.y <= to && Math.abs(r.x - x) < 5) : [];
      ref.runs = ref.runs.filter((r) => !under.includes(r));
      const rows = 1 + new Set(under.map((r) => Math.round(r.y))).size;
      f[k] = { k: name, mw, ...more, n: rows, ...(to ? { cap: Math.max(rows, Math.floor((to - y) / (size * 1.15)) + 1) } : {}) };
      if (more?.x && own) { const d = more.x - own.x; own.x += d; own.words.forEach((w) => { w.x += d; w.e += d; }); f[`${y}|${more.x}`] = f[k]; delete f[k]; }
    }
    const { face, unmatched } = financeFace(ref, code, { drop: [], ...s, f });
    delete face.finance;
    if (s.footFields) face.footFields = 1;
    if (s.oneRow) face.tables.find((x) => x.k === 'charges').once = 1;
    if (face.tables.some((x) => x.k === 'os')) face.longTail = 1;
    for (const m of s.more ?? []) if (m.once) face.tables.find((x) => x.k === m.k).once = 1;
    // Sentences printed beside a table that does not fill the page width.
    for (const x of face.tables) for (const r of ref.runs) if (r.y > x.hTop && r.y < x.bot && (r.words.at(-1).e < x.x0 - 1 || r.x > x.x1 + 1)) {
      const t = sanitizeText(r.words.map((w) => w.t).join(' '));
      if (!Object.keys(f).some((k) => at(r, k)) && !face.texts.some((q) => q.t === t && Math.abs(q.y - r.y) < 1)) face.texts.push({ t, x: r.x, y: r.y, w: Math.round((r.words.at(-1).e - r.x) * 10) / 10, s: r.s, ...(r.b ? { b: 1 } : {}), c: r.c });
    }
    for (const x of face.tables) for (const h of [...x.head, ...x.cols]) for (const q of ['t', 'h']) if (h[q]) h[q] = h[q].replace(/\((USD|AED|INR)\)/, '({currencyCode})');
    // Terms printed beside the charges stay together when the charges need more lines.
    if (s.aside) { const own = [...face.texts, ...face.fields].filter((q) => q.y > s.aside[0] && q.y < s.aside[1] && q.x < s.aside[2]); const lead = Math.min(...own.map((q) => q.y)); own.forEach((q) => { q.lead = lead; q.mw ??= s.aside[2] - q.x; }); }
    // Printed onto stationery: nothing may move.
    if (s.fixed) face.fields.forEach((q) => { q.cap = 99; q.lim = 9999; });
    // A value longer than its box is set smaller; the rest goes to the attached list.
    for (const q of face.fields) if (s.lims?.[q.k] && s.lims[q.k] > q.y) { q.lim = s.lims[q.k]; q.fit = 1; }
    if (s.raw) {
      face.fields = s.raw.map(([k, x, y, mw, lim, more]) => ({ k, x, y, mw, s: 8, c: '#000000', a: 'l', n: 1, lh: Math.round((more?.s ?? 8) * 1.3 * 10) / 10, cap: 99, lim, fit: 1, ...more }));
      const [x, y, w, h] = s.logoBox ?? [];
      face.logo = s.logoBox ? { x, y, w, h, a: 'c' } : null;
      if (ref.barcode) face.barcode = ref.barcode;
    }
    const leaks = [...face.texts, ...face.tables.flatMap((x) => x.head)].filter((x) => SAMPLE.test(x.t) && !/^(Total )?Prepaid$/.test(x.t)).map((x) => `${x.y}|${x.x}|${x.t}`);
    const ok = !unmatched.length && !leaks.length;
    if (ok) fs.writeFileSync(`${OUT}/${code}.json`, `${JSON.stringify(face)}\n`); else bad += 1;
    console.log(ok ? 'ok  ' : 'FAIL', code, unmatched.length ? `not found ${unmatched}` : '', leaks.length ? `sample ${leaks.join(' ; ')}` : '', `letter ${face.letterBottom} foot ${JSON.stringify(face.foot)} logo ${face.logo ? 1 : 0}${face.letter ? 'L' : ''}`);
  } catch (e) { bad += 1; console.log('FAIL', code, e.message); }
}
process.exit(bad ? 1 : 0);
