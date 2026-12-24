/** node tools/reports/my-reports/build-forms.mjs [code] : measures the My Reports references that are PDF forms and writes their layouts. */
import fs from 'node:fs';
import { readReference } from '../accounts/read-reference.mjs';
import { financeFace } from '../accounts/finance-face.mjs';

const OUT = 'src/features/reports/myReports/forms';
const FOOT = [[-1, 24], [814, 843]];
/** `at` lists the printed values: 'y|x' -> [name, width, lines printed below it down to y]. `t` lists sentences with values in them. */
const LOAD_PLAN = {
  file: 'container-load-plan-report format.pdf', drop: [], title: [96, 339, 'CONTAINER LOAD PLAN'],
  at: { '112.3|102': ['mblNoDate', 172], '124.3|102': ['vesselVoyage', 172], '136.3|102': ['carrier', 172], '150.3|102': ['ppcc', 172], '112.3|360': ['jobNo', 190], '125.3|360': ['jobDate', 190], '137.3|360': ['etd', 190], '150.3|360': ['eta', 190], '112.3|648': ['porName', 170], '124.3|648': ['polName', 170], '136.3|648': ['podName', 170], '148.3|648': ['pofName', 170] },
  t: { '571.9|22': 'Printed By : {printedBy}' },
  head: [155, 169], end: 482, rowH: 14, rule: 1, top: 1, cols: 'bl origin dest shipper consignee commodity marks b1 b2 b3 remarks', x: [20, 86, 118, 148.5, 291.5, 433.5, 534, 606, 656, 705, 750, 822], cut: [483, 560],
  sum: { label: 'Total :', h: 17, lx: 606 }, footTop: 564, footBottom: 575,
};
const SPECS = {
  BOOKING_CONFIRMATION_REPORT_FORMAT_1_BOOKING_CONFIRMATION: {
    letterBottom: 63.5,
    t: { '86.8|131': 'BOOKING CONFIRMATION - Shipment No - {shipmentNo}' },
    at: { '113.8|158': ['soNo', 400], '128.4|158': ['agentName', 400], '143.2|158': ['shipperName', 400], '157.8|158': ['consigneeName', 400], '172.6|158': ['notifyName', 400], '201.7|158': ['commodityBlock', 400, 219], '233.3|158': ['porName', 400], '248|159': ['polName', 400], '262.7|159': ['pofName', 400], '277.4|158': ['podName', 400], '291.8|158': ['freightHbl', 400], '306.8|158': ['freightMbl', 400], '321.8|158': ['terms', 400], '336.2|159': ['bookingDate', 400], '350.9|158': ['carrier', 400], '365.6|158': ['vesselVoyage', 400], '380.3|158': ['etdPort', 400], '395|159': ['etaPort', 400] },
    add: [{ k: 'poNo', x: 158, y: 187.2, like: '172.6|158', mw: 400 }],
    head: [435.3, 454.8], end: 474.9, rowH: 20, box: 1, cols: 'container type ready description b1 b2 b3', x: [13, 69, 90, 148, 470, 501, 546, 577],
  },
  BOOKING_CONFIRMATION_REPORT_FORMAT_2_BOOKING_CONFIRMATION: {
    letterBottom: 64,
    t: { '89.5|133': 'BOOKING CONFIRMATION - Shipment No - {shipmentNo}' },
    at: { '116.7|134': ['shipper', 165, 153], '116.7|415': ['consignee', 160, 153], '167.6|134': ['originAgent', 165, 222], '167.6|415': ['agent', 160, 222], '236|128': ['shipmentNoDate', 180], '236|409': ['jobNoDate', 165], '246.1|128': ['mblDateNo', 180], '246.1|409': ['hbl', 165], '256.3|128': ['porName', 180], '256.3|409': ['polName', 165], '266.5|128': ['podName', 180], '266.5|409': ['pofName', 165], '276.7|128': ['deliveryName', 180], '276.7|409': ['etd', 165], '286.8|128': ['carrier', 180], '286.8|409': ['eta', 165], '297|128': ['voyageVessel', 180], '297|409': ['service', 165], '307.2|128': ['ppcc', 180] },
    head: [343.1, 362.9], end: 382.6, rowH: 19.7, box: 1, cols: 'container type description b1 b2 b3 b4 b5', x: [16, 55, 75, 384, 428, 473, 502, 545, 578],
  },
  CONTAINER_LOAD_PLAN_REPORT_20FORMAT: LOAD_PLAN,
  CONTAINER_LOAD_PLAN_REPORT_FORMAT: LOAD_PLAN,
  CONTAINER_OUTTURN_REPORT_FORMAT: {
    drop: [],
    at: { '111.3|117': ['mblNoDate', 175], '123.3|117': ['vesselVoyage', 175], '135.3|117': ['carrier', 175], '147.3|117': ['unpackDate', 175], '109.3|373': ['jobNo', 180], '121.3|373': ['jobDate', 180], '136.3|373': ['etd', 180], '148.3|373': ['eta', 180], '111.3|648': ['porName', 170], '123.3|648': ['polName', 170], '135.3|648': ['podName', 170], '147.3|648': ['pofName', 170], '165.4|22': ['containerTitle', 322, 0, { pre: 'Container No. : ' }], '165.4|590': ['sealNo', 228, 0, { pre: 'Seal No. : ' }] },
    t: { '164.4|411': ': {clerk}' },
    head: [170.5, 193.5], end: 435, rowH: 14, rule: 1, top: 1, cols: 'bl commodity marks b1 b2 b3 b4 b5 b6 remarks', x: [20, 139.5, 308, 450, 494, 543, 588, 628, 679, 730, 822],
    cut: [436, 562], sum: { label: 'Total :', h: 17, lx: 446 }, footTop: 564, footBottom: 575,
  },
  CONTAINER_UNLOAD_PLAN_REPORT_FORMAT: {
    drop: [],
    at: { '126.3|117': ['jobNoDate', 168], '138.3|117': ['vesselVoyage', 168], '150.3|117': ['polName', 168], '162.3|117': ['etd', 168], '174.3|117': ['containerNos', 168], '126.3|387': ['mblNoDate', 184], '138.3|387': ['carrier', 184], '150.3|387': ['podName', 184], '162.3|387': ['eta', 184], '174.3|387': ['containerType', 184] },
    head: [178, 191], end: 582.5, rowH: 14, rule: 1, top: 1, cols: 'bl consignee b1 b2 b3', x: [20, 129, 418, 454, 516, 575], cut: [583, 810],
    sum: { label: 'Total :', h: 15.5, lx: 381 }, footTop: 809, footBottom: 822, keepLines: 1,
  },
  DAILY_STATUS_REPORT_FORMAT_1: {
    outer: [36.7, 750.3, 39.1, 284], letterBottom: 124,
    drop: [[-1, 24]], at: { '190.6|154': ['client', 560] }, tail: [1, 0, 60],
    head: [198.1, 222.8], end: 282.2, rowH: 59, box: 1, cols: 'shipper consignee job department vessel etd eta final mbl pol pod marks remarks', x: [37, 118, 185, 248, 303, 352, 379, 405, 465, 563, 615, 668, 706, 750], cut: [283, 612],
  },
  DAILY_STATUS_REPORT_FORMAT_2: {
    letterBottom: 124,
    drop: [[-1, 24], [580, 612]], at: { '190.6|154': ['client', 560] },
    head: [198.1, 234.2], end: 522.6, rowH: 48, box: 1, cols: 'hbl ref shipper consignee pol pod mode b1 b2 b3 b4 b5 etd eta remarks', x: [37, 137, 168, 258, 337, 402, 476, 511, 527, 545, 566, 619, 655, 682, 708, 752],
  },
  FREIGHT_MANIFEST_FOR_GROUPAGE_IMPORTS_LCL_REPORT_20FORMAT: {
    footFree: 1, frame: 480, letterBottom: 106, file: 'freight-manifest-for-groupage-imports-lcl-report format.pdf',
    drop: [[-1, 24]], t: { '143.5|240': 'FREIGHT MANIFEST / MBL No - {mbl}' }, tail: [2, 0, 80],
    at: { '181|177': ['consignee', 220, 210], '181|554': ['originAgent', 210, 210], '224.5|177': ['agent', 220, 274], '292.8|169': ['jobNoDate', 275], '292.8|545': ['mblNoDate', 220], '306.3|169': ['hblNoDate', 275], '306.3|545': ['porName', 220], '319.8|169': ['polName', 275], '319.8|545': ['podName', 220], '333.3|169': ['pofName', 275], '333.3|545': ['deliveryName', 220], '346.8|169': ['etd', 275], '346.8|545': ['eta', 220], '360.3|169': ['carrier', 275], '360.3|545': ['vesselVoyage', 220], '373.8|169': ['service', 275], '373.8|545': ['ppcc', 220], '503.3|393.6': ['totalWords', 480, 0, { a: 'r', xr: 655 }], '503.3|727.5': ['total', 85, 0, { a: 'r', xr: 769 }] },
    add: [{ k: 'remarks', x: 177, y: 520.5, like: '373.8|545', mw: 580 }],
    head: [417.6, 443.9], end: 474, rowH: 30, box: 1, cols: 'bl origin dest parties b1 b2 b3 fees remarks', x: [19, 111, 154, 209, 402, 436, 475, 525, 679, 772], sum: { label: '', h: 14, lx: 0 }, cut: [475, 612],
    more: [{ k: 'cargo', head: [380.9, 395.1], end: 409.4, rowH: 14.3, box: 1, cols: 'container type seal', x: [19, 129, 244, 319] }],
  },
  JOB_CARD_REPORT_FORMAT: {
    noFill: [500, 502, '#eaeaea'], sumSize: 11.31,
    letterBottom: 64,
    t: { '89.5|203': 'JOB CARD / JOB NO - {jobNo}' },
    at: { '116.7|134': ['client', 165, 144], '116.7|415': ['shipper', 160, 144], '158.5|134': ['consignee', 165, 213], '158.5|415': ['forwarder', 160, 213], '226.9|128': ['jobNoDate', 180], '226.9|409': ['mblNoDate', 165], '237.1|128': ['hblNoDate', 180], '237.1|409': ['porName', 165], '247.3|128': ['polName', 180], '247.3|409': ['podName', 165], '257.4|128': ['pofName', 180], '257.4|409': ['deliveryName', 165], '267.6|128': ['etd', 180], '267.6|409': ['eta', 165], '277.8|128': ['carrier', 180], '277.8|409': ['vesselVoyage', 165], '288|128': ['service', 180], '288|409': ['ppcc', 165], '298.1|128': ['salesperson', 180], '545.7|134': ['remarks', 430] },
    add: [{ k: 'internalRemarks', x: 134, y: 557.6, like: '545.7|134', mw: 430 }],
    head: [394, 422.8], end: 482.1, rowH: 19.7, box: 1, cols: 'charge unit cur b1 b2 b3 cur2 b4 b5 b6 updatedBy updatedOn', x: [16, 90, 157, 193, 228, 264, 297, 334, 369, 406, 441, 544, 578],
    more: [
      { k: 'cargo', head: [302.4, 313.1], end: 323.9, rowH: 10.8, box: 1, cols: 'container type description b1 b2 b3 b4 b5', x: [16, 89, 124, 274, 326, 398, 439, 518, 578] },
      { k: 'tax', head: [327.8, 338.6], end: 385.5, rowH: 10.7, box: 1, cols: 'charge b1 b2 b3', x: [16, 291, 348, 458, 578], sum: { label: 'Total', h: 14.7, lx: 290 } },
      { k: 'os', head: [500, 512.7], end: 534.1, rowH: 10.8, box: 1, cols: 'org b1 gapcol org2 b2', x: [16, 234, 294, 300, 495, 578] },
    ],
  },
  LOADING_CONFIRMATION_REPORT_FORMAT: {
    letterBottom: 84,
    t: { '109.9|131': 'LOADING CONFIRMATION - Shipment No - {shipmentNo}' },
    at: { '138.2|134': ['shipper', 165, 175], '138.2|415': ['consignee', 160, 175], '189.6|128': ['shipmentNoDate', 180], '189.6|409': ['jobNoDate', 165], '199.8|128': ['mblNoDate', 180], '199.8|409': ['hblNoDate', 165], '209.9|128': ['porName', 180], '209.9|409': ['polName', 165], '220.1|128': ['podName', 180], '220.1|409': ['pofName', 165], '230.3|128': ['deliveryName', 180], '230.3|409': ['etd', 165], '240.5|128': ['carrier', 180], '240.5|409': ['eta', 165], '250.7|128': ['vesselVoyage', 180], '250.7|409': ['service', 165], '260.8|128': ['ppcc', 180] },
    head: [354.9, 383.8], end: 412.6, rowH: 28.8, box: 1, cols: 'container type seal seal2 loaded description loaded2 b1 b2 b3', x: [16, 72, 116, 154, 186, 214, 463, 491, 508, 549, 578],
    more: [
      { k: 'cargo', head: [296.7, 307.5], end: 318.2, rowH: 10.7, box: 1, cols: 'line mode pol etd atd pod eta ata vessel status remarks', x: [16, 46, 106, 147, 190, 233, 328, 371, 388, 476, 517, 578] },
      { k: 'tax', head: [418.8, 429.6], end: 440, rowH: 10.7, box: 1, cols: 'sbNo sbDate', x: [16, 149, 297] },
    ],
  },
  PRE_ALERT_AIR_REPORT_FORMAT: {
    outer: [13.1, 577.3, 13.6, 510.6], noFill: [405, 421, '#fbfbfb'], letterBottom: 63.5,
    t: { '86.8|185': 'PRE-ALERT / MAWB NO - {mbl}' },
    at: { '113.8|131': ['agent', 165, 169], '113.8|413': ['shipper', 162, 169], '182.5|131': ['consignee', 165, 211], '182.5|413': ['notify', 162, 211], '223.7|126': ['jobNoDate', 180], '223.7|407': ['mblNoDate', 166], '233.9|126': ['porName', 180], '233.9|407': ['polName', 166], '244.3|126': ['podName', 180, 254], '244.3|407': ['deliveryName', 166], '263.2|126': ['etd', 180], '263.2|407': ['eta', 166], '273.4|126': ['carrier', 180], '273.4|408': ['vesselVoyage', 166], '283.5|126': ['ppcc', 180], '430.4|132': ['remarks', 435] },
    head: [314.2, 342.7], end: 407.8, rowH: 20, box: 1, cols: 'hbl origin dest parties ppcc marks commodity b1 b2 b3', x: [13, 85, 111, 156, 392, 428, 453, 498, 518, 548, 577], sum: { label: 'Total', h: 11, lx: 472 }, cut: [409, 420],
    more: [{ k: 'cargo', head: [288.8, 299.3], end: 310.3, rowH: 11, box: 1, cols: 'goods b1 b2 b3', x: [13, 232, 361, 471, 577] }],
  },
  PRE_ALERT_TO_CLIENT_REPORT_FORMAT: {
    drop: [], t: { '118.1|78': 'PRE ALERT TO CLIENT - SHIPMENT NO - {shipmentNo}', '818.9|22': 'Printed By : {printedBy}' }, noTable: true,
    at: { '136.6|213': ['client', 345, 173], '197.6|213': ['shipper', 345, 234], '258.6|213': ['consignee', 345, 283], '319.6|213': ['notify', 345, 366], '390.6|213': ['hblNoDate', 345], '405.6|213': ['mblNoDate', 345], '420.6|213': ['porName', 345], '435.6|213': ['polName', 345], '450.6|213': ['podName', 345], '465.6|213': ['pofName', 345], '480.6|213': ['etd', 345], '495.6|213': ['eta', 345], '510.6|213': ['ppcc', 345], '525.6|213': ['terms', 345], '540.6|213': ['pieces', 345], '555.6|213': ['weight', 345] },
    footTop: 808, footBottom: 822, keepLines: 1,
  },
  TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_REF: {
    letterBottom: 106,
    bodySize: 10.56, file: 'terminal-departure-report-(tdr)-report-format.pdf', drop: [[-1, 24], [580, 612]],
    at: { '178.6|174': ['agentName', 300], '198.2|174': ['polName', 270], '198.2|552': ['vesselVoyage', 210], '217.7|174': ['etd', 270] }, t: { '178.6|495': 'TDR No : {tdrNo}', '281.8|20': '{boxSummary}' },
    head: [295.9, 312.8], end: 354.4, rowH: 41, box: 1, cols: 'sn container type load pol tpod fpod commodity operator remarks', x: [15, 49, 126, 188, 236, 294, 329, 437, 602, 650, 771],
  },
  TRANSSHIPMENT_LIST_REPORT_FORMAT: {
    letterBottom: 84, cut: [293.5, 312],
    at: { '135.9|128': ['jobNoDate', 240], '135.9|409': ['mrn', 165], '146.1|128': ['rotation', 240] },
    head: [151.4, 180.3], end: 293.9, rowH: 37.9, box: 1, cols: 'container doNo hbl b1 b2 b3 dest remarks blStatus ppcc vessel etd eta agent', x: [16, 72, 105, 173, 193, 229, 258, 312, 382, 421, 457, 493, 515, 536, 578], sum: { label: 'Total:', h: 10.7, lx: 94 },
  },
};
const SAMPLE = /fresa|\bC(EXP|S[FI]I?|AE)\d|4G |CMA CGM|CHENNAI|MUMBAI|JEBEL|\bRAM\b|\bINR\b|\bUSD\b|BDXB|DUBAI|MAEU|MBLNO|\d{2}-[A-Z]{3}-\d{2}|\d,\d{3}|98000001|JEA|50013805264|kolkata|sharjah/i;
const mid = (l) => [Math.min(l.y1, l.y2), Math.max(l.y1, l.y2)];

/** The part of the page the layout is taken from: page 1, without the sample rows of `cut`, with the end of the document put under it. */
function reference(file, spec) {
  const p = readReference(file, 0);
  if (spec.cut) {
    const [a, b] = spec.cut;
    p.runs = p.runs.filter((r) => !(r.y > a && r.y < b));
    p.lines = p.lines.filter((l) => { const [y0, y1] = mid(l); return !(y0 >= a && y1 <= b + 700) || y0 > b; });
    p.rects = p.rects.filter((r) => !(r.y >= a && r.y < b));
  }
  if (spec.tail) {
    const [page, from, to] = spec.tail;
    const q = readReference(file, page); const top = spec.end + (spec.sum ? 14 : 0) + (page === 2 ? 0 : 4);
    const dy = top - Math.min(...q.runs.filter((r) => r.y > from && r.y < to && !/^\d+\/\d+\/\d{4}$|^(DAILY STATUS|Freight Manifest)/i.test(r.words.map((w) => w.t).join(' '))).map((r) => r.y - r.s)) + 4;
    p.runs.push(...q.runs.filter((r) => r.y > from && r.y < to && !/^\d+\/\d+\/\d{4}$|^(DAILY STATUS|Freight Manifest)/i.test(r.words.map((w) => w.t).join(' '))).map((r) => ({ ...r, y: r.y + dy })));
    p.rects.push(...q.rects.filter((r) => r.y < to).map((r) => ({ ...r, y: r.y + dy })));
    p.lines = p.lines.map((l) => (Math.abs(l.x1 - l.x2) < 0.8 && l.y2 > spec.end + 60 ? null : l)).filter(Boolean);
    p.lines.push(...q.lines.filter((l) => l.y1 < to).map((l) => ({ ...l, y1: Math.max(0, l.y1) + dy, y2: Math.min(to, l.y2) + dy })));
  }
  return p;
}

fs.mkdirSync(OUT, { recursive: true });
let bad = 0;
for (const [code, s] of Object.entries(SPECS)) {
  if (process.argv[2] && !code.includes(process.argv[2])) continue;
  try {
    const ref = reference(`reports/references/files/${s.file || `${code.toLowerCase().replace(/_/g, '-')}.pdf`}`, s);
    const f = Object.fromEntries(Object.entries(s.t || {}).map(([k, t]) => [k, { t, ...(+k.split('|')[0] < 150 && +k.split('|')[1] > 70 ? { a: 'c' } : {}) }]));
    for (const [k, [name, mw, to, more]] of Object.entries(s.at)) {
      const [y, x] = k.split('|').map(Number);
      const under = to ? ref.runs.filter((r) => r.y > y + 2 && r.y <= to && Math.abs(r.x - x) < 5) : [];
      ref.runs = ref.runs.filter((r) => !under.includes(r));
      const size = ref.runs.find((r) => Math.abs(r.y - y) < 1.1 && Math.abs(r.x - x) < 1.1)?.s ?? 8;
      f[k] = { k: name, mw, ...more, n: 1 + new Set(under.map((r) => Math.round(r.y))).size, ...(to ? { cap: Math.max(1, new Set(under.map((r) => Math.round(r.y))).size + 1, Math.round((to - y) / (size * 1.15))) } : {}) };
    }
    const { face, unmatched } = financeFace(ref, code, { kind: 'myReport', drop: FOOT, ...s, f });
    delete face.finance;
    if (s.footFree) face.foot.pinned = false;
    // The coloured strip at the end is one piece, whatever number of strips it was printed in.
    const strip = face.rects.filter((r) => /^#(0[ef]4d9|f[67]a21|de1f2)/.test(r[4]));
    if (strip.length) { face.foot.top = Math.min(...strip.map((r) => r[1])) - 1; face.foot.bottom = Math.max(...strip.map((r) => r[1] + r[3])); }
    if (s.noFill) face.rects = face.rects.filter((r) => !(r[1] > s.noFill[0] && r[1] < s.noFill[1] && r[4] === s.noFill[2]));
    if (s.frame) for (const l of face.lines) if (l[0] === l[2] && l[3] > s.frame && l[1] > 200) l[1] = 17;
    // A frame the reference printed in pieces is drawn as one, so it stretches with the table.
    if (s.outer) {
      const [l, r, y0, y1] = s.outer;
      const side = face.lines.find((q) => q[0] === q[2] && Math.abs(q[0] - l) < 1);
      face.lines = face.lines.filter((q) => !(q[0] === q[2] && (Math.abs(q[0] - l) < 1 || Math.abs(q[0] - r) < 1)) && !(q[1] === q[3] && Math.abs(q[1] - y1) < 2));
      face.lines.push([l, y0, l, y1, side[4], side[5]], [r, y0, r, y1, side[4], side[5]], [l, y1, r, y1, side[4], side[5]]);
    }
    if (s.sumSize) for (const t of face.tables) if (t.k === 'tax' && t.sum) t.sum.s = s.sumSize;
    if (s.bodySize) for (const t of face.tables) for (const c of t.cols) c.s = s.bodySize;
    for (const t of face.tables) for (const h of t.head) h.t = h.t.replace(/\((USD|AED|INR)\)/, '({currencyCode})');
    // The heading is kept a second time per column, for tables whose columns move.
    for (const t of face.tables) for (const c of t.cols) if (c.h) c.h = c.h.replace(/\((USD|AED|INR)\)/, '({currencyCode})');
    const leaks = [...face.texts, ...face.tables.flatMap((t) => t.head)].filter((t) => SAMPLE.test(t.t)).map((t) => `${t.y}|${t.x}|${t.t}`);
    const ok = !unmatched.length && !leaks.length;
    if (ok) fs.writeFileSync(`${OUT}/${code}.json`, `${JSON.stringify(face)}\n`); else bad += 1;
    console.log(ok ? 'ok  ' : 'FAIL', code, unmatched.length ? `not found ${unmatched}` : '', leaks.length ? `sample ${leaks.join(' ; ')}` : '', `letter ${face.letterBottom} foot ${JSON.stringify(face.foot)} logo ${face.logo ? 1 : 0}${face.letter ? 'L' : ''}`);
    if (process.argv[3]) console.log(face.texts.map((t) => `${t.y}|${t.x} ${t.t}`).join('\n'));
  } catch (e) { bad += 1; console.log('FAIL', code, e.message); }
}
process.exit(bad ? 1 : 0);
