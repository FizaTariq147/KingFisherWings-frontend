/**
 * Instructions for invoice references that the general rules in classify.mjs cannot read alone.
 * Positions are 'y|x' in points on the reference page. Nothing here is a sample value.
 *   cut     areas [y0, y1, x0, x1] whose sample text is left out
 *   text    'y|x' -> wording printed instead ({key} is filled with live data)
 *   merge   areas whose words form one line each; split 'y|x' -> words in the label
 *   labels  extra caption names; plain areas printed as they are
 *   tables  tables whose header the general rules miss; fix / add single items afterwards
 */
import { logicalArabic } from './read-reference.mjs';
const OS = 'date voucher narration currency amount os days'.split(' ');
const AGES = ['currency', 'os', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
const right = { a: 'r' };
const arabic = {
  labels: { 'Place of Loading': 'pol', 'TWB No': 'blank', 'BL/AWB No': 'house', 'PO/BL No.': 'house', 'Cntnr Type': 'containerType', Descriptions: 'commodity' },
  cut: [[156, 230, 20, 292]],
  tables: [{ k: 'charges', at: '331.9|66', keys: ['description', 'qty', 'unit', 'currency', 'rate', 'exRate', 'fcy', 'taxRate', 'taxAmount', 'total'] }],
  fix: { '155.6|22': { k: 'billTo', n: 4, lh: 10.7, b1: 1 }, '456.6|113': { k: 'commodity' } },
  add: [{ k: 'containerType', x: 501, y: 424.6, w: 32, s: 8 }],
};
const os = (y1, y2, y3, y4) => ({
  outstanding: 'others',
  tables: [
    { k: 'os', at: `${y1}|36`, keys: OS, end: y2 },
    { k: 'osAging', at: `${y3}|36`, keys: AGES, end: y4 },
  ],
});

export const INVOICE = {
  FG_STANDARD_TAX_INVOICE_FORMAT22_RPM_REF_1425: {
    foot: 808, labels: { DEL: 'placeOfDelivery' }, copies: ['FILE COPY', 'ACCOUNT COPY', 'CUSTOMER COPY'], text: { '788.1|491': '{copy}' },
    tables: [{ k: 'charges', at: '323.1|22', keys: ['description', 'currency', 'rate', 'qty', 'exRate', 'taxAmount', 'local'] }],
  },
  FG_STANDARD_INVOICE_TANZANIA_RPM_REF_1431: {
    fiscal: 1, erase: [[245, 375, 25, 130]], allow: ['RECEIPT VERIFICATION CODE'], cut: [[340, 369, 265, 500], [266, 267.5, 28, 90]],
    text: {
      '277.2|421': '{taxName}', '397.8|25': 'Terms and Condition Cheques should be crossed & made payable to {companyName}',
      '421.6|25': 'All business subject to SLA Standard terms and condition copy available on request. Beneficiary Name: {bankAccountName} Account No',
      '429.6|25': ': {bankAccountNumber} Bank Name : {bankName}',
    },
    plain: [[340, 435]],
    fix: { '265.2|541.9': { k: 'subtotal' }, '277.2|548.5': { k: 'tax' } },
    tables: [{ k: 'charges', at: '192.6|23', keys: ['description', 'rate', 'qty', 'total'], end: 255 }],
  },
  FG_INVOICE_SINGAPORE_RPM_REF_1069: { allow: ['Standard Trading Conditions'], labels: { 'DATE:': 'blank', 'No of Containers': 'containerCountType' }, fix: { '601.2|546.5': { k: 'tax' } } },
  FG_STANDARD_INVOICE_ARABIC_FORMAT1_RPM_REF_939: arabic,
  FG_STANDARD_INVOICE_ARABIC_FORMAT1_RPM_REF_941: arabic,
  FG_STANDARD_INVOICE_FCY_RPM_REF_1029: { foot: 808, labels: { Agent: 'billTo' } },
  FG_STANDARD_TAX_INVOICE_FORMAT16_CUM_AN_RPM_REF_1186: {
    page: 1, colons: 1, cut: [[158, 186, 110, 270]],
    before: {
      page: 0, notice: 1, foot: 797, cut: [[164, 200, 108, 290], [218, 252, 108, 300]],
      text: { '118.1|101': 'CARGO ARRIVAL NOTICE / HBL NO. - {house}', '528.7|33': '3. Cheque in favor of “{companyName}”.' },
      labels: { Forwarder: 'blank' }, plain: [[117, 119], [500, 565]],
      tables: [
        { k: 'cargo', at: '396.3|22', keys: ['container', 'containerType', 'commodity', 'pieces', 'volume', 'netWeight', 'grossWeight', 'chargeable'] },
        { k: 'cargo', at: '434.3|22', keys: ['containerCount', 'containerType'], set: { once: 1 } },
      ],
      allow: ['Free Days', 'Counter Timings', 'Kindly contact'],
    },
  },
  FG_TAX_INVOICE_INDIA_FORMAT1_RPM_REF_796: {
    tables: [{ k: 'cargo', at: '375.6|22', keys: ['container', 'containerType', 'pieces', 'blank', 'grossWeight', 'weightUnit', 'volume'], end: 396 }],
    cut: [[145, 168, 50, 285], [360, 361.5, 180, 215]],
    add: [['igstTotal', 208], ['cgstTotal', 268.5], ['sgstTotal', 338]].map(([k, x]) => ({ k, x: x - 40, w: 40, y: 360.6, a: 'r' })),
  },
  FG_TAX_INVOICE_INDIA_FORMAT4_RPM_REF_1007: { cut: [[138, 180, 110, 292], [305, 306, 110, 290], [318, 319, 110, 420]], labels: { 'GST RCM': 'blank', 'LUT No': 'blank' }, add: [{ t: ':', x: 390.6, y: 318.5, w: 2.2, b: 1 }] },
  FG_TAX_INVOICE_INDIA_FORMAT5_RPM_REF_1009: {
    letterBottom: 127, cut: [[189, 252, 22, 212]], split: { '73.6|415': 2, '90.6|417': 2, '109.6|424': 2 },
    labels: { 'ISSUE DATE': 'invoiceDate', 'NO OF CONTAINER': 'containerTypeCount', 'OFFICE OF ISSUE': 'blank', 'VESSEL VOYAGE BOUND': 'vesselFlight', 'FCL/LCL': 'loadType', 'BILL OF LADING NO.': 'house' },
    allow: ['FCL/LCL'], text: { '646.6|424': '{taxName}' }, fix: { '648.3|547.5': { k: 'tax' }, '669.7|465.9': { k: 'currencyCode', a: 'r' } },
    tables: [{ k: 'charges', at: '321.8|87', keys: ['description', 'sac', 'qty', 'rate', 'currency', 'fcy', 'exRate', 'taxRate', 'local'] }],
  },
  FG_STANDARD_TAX_INVOICE_FORMAT15_RPM_REF_997: {
    cut: [[131, 132, 390, 490]],
    labels: { 'Customer ID #': 'blank', Cargo: 'commodity', 'Vessel Info': 'vesselFlight', 'Shipped On': 'etd', Volume: 'containerCountType', 'BL Ref': 'house' },
    tables: [{ k: 'charges', rowH: 16, at: '291|133', whole: 1, band: [276.5, 298], end: 400, edges: [22, 54, 233, 263.5, 316.5, 406, 491, 577], keys: ['index', 'description', 'currency', 'rate', 'unit', 'taxAmount', 'local'] }],
    text: { '426.5|344': '{taxName}', '786.7|149': '{companyAddressLine}', '800.1|238': '{companyWeb}' },
    plain: [[484, 515, 350, 580], [426, 427, 340, 380], [785, 801]],
    move: { '500.7|352': [352, 482], '514.1|352': [352, 495] },
    add: [{ k: 'invoiceNumber', x: 393, w: 90, y: 131.5, s: 10 }, { k: 'tax', x: 520, w: 53, y: 426.5, s: 9.8, a: 'r' }],
  },
  FG_STANDARD_TAX_INVOICE_FORMAT16_RPM_REF_1170: { colons: 1, cut: [[158, 188, 110, 270]] },
  FG_STANDARD_TAX_INVOICE_FORMAT20_RPM_REF_1345: {
    colons: 1,
    cut: [[158, 188, 110, 270]],
    // The reference prints the grand total under the tax box and again at the foot of the page.
    fix: { '479.7|258.7': { k: 'totalWords' }, '479.7|541.9': { k: 'total' } },
  },
  FG_STANDARD_TAX_INVOICE_FORMAT21_RPM_REF_1407: {
    foot: 808, set: { charges: { 8: 'local' } }, plain: [[450, 452, 20, 90]], cut: [[160, 162, 90, 200], [450, 452, 95, 215]],
    add: [{ k: 'currencyCode', x: 97, w: 16, y: 451.1, s: 9, b: 1 }, { k: 'total', x: 128, w: 80, y: 451.1, s: 9, b: 1, a: 'r' }],
  },
  FG_INVOICE_FORMAT12_RPM_REF_1199: {
    merge: [[655, 700, 20, 405]], cut: [[138, 178, 20, 280], [757, 805, 300, 580], [731, 732, 100, 170]],
    labels: { CONSIGNOR: 'shipper', DECLARATION: 'shipmentNumber', 'CLIENT VAT #': 'billToGstin', "SUPPLIER'S INVOICE NUMBER(S)": 'blank', 'ORDER NUMBERS / REFERENCE': 'referenceNo', 'CUSTOMS ENTRY DETAILS': 'boeNo' },
    tables: [{ k: 'charges', at: '436.8|25', keys: ['description', 'taxAmount', 'local'] }],
    plain: [[223, 225], [655, 700, 20, 405], [749, 806, 20, 299]],
    text: { '436.8|389.8': 'VAT IN {currencyCode}', '436.8|505.8': 'CHARGES IN {currencyCode}', '703.3|436.3': 'TOTAL {currencyCode}', '731.6|224': 'Invoiced {currencyCode}', '731.6|401': 'BALANCE DUE {currencyCode}' },
    fix: { '703.3|538.9': { k: 'total' }, '731.6|282': { k: 'total' } },
    add: [
      { k: 'billTo', x: 24, y: 138.5, w: 240, n: 5, lh: 9.3, s: 7 }, { k: 'tax', x: 538.9, w: 31.1, y: 685.3, s: 8, b: 1, a: 'r' }, { k: 'dueDate', x: 507.6, w: 40.4, y: 744.3, s: 8, a: 'r' },
      { t: 'Address:', x: 302, y: 760.6, w: 31.6 }, { k: 'companyName', x: 302, y: 771.3, w: 200 }, { k: 'companyAddress', x: 302, y: 782, w: 270, n: 3, lh: 10.5 },
    ],
  },
  LAND_FREIGHT_TRANSPORTATION_INVOICEFORMAT1_RPM_REF_1485: {
    labels: { REFERENCE: 'blank', 'CONTAINER DETAILS': 'blank', 'BILL TO:-': 'blank', 'Customer Ref.': 'blank' }, cut: [[145, 193, 20, 272], [175, 177, 390, 397], [197, 198.5, 400, 440]],
    tables: [
      { k: 'cargo', at: '260.8|34.7', keys: ['container', 'containerType', 'commodity', 'pieces', 'grossWeight', 'volume', 'chargeable'], end: 285 },
      { k: 'charges', at: '322.4|94.5', keys: ['description', 'unit', 'rate', 'taxAmount', 'total'] },
    ],
    plain: [[297, 299]], add: [{ k: 'billTo', x: 23, y: 138.7, w: 200, n: 5, lh: 9.2 }, { k: 'referenceNo', x: 393.6, y: 176, w: 100, s: 7.9, pre: ': ' }],
  },
  FG_KSA_INVOICE_ARABIC_RPM_REF_1161: {
    cut: [[255, 385, 99, 240], [255, 385, 383, 450], [486, 488, 160, 270], [599, 654, 520, 580]],
    scripts: [[248, 383, 240, 420]],
    text: { '544.5|562.7': '{currencyCode}' },
    plain: [[240, 398], [486, 504], [599, 654]],
    labels: { 'Invoice Issue Date': 'invoiceDate', 'Date of Supply': 'invoiceDate' },
    tables: [{ k: 'charges', at: '511.5|67', band: [504.5, 547], end: 590, keys: ['description', 'rate', 'qty', 'base', 'blank', 'taxRate', 'taxAmount', 'total'] }],
    add: [
      { k: 'companyName', y: 263.6, x: 100 }, { k: 'companyAddressLine', y: 289.6, x: 100 }, { k: 'vatNo', y: 367.6, x: 100 },
      { k: 'billToName', y: 263.6, x: 384 }, { k: 'billToAddressLine', y: 289.6, x: 384 }, { k: 'billToGstin', y: 367.6, x: 384 },
      { k: 'pieces', y: 486.6, x: 170 }, { t: ', G.Weight :', y: 486.6, x: 186, w: 41 }, { k: 'grossWeight', y: 486.6, x: 229 },
      ...[['subtotalCur', 600.6], ['subtotalCur', 626.6], ['taxCur', 639.6], ['totalCur', 652.6]].map(([k, y]) => ({ k, y, x: 510, w: 64, ...right })),
    ],
  },
  SIMPLE_INVOICE_INDIA_WITH_OS_RPM_REF_767: os(574.6, 598, 611.3, 628),
  SIMPLE_INVOICE_WITH_OS_RPM_REF_76: os(607.9, 632, 675.2, 692),
  SIMPLE_INVOICEVAT_RPM_REF_673: { outstanding: 'all', tables: [{ k: 'os', at: '684.8|39', keys: OS.slice(0, 6), end: 730 }] },
  WAREHOUSE_INVOICE_INDIA_FORMAT_RPM_REF_1109: { join: 596 },
  LAND_FREIGHT_TRANSPORTATION_INVOICE_RPM_REF_525: {
    text: { '108.19|248.82': '(TRN # {vatNo})' }, cut: [[188, 221, 20, 310], [184, 186, 60, 300]], plain: [[154, 155]],
    set: { charges: { 0: 'etd', 1: 'eta', 2: { a: 'l', p: 2 }, 3: { a: 'l', p: 2 } } },
    fix: { '224.1|489': { k: 'referenceNo', pre: ': ' } },
    add: [{ k: 'billTo', y: 190.7, x: 23.4, w: 277, n: 4, lh: 9 }],
  },
  // Sheet 1 of the sample is empty; the invoice is on sheet 2 and only its foot runs on to sheet 3.
  STANDARD_INVOICE_RPM_REF_79: { page: 1, join: 827, fix: { '536.1|248.5': { k: 'totalWordsUpper' } } },
  STANDARD_INVOICE_FCY_RPM_REF_486: { labels: { Agent: 'billTo' }, taxLine: 1, set: { charges: { 5: 'local' } } },
  STANDARD_INVOICE_KAMPALA_RPM_REF_879: { cut: [[609, 621, 10, 300]], set: { charges: { 6: { k: 'fcy', a: 'r', p: 3 } } }, add: [{ k: 'companyAddress', y: 610.7, x: 16.6, w: 161, n: 2, lh: 9 }] },
};

/** Applies the wording and area instructions to a page that has just been read. */
export function prepare(ref, spec) {
  const near = (r, at) => { const [y, x] = at.split('|').map(Number); return Math.abs(r.y - y) < 1.6 && Math.abs(r.x - x) < 2.6; };
  const inside = (r, [y0, y1, x0 = 0, x1 = 1e4]) => r.y >= y0 && r.y <= y1 && r.x >= x0 && r.x <= x1;
  const area = (r, list) => (list || []).some((q) => inside(r, q));
  let runs = ref.runs.filter((r) => !area(r, spec.cut));
  // Printed codes that belong to the sample document (QR blocks) are drawings, not text.
  const drawn = (x, y) => (spec.erase || []).some(([y0, y1, x0, x1]) => y >= y0 && y <= y1 && x >= x0 && x <= x1);
  const lines = ref.lines.filter((l) => !drawn(l.x1, l.y1)); const rects = ref.rects.filter((r) => !drawn(r.x, r.y));
  const cutRun = (r, n) => [r.words.slice(0, n), r.words.slice(n)].filter((q) => q.length).map((words) => ({ ...r, words, t: logicalArabic(words.map((w) => w.t).join(' ')), x: words[0].x, w: words[words.length - 1].e - words[0].x }));
  // Seller labels in Arabic touch the buyer labels in English: each script is its own label.
  if (spec.scripts) runs = runs.flatMap((r) => { const ar = r.words.map((w) => /[\u0600-\uFEFF]/.test(w.t)); const n = ar.findIndex((q, i) => i > 0 && q !== ar[i - 1]); return n > 0 && area(r, spec.scripts) ? cutRun(r, n) : [r]; });
  // A colon printed apart from its label marks where the value starts.
  if (spec.colons) runs = runs.flatMap((r) => { const n = r.words.length - 1; return n > 0 && r.words[n].t === ':' && r.words[n].x - r.words[n - 1].e > 3 ? cutRun(r, n) : [r]; });
  for (const [at, n] of Object.entries(spec.split || {})) runs = runs.flatMap((r) => {
    if (!near(r, at)) return [r];
    const part = (words) => ({ ...r, words, t: words.map((w) => w.t).join(' '), x: words[0].x, w: words[words.length - 1].e - words[0].x });
    return [part(r.words.slice(0, n)), part(r.words.slice(n))];
  });
  for (const box of spec.merge || []) {
    const rows = new Map();
    for (const r of runs) if (inside(r, box)) { const k = Math.round(r.y * 2); rows.set(k, [...(rows.get(k) || []), r]); }
    for (const list of rows.values()) {
      const [first, ...rest] = list.sort((a, b) => a.x - b.x);
      first.words = list.flatMap((q) => q.words); first.t = list.map((q) => q.t).join(' ');
      first.w = Math.max(...list.map((q) => q.x + q.w)) - first.x;
      runs = runs.filter((r) => !rest.includes(r));
    }
  }
  for (const r of runs) {
    for (const [at, t] of Object.entries(spec.text || {})) if (near(r, at)) { r.t = t; r.words = [{ t, x: r.x, e: r.x + r.w }]; }
    for (const [at, [x, y]] of Object.entries(spec.move || {})) if (near(r, at)) { const d = x - r.x; r.words = r.words.map((w) => ({ ...w, x: w.x + d, e: w.e + d })); r.x = x; r.y = y; }
  }
  return { ...ref, lines, rects, runs: runs.sort((a, b) => a.y - b.y || a.x - b.x) };
}

/** Puts the second sheet of a long reference under the first, so its tail is read as one page. */
export function join(a, b, dy) {
  const side = (l) => l.x2 - l.x1 < 0.7 && l.y2 - l.y1 > 120;
  const frame = b.lines.filter(side);
  const end = Math.max(...frame.map((l) => l.y2)) + dy;
  return { ...a, height: a.height + dy, joined: a.height,
    runs: [...a.runs, ...b.runs.map((r) => ({ ...r, y: Math.round((r.y + dy) * 10) / 10 }))],
    lines: [...a.lines.map((l) => (side(l) ? { ...l, y2: end } : l)), ...b.lines.filter((l) => !side(l)).map((l) => ({ ...l, y1: l.y1 + dy, y2: l.y2 + dy }))],
    rects: [...a.rects, ...b.rects.map((r) => ({ ...r, y: r.y + dy }))] };
}
