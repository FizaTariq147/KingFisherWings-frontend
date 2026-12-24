/**
 * node tools/reports/accounts/build-sheet-face.mjs
 * AR Job Not Invoice: the Fresa reference is a workbook, not a PDF. Its columns, widths, header
 * fill and alignments become an A4 landscape face; the company name and period stand above it as
 * on the other Accounts lists. The face is written but not routed: add the code to
 * accountsFaceRoutes.json and accountsFinanceKinds.json ({ "kind": "jobNotInvoiced" }) to connect it.
 */
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';

const CODE = 'AR_JOB_NOT_INVOICE_REPORT_FORMAT';
const KEYS = ['party', 'job', 'date', 'shipment', 'department', 'pol', 'pod', 'sale', 'cost'];
const zip = unzipSync(fs.readFileSync(`reports/references/files/${CODE.toLowerCase().replace(/_/g, '-')}.xlsx`));
const sheet = strFromU8(zip['xl/worksheets/sheet1.xml']);
const strings = [...strFromU8(zip['xl/sharedStrings.xml']).matchAll(/<si>(.*?)<\/si>/gs)].map((m) => m[1].replace(/<[^>]+>/g, ''));
const widths = [...sheet.matchAll(/<col min="(\d+)" max="(\d+)" width="([\d.]+)"/g)].map((m) => Number(m[3]));
const heads = [...sheet.match(/<row r="1".*?<\/row>/s)[0].matchAll(/<v>(\d+)<\/v>/g)].map((m) => strings[Number(m[1])].replace(/\s+/g, ' ').trim());
const fill = `#${strFromU8(zip['xl/styles.xml']).match(/<fgColor rgb="FF(\w{6})"/)[1].toLowerCase()}`;
if (widths.length !== KEYS.length || heads.length !== KEYS.length) throw new Error(`${widths.length} widths, ${heads.length} headings`);

const r1 = (n) => Math.round(n * 10) / 10;
const [W, H, x0, x1] = [842, 595, 20, 822];
const scale = (x1 - x0) / widths.reduce((a, b) => a + b, 0);
// A KingFisher job number (JOB/FE/11/26/00029) is longer than the sample's: its column takes the room it needs from Client.
const more = 84 / scale - widths[1];
widths[0] -= more; widths[1] += more;
// The two amount headings would touch at the sheet's own widths.
for (const [from, to] of [[5, 7], [6, 8]]) { widths[from] -= 8 / scale; widths[to] += 8 / scale; }
const edges = widths.reduce((e, w) => [...e, e[e.length - 1] + w * scale], [x0]).map(r1);
const [top, bot] = [78, 98];
const black = '#000000';
const text = (t, x, y, w, s, o = {}) => ({ t, x, y, w, s, c: black, ...o });
const align = (k) => (k === 'sale' || k === 'cost' ? 'r' : k === 'date' ? 'c' : 'l');
const cols = KEYS.map((k, i) => ({ x0: edges[i], x1: edges[i + 1], k, h: heads[i], a: align(k), p: 3, s: 8, c: black }));
const head = heads.map((h, i) => text(h.replace(/\s*\(INR\)$/, '{amountCurrency}'), edges[i] + 2, 90.8, r1(edges[i + 1] - edges[i] - 4), 8, { b: 1, a: 'c' }));
const foot = 571.9;
const face = {
  code: CODE, finance: 'jobNotInvoiced', w: W, h: H, letterBottom: 0, letter: null, logo: null,
  foot: { top: 563.9, pinned: true, bottom: 575.9 },
  rects: [[x0, top, x1 - x0, bot - top, fill]], lines: [],
  texts: [
    text('{companyName}', x0, 36.6, x1 - x0, 14, { b: 1, a: 'c' }),
    text('AR Job Not Invoiced', x0, 54, x1 - x0, 12, { b: 1, a: 'c' }),
    text('Period : {period}', x0, 70, 300, 8),
    text('Printed By : {printedBy}', 22, foot, 200, 7), text('Printed Date : {printedDate}', 375.2, foot, 160, 7), text('Page {page} of {pages}', 745.8, foot, 60, 7),
  ],
  fields: [],
  tables: [{ k: 'charges', x0, x1, hTop: top, hBot: bot, bot: 540, cols, head, sum: null, row: { h: 13, rule: null, v: null, end: null, top: 1 } }],
};
fs.writeFileSync(`src/features/reports/accounts/faces/${CODE}.json`, `${JSON.stringify(face)}\n`);
console.log('ok', CODE, heads.join(' | '));

/**
 * Bank Cash Book Summary List: also a workbook. One bold line per account, a line per branch and
 * currency, and the account total under a thin rule.
 */
{
  const BANK = 'BANK_CASH_BOOK_SUMMARY_LIST_REPORT_FORMAT';
  const keys = ['branch', 'account', 'currency', 'debit', 'credit', 'amount'];
  const book = unzipSync(fs.readFileSync(`reports/references/files/${BANK.toLowerCase().replace(/_/g, '-')}.xlsx`));
  const page = strFromU8(book['xl/worksheets/Sheet1.xml']);
  const shared = [...strFromU8(book['xl/sharedStrings.xml']).matchAll(/<si>(.*?)<\/si>/gs)].map((m) => m[1].replace(/<[^>]+>/g, ''));
  const wide = keys.map((_, i) => Number([...page.matchAll(/<col [^>]*>/g)].map((m) => m[0]).find((c) => Number(/min="(\d+)"/.exec(c)[1]) <= i + 1 && Number(/max="(\d+)"/.exec(c)[1]) >= i + 1).match(/width="([\d.]+)"/)[1]));
  const names = keys.map((_, i) => { const c = page.match(new RegExp(`<c r="${'ABCDEF'[i]}1"[^>]*>(.*?)</c>`, 's')); return (shared[Number(/<v>(\d+)<\/v>/.exec(c[1])?.[1])] ?? c[1].replace(/<[^>]+>/g, '')).trim(); });
  const colour = `#${strFromU8(book['xl/styles.xml']).match(/<fgColor rgb="(?:FF)?(\w{6})"/)[1].toLowerCase()}`;
  const k = (x1 - x0) / wide.reduce((a, b) => a + b, 0);
  const at = wide.reduce((e, w) => [...e, e[e.length - 1] + w * k], [x0]).map(r1);
  const money = new Set(['debit', 'credit', 'amount']);
  fs.writeFileSync(`src/features/reports/accounts/faces/${BANK}.json`, `${JSON.stringify({
    ...face, code: BANK, finance: 'bankCashSummary', rects: [[x0, top, x1 - x0, bot - top, colour]],
    texts: face.texts.map((t) => (t.t === 'AR Job Not Invoiced' ? { ...t, t: 'Bank Cash Book Summary List' } : t)),
    tables: [{
      ...face.tables[0], cols: keys.map((c, i) => ({ x0: at[i], x1: at[i + 1], k: c, h: names[i], a: money.has(c) ? 'r' : 'l', p: 3, s: 8.5, c: black })),
      head: names.map((h, i) => text(h, at[i] + 2, 91, r1(at[i + 1] - at[i] - 4), 9, { b: 1, a: 'c' })), row: { ...face.tables[0].row, h: 14 },
      styles: { group: { b: 1, in: 3, h: 17, keep: 1 }, total: { b: 1, h: 16, over: at[3] } },
    }],
  })}\n`);
  console.log('ok', BANK, names.join(' | '), wide.join(' '), colour);
}
