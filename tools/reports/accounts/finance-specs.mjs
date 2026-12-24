/**
 * Table and field specification per finance reference. Everything else (letterhead, footer,
 * frame, static labels, header words, rules) is read from the reference PDF itself.
 * f: 'y|x' of a printed sample -> value key, optional mw (width), a:'r' (right aligned), pre (kept prefix), t (replacement text).
 */
const letterAging = { k: 'tax', rowH: 11, cols: 'os b1 b2 b3 b4 b5 b6 b7', box: 1 };
const tbStyles = {
  type: { in: 2, keep: 1 }, group: { in: 9, keep: 1 }, item: { in: 17 }, total: { rx: 260, over: 300, h: 13, b: 1 }, typeTotal: { rx: 260, over: 300, h: 13, b: 1 },
};
const tbMonth = { type: { in: 2, b: 1, keep: 1 }, group: { in: 14, b: 1, keep: 1 }, item: { in: 27 }, total: { rx: 335, b: 1, rule: 1, h: 12 }, typeTotal: { rx: 335, b: 1, rule: 1, h: 12 } };
const tbBranch = { type: { in: 2, b: 1, rule: 1, h: 12, keep: 1 }, group: { in: 10, b: 1, rule: 1, h: 12, keep: 1 }, item: { in: 22 }, total: { rx: 268, b: 1, rule: 1, h: 13, over: 21 }, typeTotal: { rx: 268, b: 1, rule: 1, h: 13 } };
const aging = (kind, coa) => ({
  kind, head: [92, 114], end: 176, rowH: 10.6, top: 1, x: [20, 234, 310, 362, 412, 462, 512, 562, 612, 664, 733, 772, 822],
  cols: 'party salesperson os b1 b2 b3 b4 b5 b6 comments creditDays creditAmount', sum: { label: 'Total Amount:', rule: 1, h: 13, lx: 290 },
  f: { '37|322': { t: '{companyName}', a: 'c' }, '74|86': { k: 'branch', mw: 200 }, '75|763': { k: 'toDate', mw: 56 }, '87|86': { k: 'account', mw: 300 }, '572|66': { t: '{printedBy}' } }, noLetter: 1, coa,
});
const tbHead = { noLetter: 1, foot: 1 };
const tb1 = {
  ...tbHead, kind: 'trialBalance', head: [88, 103], end: 805, rowH: 10.1, footTop: 804, x: [20, 268, 352, 427, 502, 575], cols: 'name opening debit credit closing', styles: tbStyles, plain: 1,
  f: { '34|200': { t: '{companyName}', a: 'c' }, '49|249': { t: 'BRANCH : {branch}', a: 'c' }, '63|221': { k: 'fromDate', mw: 80 }, '64|355': { k: 'toDate', mw: 80 } },
};
const tb2 = (dy, footY) => ({
  ...tbHead, kind: 'trialBalanceMonth', rowH: 10, x: [20, 345, 425, 543, 575], cols: 'name debit credit blank', styles: tbMonth, plain: 1, head: [68 - dy, 81 - dy], end: footY,
});
const tb3 = {
  ...tbHead, kind: 'trialBalanceBranch', head: [69, 81.5], end: 640, rowH: 10, x: [20, 285, 346, 423, 499, 575], cols: 'name opening debit credit closing', styles: tbBranch, plain: 1,
  f: { '35|199': { t: '{companyName}', a: 'c' }, '49|508': { k: 'fromDate', mw: 66 }, '63|508': { k: 'toDate', mw: 66 } },
};
const web = { box: 1, drop: [[0, 24], [815, 842]] };

export const FINANCE = {
  AP_AGING_SUMMARY_REPORT_FORMAT: aging('apAging'),
  AR_AGING_SUMMARY_REPORT_FORMAT: { ...aging('arAging'), end: 242 },
  AP_OUTSTANDING_STATEMENT_REPORT_FORMAT: {
    ...web, kind: 'apOpen', head: [246, 257], end: 299.5, rowH: 10.7, cols: 'date voucher branch refNo refDate narration amount os running days',
    f: { '153|25': { k: 'billTo', block: 1, mw: 380 }, '314|297': { k: 'totalWords', a: 'r', xr: 487, mw: 440 }, '314|544': { k: 'total', a: 'r', xr: 576, mw: 84 } },
    dropAt: ['162|25', '171|25', '180|25'], more: [{ ...letterAging, head: [350.5, 361.5], end: 372.5 }],
  },
  GL_LISTING_SORT_BY_CUSTOMER_CODE_VOUCHER_REPORT_FORMAT: {
    kind: 'glListing', noLetter: 1, head: [89.5, 101.5], end: 561, rowH: 12.6, top: 1, x: [20, 69, 149, 290, 346, 412, 484, 572, 631, 670, 698, 765, 822], plain: 1,
    cols: 'date voucher narration debit credit party job refNo refDate currency orgAmount running', f: { '36|322': { t: '{companyName}', a: 'c' }, '62|343': { t: '{account}', a: 'c' }, '76|753': { k: 'fromDate', mw: 66 }, '87|753': { k: 'toDate', mw: 66 } },
  },
  GL_REPORT_CURRENCY_WISE_VOUCHER_REPORT_FORMAT: {
    kind: 'glCurrency', noLetter: 1, head: [89.5, 101.5], end: 790, rowH: 24.4, top: 1, x: [20, 65, 140, 240, 327, 372, 437, 506, 575], plain: 1,
    cols: 'date voucher narration party currency debit credit running', styles: { entry: {}, currencyTotal: { b: 1, rx: 365, h: 24, rule: 1, over: 21 }, grandTotal: { b: 1, rx: 365, h: 24, rule: 1 } },
    f: { '36|200': { t: '{companyName}', a: 'c' }, '62|229': { t: '{account}', a: 'c' }, '76|62': { k: 'branch', mw: 100 }, '76|523': { k: 'fromDate', mw: 50 }, '87|523': { k: 'toDate', mw: 50 } },
  },
  GL_REPORT_VOUCHER_REPORT_FORMAT: {
    kind: 'glReport', noLetter: 1, head: [93, 105], end: 556, rowH: 11.4, top: 1, x: [20, 90, 137, 261, 367, 410, 470, 528, 610, 686, 752, 822], plain: 1, rule: 1,
    cols: 'voucher date narration party currency fcyDebit fcyCredit fcyRunning debit credit running', styles: { currencyTotal: { b: 1, rx: 408, h: 16, dbl: 1 }, grandTotal: { b: 1, rx: 408, h: 16, dbl: 1 } },
    f: { '36|322': { t: '{companyName}', a: 'c' }, '63|343': { t: '{account}', a: 'c' }, '77|56': { k: 'fromDate', mw: 60 }, '77|137': { k: 'toDate', mw: 80 }, '89|56': { k: 'branch', mw: 200 } },
  },
  JOURNAL_VOUCHER_REPORT_FORMAT_1: {
    kind: 'journal', image: 1, head: [165, 177.5], end: 313, rowH: 12, top: 1, x: [20, 178, 281, 325, 384, 434, 506, 575], cols: 'account narration currency fcy exRate debit credit', endRule: 1, sum: { label: 'Total :', rule: 1, h: 13, lx: 433 },
    f: { '133|89': { k: 'voucherNo', mw: 210 }, '133|366': { k: 'date', mw: 200 }, '145|89': { k: 'branch', mw: 210 }, '145|366': { k: 'party', mw: 205 }, '157|89': { k: 'narration', mw: 480 }, '324|62': { k: 'remarks', mw: 508 }, '800|85': { t: '( {preparedBy} )', a: 'c' } },
  },
  JOURNAL_VOUCHER_REPORT_FORMAT_2: {
    ...web, kind: 'journal', head: [144.5, 155], end: 277.5, rowH: 10.7, cols: 'account narration currency fcy exRate debit credit', sum: { label: 'Total', h: 10.7, lx: 212, box: 1 },
    f: { '83|185': { t: 'JOURNAL VOUCHER - {voucherNo}', a: 'c' }, '101|128': { k: 'voucherNo', mw: 225 }, '101|409': { k: 'dateStatus', mw: 160 }, '111|128': { k: 'party', mw: 225 }, '121|128': { k: 'narration', mw: 225, cap: 3 }, '288|120.6': { k: 'remarks', mw: 440 } }, dropAt: ['130|128', '139|128'],
  },
  OUTSTANDING_LETTER_REPORT_FORMAT_1_OUTSTANDING_LETTER: { ...web, kind: 'arOpen', head: [255, 266.5], end: 'words', rowH: 10.7, letterBottom: 82, cols: 'date voucher branch narration amount os running days', letter: 25 },
  OUTSTANDING_LETTER_REPORT_FORMAT_2_OUTSTANDING_LETTER_JASPER: { box: 1, image: 1, footTop: 543, footBottom: 575, kind: 'arOpen', paren: 1, head: [211, 223.5], end: 'words', rowH: 12, cols: 'date voucher narration amount os running days', letter: 24 },
  OUTSTANDING_LETTER_REPORT_FORMAT_3_OUTSTANDING_LETTER_WITH_AGING: {
    ...web, box: 0, kind: 'arOpen', head: [253, 283.5], end: 'words', rowH: 13, x: [16, 48, 103, 272, 311, 331, 357, 395, 414, 446, 480, 520, 553, 577], cols: 'date voucher narration b1 b2 b3 b4 b5 b6 unmatched os running days', letter: 17,
    letterBottom: 82, headText: ['Date', 'Voucher No', 'Narration', '0 to 30', '30\nto\n60', '60 to 90', '90 to 120', '120\nto\n150', '150\nAbove', 'Unmatched\nCr', 'O/S\nAmount', 'Running\nTotal', 'Aging'],
  },
  OUTSTANDING_LETTER_REPORT_FORMAT_4_OUTSTANDING_LETTER_WITH_BL_DETAILS: { ...web, kind: 'arOpen', head: [252, 273], end: 'words', rowH: 10.7, letterBottom: 82, cols: 'date voucher pol master house refNo amount os running days', letter: 23 },
  // Listed under Invoices: its face and data stay as approved.
  OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES: { ...web, keepUnder: 1, asApproved: 1, kind: 'arOpen', head: [255, 275.5], end: 'words', rowH: 10.7, letterBottom: 82, cols: 'date voucher branch narration amount os running days', letter: 25 },
  PAYMENT_VOUCHER_REPORT_FORMAT_1: {
    ...web, kind: 'payment', rowsFrom: 'allocations', letterBottom: 64, head: [164.5, 175], end: 217, rowH: 10.7, cols: 'description job amount',
    f: { '83|200': { t: '{voucherTitle} - {voucherNo}', a: 'c' }, '101|126': { k: 'party', mw: 200 }, '101|406': { k: 'voucherNo', mw: 165 }, '111|126': { k: 'date', mw: 200 }, '111|406': { k: 'bankAccount', mw: 165 }, '139|126': { k: 'methodRef', mw: 200 }, '139|406': { k: 'jobNumber', mw: 165 }, '149|126': { k: 'client', mw: 195 }, '149|406': { k: 'referenceNo', mw: 165 }, '160|126': { k: 'narration', mw: 440 }, '228|293': { k: 'totalWords', a: 'r', xr: 489, mw: 450 }, '228|544': { k: 'total', a: 'r', xr: 576, mw: 80 }, '290|96': { t: '( {preparedBy} )', a: 'c' } }, dropAt: ['129|406'],
  },
  PAYMENT_VOUCHER_REPORT_FORMAT_2: {
    kind: 'payment', rowsFrom: 'allocations', image: 1, dropAt: ['803|545'], head: [226, 243], end: 293, rowH: 17, x: [20, 41, 322, 407, 500, 575], cols: 'index description job shipment amount', rule: 1,
    f: { '141|69': { k: 'party', mw: 480 }, '160|107': { k: 'date', mw: 185 }, '160|385': { k: 'voucherNo', mw: 185 }, '175|107': { k: 'bankAccount', mw: 185 }, '175|385': { k: 'dateStatus', mw: 185 }, '190|107': { k: 'jobNumber', mw: 185 }, '190|385': { k: 'methodRef', mw: 185 }, '205|107': { k: 'client', mw: 185 }, '205|385': { k: 'narration', mw: 185 }, '219|107': { k: 'remarks', mw: 185 }, '219|385': { k: 'referenceNo', mw: 185 },
      '657|267': { k: 'totalWords', a: 'r', xr: 468, mw: 440 }, '803|516': { t: 'Page {page} of {pages}' }, '657|475': { k: 'currencyCode', mw: 40 }, '657|536': { k: 'total', a: 'r', xr: 574, mw: 75 } },
    headWords: { 'Amount INR': 'Amount {currencyCode}' },
  },
  PAYMENT_VOUCHER_REPORT_FORMAT_3: {
    ...web, kind: 'payment', rowsFrom: 'party', local: 1, letterBottom: 64, head: [164.5, 184.5], end: 226.5, rowH: 10.7, cols: 'description job amount',
    f: { '83|200': { t: '{voucherTitle} - {voucherNo}', a: 'c' }, '101|128': { k: 'party', mw: 215 }, '101|409': { k: 'voucherNo', mw: 165 }, '111|128': { k: 'dateStatus', mw: 215 }, '111|409': { k: 'date', mw: 165 }, '121|128': { k: 'bankAccount', mw: 215 }, '121|409': { k: 'methodRef', mw: 165 }, '149|128': { k: 'jobNumber', mw: 215 }, '149|409': { k: 'client', mw: 165 }, '160|128': { k: 'referenceNo', mw: 215 }, '160|409': { k: 'narration', mw: 165 }, '237|293': { k: 'totalWords', a: 'r', xr: 489, mw: 450 }, '237|544': { k: 'total', a: 'r', xr: 576, mw: 80 }, '329|96': { t: '( {preparedBy} )', a: 'c' } }, dropAt: ['139|128'],
    swap: 1, more: [{ k: 'charges', cols: 'voucher date ref description drcr currency fcy amount', box: 1, head: [242.5, 253.5], end: 254, rowH: 10.7 }],
  },
  PAYMENT_VOUCHER_REPORT_FORMAT_4_VIETNAM: {
    ...web, kind: 'payment', rowsFrom: 'party', noTable: 1, noLetter: 1,
    f: { '29|428': { t: 'Mã số thuế: {vatNo}', a: 'c' }, '41|434': { t: 'Tax code: {vatNo}', a: 'c' }, '58|17': { t: '{companyName}' }, '82|17': { k: 'companyAddress', block: 1, mw: 340, n: 4 }, '185|494': { k: 'blank', pre: ': ' }, '209|494': { k: 'voucherNo', pre: ': ', mw: 82 }, '229|494': { k: 'total', pre: ': ', mw: 82 }, '242|494': { k: 'total', pre: ': ', mw: 82 },
      '230|149': { t: '{dateVi}', a: 'c' }, '242|168': { t: 'Date : {dateLong}', a: 'c' }, '263|216': { k: 'party', pre: ':\u00a0\u00a0', mw: 355 }, '288|229': { k: 'partyAddress', mw: 340 }, '301|216': { k: 'narration', pre: ':\u00a0\u00a0', mw: 355 }, '314|216': { k: 'jobNumber', pre: ':\u00a0\u00a0', mw: 355 }, '327|216': { k: 'shipmentNumber', pre: ':\u00a0\u00a0', mw: 355 }, '340|216': { k: 'total', pre: ':\u00a0\u00a0', mw: 355 }, '353|216': { k: 'totalWords', pre: ':\u00a0\u00a0', mw: 355 }, '366|216': { k: 'referenceNo', pre: ':\u00a0\u00a0', mw: 355 },
      '385|448': { t: '{todayVi}', a: 'r', xr: 575 }, '397|487': { t: 'Date : {today}', a: 'r', xr: 575 } }, dropAt: ['70|17', '94|17', '106|17', '118|17'],
  },
  PROFIT_AND_LOSS_REPORT_FORMAT_1_LANDSCAPE: {
    kind: 'profitLossSides', noLetter: 1, plain: 1, split: 2, head: [83, 99], end: 266, rowH: 13, x: [20, 335, 410, 735, 822], cols: 'name income name2 expense',
    styles: { group: { in: 14, b: 1, keep: 1 }, item: { in: 22 }, total: { rx: 250, b: 1, over: 252, h: 15 }, group2: { in: 10, b: 1, keep: 1 }, item2: { in: 17 }, total2: { rx: 677, b: 1, over: 680, h: 15 } }, endRule: 1,
    f: { '32|335': { t: '{companyName}', a: 'c' }, '42|402': { t: '{companyAddressLine}', a: 'c' }, '78|288': { t: 'PROFIT AND LOSS AS ON( {fromDate} - {toDate} )', a: 'c' }, '277|200': { t: 'INCOME TOTAL : {incomeTotal}' }, '277|527': { t: 'EXPENSE TOTAL : {expenseTotal}' }, '295|209': { t: 'NET AMOUNT : {netTotal}' } }, dropAt: ['52|409'],
  },
  PROFIT_AND_LOSS_REPORT_FORMAT_2_JASPER: {
    kind: 'profitLoss', noLetter: 1, plain: 1, head: [117, 131], end: 404, rowH: 15, x: [20, 253, 408, 575], cols: 'name debit credit', vIn: 1, padR: 10,
    styles: { type: { in: 11, b: 1, keep: 1 }, group: { in: 22, b: 1, keep: 1 }, item: { in: 53 }, total: { in: 35, b: 1 }, grand: { in: 22, b: 1, rule: 1 } },
    f: { '32|213': { t: '{companyName}', a: 'c' }, '42|280': { t: '{companyAddressLine}', a: 'c' }, '94|85': { k: 'branch', mw: 200 }, '112|85': { k: 'currencyCode', mw: 140 }, '112|327': { t: '{previousPeriod}', a: 'c' }, '112|442': { t: '{period}', a: 'c' } }, dropAt: ['52|287'],
  },
  PROFIT_AND_LOSS_REPORT_FORMAT_3_SUMMARY_PERIODWISE: {
    kind: 'profitLossMonths', noLetter: 1, plain: 1, head: [92, 106], end: 390, rowH: 15, x: [20, 160, 213, 264, 315.5, 367, 418, 469, 520, 571, 622, 673, 724, 775, 822], cols: 'name b1 b2 b3 b4 b5 b6 b7 b8 b9 b10 b11 b12 b0', size: 7,
    styles: { type: { in: 9, b: 1, keep: 1 }, group: { in: 15, b: 1, keep: 1 }, item: { in: 29 }, total: { in: 22, b: 1 }, grand: { in: 15, b: 1 } },
    f: { '36|322': { t: '{companyName}', a: 'c' }, '69|85': { k: 'branch', mw: 200 }, '86|85': { k: 'currencyCode', mw: 200 }, '86|565': { t: 'From Date : {fromDate}' }, '86|672': { t: 'To Date : {toDate}' } },
  },
  RECEIPT_VOUCHER_REPORT_FORMAT_1: {
    ...web, kind: 'receipt', letterBottom: 64, add: [{ k: 'referenceNo', x: 409, y: 121, mw: 165, like: '111|409' }], rowsFrom: 'party', head: [126, 136.5], end: 147.5, rowH: 10.7, cols: 'description amount',
    f: { '83|189': { t: 'RECEIPT VOUCHER - {voucherNo}', a: 'c' }, '101|128': { k: 'party', mw: 215 }, '101|409': { k: 'voucherNo', mw: 165 }, '111|128': { k: 'bankAccount', mw: 215 }, '111|409': { k: 'dateStatus', mw: 165 }, '121|128': { k: 'method', mw: 215 }, '159|254': { k: 'totalWords', a: 'r', xr: 489, mw: 450 }, '159|540': { k: 'total', a: 'r', xr: 576, mw: 80 }, '538|100': { t: '( {preparedBy} )', a: 'c' } },
  },
  RECEIPT_VOUCHER_REPORT_FORMAT_2: {
    file: 'receipt-voucher-report-forat-2',
    ...web, kind: 'receipt', letterBottom: 64, add: [{ k: 'referenceNo', x: 409, y: 121, mw: 165, like: '111|409' }], rowsFrom: 'party', head: [126, 136.5], end: 147.5, rowH: 10.7, cols: 'description amount',
    f: { '83|189': { t: 'RECEIPT VOUCHER - {voucherNo}', a: 'c' }, '101|128': { k: 'party', mw: 215 }, '101|409': { k: 'voucherNo', mw: 165 }, '111|128': { k: 'bankAccount', mw: 215 }, '111|409': { k: 'dateStatus', mw: 165 }, '121|128': { k: 'method', mw: 215 }, '231|247': { t: 'Against Total {againstTotal}', a: 'r', xr: 350 }, '247|261': { k: 'totalWords', a: 'r', xr: 489, mw: 450 }, '247|540': { k: 'total', a: 'r', xr: 576, mw: 80 }, '627|100': { t: '( {preparedBy} )', a: 'c' } },
    swap: 1, more: [{ k: 'charges', cols: 'voucher date description amount', box: 1, head: [183, 193.5], end: 222.5, rowH: 10.7 }],
  },
  STATEMENT_OF_ACCOUNTS_REPORT_FORMAT: {
    ...web, letterBottom: 82, keepLines: 1, kind: 'statement', head: [184, 205], end: 677, rowH: 11, cols: 'voucher date glDate cheque shipment job narration currency fcy os running',
    f: { '155|15': { t: 'PLEASE FIND HERE BELOW STATEMENT OF ACCOUNTS FROM. {fromDate} TO {toDate}' }, '179|107': { k: 'party', pre: ': ', mw: 440 } },
  },
  TRIAL_BALANCE_REPORT_FORMAT_1_TRIAL_BALANCE_SUMMARY: tb1,
  TRIAL_BALANCE_REPORT_FORMAT_2_TRIAL_BALANCE_SUMMARY: { ...tb2(0, 640), footTop: 808, f: { '35|199': { t: '{companyName}', a: 'c' }, '61|22': { t: 'BRANCH : {branch}' }, '63|514': { k: 'toDate', mw: 58 } } },
  TRIAL_BALANCE_REPORT_FORMAT_3_TRIAL_BALANCE_SUMMARY_BRANCHWISE: tb3,
  TRIAL_BALANCE_REPORT_FORMAT_4_TRIAL_BALANCE_SUMMARY_EXTENDED: tb1,
  TRIAL_BALANCE_REPORT_FORMAT_5_TRIAL_BALANCE_SUMMARY_EXTENDED: { ...tb2(5, 800), footTop: 804, x: [19, 345, 425, 543, 575], f: { '30|198': { t: '{companyName}', a: 'c' }, '56|21': { t: 'BRANCH : {branch}' }, '58|523': { k: 'toDate', mw: 52 } } },
  TRIAL_BALANCE_REPORT_FORMAT_6_TRIAL_BALANCE_SUMMARY_EXTENDED_BRANCHWISE: tb3,
};
