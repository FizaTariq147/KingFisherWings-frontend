/** Page and workbook layout of the MY REPORTS lists, from the measurements in myReportLists.json. */
import type { AccountsFace, FaceText } from '../accounts/accountsFace.types';
import { buildAccountsValues, type AccountsPdfData } from '../accounts/buildAccountsValues';
import { renderAccountsFace } from '../accounts/renderAccountsFace';
import { generateMyReportXlsx } from '../templates/official/officialWorkbook';
import lists from './myReportLists.json';
import { printDate, type FactKey } from './myReportFacts';

export type MyReportColumn = { h: string; k: FactKey; /** sheet width in characters */ w: number; a: 'l' | 'c' | 'r'; /** a figure */ n?: number };
export type MyReportList = { title: string; portrait?: number; bold?: number; fill?: string; cols: MyReportColumn[] };
/** One value per column: dates as yyyy-mm-dd, figures as numbers. */
export type MyReportListData = { period: string; rows: Array<Array<string | number>> };

const LISTS = lists as unknown as Record<string, MyReportList>;
export const myReportListFor = (code: string): MyReportList | undefined => LISTS[String(code || '').trim().toUpperCase()];

const MONEY = new Set<FactKey>(['sale', 'cost', 'fcy', 'local', 'pr', 'pc', 'pgp', 'pgpPct', 'ar', 'ac', 'agp', 'agpPct', 'gpDiff', 'prBl', 'pcBl', 'prCustoms', 'pcCustoms', 'fcyDr', 'fcyCr', 'drLocal', 'crLocal']);
/** Room for the values this system prints, which are longer than the sample's. */
const LEAST: Partial<Record<FactKey, number>> = { jobNo: 86, shipmentNo: 86, quotationNo: 86, voucherNo: 86, requestNo: 86, containerNo: 58, hbl: 70, mbl: 70, department: 62, pieces: 34, weight: 42, volume: 36, eta: 42, etd: 42, ata: 42, atd: 42 };
const leastFor = (k: FactKey) => LEAST[k] ?? (MONEY.has(k) ? 52 : undefined);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function printCell(c: MyReportColumn, v: string | number): string {
  if (typeof v === 'number') return MONEY.has(c.k) ? v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(Math.round(v * 1000) / 1000);
  return DAY.test(v) ? printDate(v) : v;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
/** The sheet's own proportions, on the smallest page that keeps the text readable. */
export function myReportFace(code: string, list: MyReportList): AccountsFace {
  const S = 8;
  const natural = list.cols.map((c) => Math.max(c.w * 4.5, leastFor(c.k) ?? 0, Math.max(...c.h.split(' ').map((q) => q.length)) * (list.bold ? 5 : 4.6) + 6));
  const wide = natural.reduce((a, b) => a + b, 0);
  const [w, h] = list.portrait && wide <= 640 ? [595, 842] : wide <= 1080 ? [842, 595] : wide <= 1500 ? [1191, 842] : [Math.ceil(wide + 40), Math.max(842, Math.min(1191, Math.ceil((wide + 40) / 2.4)))];
  const [x0, x1] = [20, w - 20];
  // Wide text columns wrap; the others keep the room they need.
  const least = list.cols.map((c, i) => Math.min(natural[i]!, leastFor(c.k) ?? Math.max(...c.h.split(' ').map((q) => q.length)) * 4.8 + 6));
  const base = least.reduce((a, b) => a + b, 0);
  const more = natural.map((n, i) => n - least[i]!);
  const share = (x1 - x0 - base) / (more.reduce((a, b) => a + b, 0) || 1);
  const edges = natural.reduce<number[]>((e, _, i) => [...e, e[i]! + least[i]! + more[i]! * share], [x0]).map(r1);
  edges[edges.length - 1] = x1;
  const black = '#000000';
  const grid: [number, string] = [0.4, '#d4d4d4'];
  const text = (t: string, x: number, y: number, tw: number, s: number, o: Partial<FaceText> = {}): FaceText => ({ t, x, y, w: tw, s, c: black, ...o });
  const [top, bot, foot] = [78, 98, h - 23];
  const head = list.cols.map((c, i) => text(c.h.replace('(INR)', '').trim(), edges[i]! + 3, 90.8, r1(edges[i + 1]! - edges[i]! - 6), S, list.bold ? { b: 1, a: 'c' } : { a: c.a === 'c' ? 'c' : 'l' }));
  return {
    code, finance: 'myReportList', w, h, letterBottom: 0, letter: null, logo: null, foot: { top: foot - 8, pinned: true, bottom: foot + 4 },
    rects: list.fill ? [[x0, top, x1 - x0, bot - top, list.fill]] : [],
    lines: [[x0, top, x1, top, ...grid], [x0, bot, x1, bot, ...grid], ...edges.map((x): [number, number, number, number, number, string] => [x, top, x, bot, ...grid])],
    texts: [
      text('{companyName}', x0, 36.6, x1 - x0, 14, { b: 1, a: 'c' }), text(list.title, x0, 54, x1 - x0, 12, { b: 1, a: 'c' }), text('Period : {period}', x0, 70, 300, 8),
      text('Printed By : {printedBy}', x0, foot, 200, 7), text('Printed Date : {printedDate}', w / 2 - 60, foot, 160, 7), text('Page {page} of {pages}', x1 - 60, foot, 60, 7),
    ],
    fields: [],
    tables: [{ k: 'charges', x0, x1, hTop: top, hBot: bot, bot: h - 55, head, sum: null, row: { h: 13, rule: grid, v: grid, end: grid, top: 1 }, cols: list.cols.map((c, i) => ({ x0: edges[i]!, x1: edges[i + 1]!, k: c.k, h: c.h, a: c.a, p: 3, s: S, c: black })) }],
  } as AccountsFace;
}

export async function generateMyReportListPdf(code: string, data: AccountsPdfData & { myReportList?: MyReportListData }): Promise<Blob> {
  const list = myReportListFor(code);
  if (!list) throw new Error(`No MY REPORTS list for ${code}`);
  const live = data.myReportList ?? { period: '', rows: [] };
  const rows = live.rows.map((r) => Object.fromEntries(list.cols.map((c, i) => [c.k, printCell(c, r[i] ?? '')])));
  return renderAccountsFace(myReportFace(code, list), buildAccountsValues({ ...data, finance: { text: { period: live.period }, rows } }));
}

/** The same rows as a workbook in the shape of the reference sheet. */
export function generateMyReportListXlsx(code: string, data: MyReportListData) {
  const list = myReportListFor(code);
  if (!list) throw new Error(`No MY REPORTS list for ${code}`);
  return generateMyReportXlsx(code.trim().toUpperCase(), data.rows, { cols: list.cols.map((c) => ({ width: c.w, align: c.a, money: MONEY.has(c.k) })), bold: Boolean(list.bold), fill: list.fill, headers: list.cols.map((c) => c.h.replace('(INR)', '').trim()) });
}

/** The rows as they are printed, for the on-screen table. */
export const printedRows = (code: string, data: MyReportListData): string[][] => {
  const cols = myReportListFor(code)?.cols ?? [];
  return data.rows.map((r) => r.map((v, i) => printCell(cols[i]!, v)));
};
