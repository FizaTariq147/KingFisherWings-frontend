/**
 * Delivery orders, arrival notices and the pre-printed MAWB that had no layout of their own. Each face is
 * measured from its official reference by tools/reports/catalogue/build-catalogue-faces.mjs.
 */
import { PDFDocument } from 'pdf-lib';
import type { AccountsFace, AccountsValues, FaceText } from '../accounts/accountsFace.types';
import type { AccountsPdfData } from '../accounts/buildAccountsValues';
import { renderAccountsFace } from '../accounts/renderAccountsFace';
import { buildCatalogueValues } from './buildCatalogueValues';
import { code128BitString } from '../templates/referenceAccurate/code128Vector';
import { buildAirWaybillValues } from './buildAirWaybillValues';
import { buildHblValues, type HblPdfData } from './buildHblValues';

const FACES = import.meta.glob<{ default: AccountsFace }>('./faces/*.json');
/** House bills of lading measured by tools/reports/catalogue/build-hbl-faces.mjs. */
const HBL_FACES = import.meta.glob<{ default: AccountsFace }>('./hblFaces/*.json');

/** Second page of three drafts: every container with its seal and the totals. */
const SHEETS = import.meta.glob<{ default: AccountsFace }>('./hblSheets/*.json');

/** Listed under two codes for the same official document. */
const SAME: Record<string, string> = { FG_ARRIVAL_NOTICE_WITHOUT_CHARGES: 'FG_ARRIVALNOTICE_WITHOUT_CHG_RPM_REF_633' };
/** The courier receipt prints two copies on one sheet, this far apart. */
const COPIES = { code: 'DELIVERY_ORDER_REPORT_FORMAT_10', names: ['Customer Copy', 'Office Copy'], half: 418, step: 375 };

/** Report code -> face. Codes that are not listed keep their existing renderer. */
export function catalogueFaceFor(code: string): string | undefined {
  const c = String(code || '').trim().toUpperCase();
  const face = SAME[c] ?? c;
  return `./faces/${face}.json` in FACES || `./hblFaces/${face}.json` in HBL_FACES ? face : undefined;
}

const label = (t: string, x: number, y: number, s = 8, b = 1): FaceText => ({ t, x, y, w: 0, s, b, c: '#000000' });
const column = (k: string, h: string, x0: number, x1: number, a: 'l' | 'r' = 'l') => ({ k, h, x0, x1, a, p: 3, s: 7.5, c: '#000000' });
const rule = (x1: number, y1: number, x2: number, y2: number): AccountsFace['lines'][number] => [x1, y1, x2, y2, 0.5, '#000000'];
const COLUMNS = [column('container', 'Container No.', 30, 150), column('type', 'Type', 150, 230), column('sealNo', 'Seal No.', 230, 400), column('marks', 'Marks', 400, 565)];
/** The sheet a bill of lading refers to when its cargo does not fit the form. */
const ATTACHED: AccountsFace = {
  code: 'HBL_ATTACHED_LIST', w: 595, h: 842, letterBottom: 0, letter: null, logo: null, foot: { top: 815, bottom: 822, pinned: true }, rects: [],
  lines: [rule(30, 88, 565, 88), rule(30, 104, 565, 104), ...[30, 150, 230, 400, 565].map((x) => rule(x, 88, x, 104))],
  texts: [label('{companyName}', 30, 40, 11), label('ATTACHED LIST', 30, 56, 10), label('{documentNo}', 30, 72), label('Vessel / Voyage : {vesselVoyage}', 300, 72), label('DESCRIPTION OF GOODS', 30, 142), label('Page {page} of {pages}', 520, 819, 7, 0)],
  fields: [{ k: 'packagesGoods', x: 30, y: 158, mw: 530, s: 8, c: '#000000', a: 'l', n: 1, lh: 10.5, cap: 1, lim: 170 }],
  tables: [{ k: 'charges', x0: 30, x1: 565, hTop: 88, hBot: 104, bot: 120, cols: COLUMNS, head: COLUMNS.map((c) => ({ ...label(c.h, c.x0 + 3, 99, 7.5), w: c.x1 - c.x0 - 6 })), sum: null, row: { h: 16, rule: [0.5, '#000000'], v: [0.5, '#000000'], end: [0.5, '#000000'] } }],
};
const CARGO = new Set(['goodsText', 'packagesGoods', 'contLines', 'contSealLines', 'contSealMarks', 'contMarks', 'contType', 'container', 'marks', 'sealNo', 'goods', 'goodsDims', 'cartons']);
/** An air waybill Fresa lists as "Job House Record List Report Format-1". */
const MAWB_DRAFT_1 = 'JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1';
const HOUSE_AWB = /^HAWB_DRAFT_REPORT_FORMAT(_\d+)?$/;

/** The bars of the live number. Without a number the box stays empty. */
function withBarcode(face: AccountsFace, number: string | undefined): AccountsFace {
  const box = face.barcode;
  const bits = box && number ? code128BitString(number) : '';
  if (!box || !bits) return face;
  const unit = box.w / bits.length;
  const bars = [...bits.matchAll(/1+/g)].map((m): AccountsFace['rects'][number] => [box.x + m.index * unit, box.y, m[0].length * unit, box.h, '#000000']);
  return { ...face, rects: [...face.rects, ...bars] };
}

async function append(form: Blob, sheet: Blob): Promise<Blob> {
  const out = await PDFDocument.load(await form.arrayBuffer());
  const extra = await PDFDocument.load(await sheet.arrayBuffer());
  for (const p of await out.copyPages(extra, extra.getPageIndices())) out.addPage(p);
  const bytes = await out.save();
  return new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
}

/** The record holds one weight for the shipment: it stands on the row of a single container, else in the total only. */
async function containerSheet(sheet: AccountsFace, values: AccountsValues): Promise<Blob | undefined> {
  const cargo = values.tables.charges;
  if (!cargo.some((r) => r.container)) return undefined;
  const single = cargo.filter((r) => r.container).length === 1;
  const totals = cargo[0]!;
  const rows = cargo.map((r, i) => ({ no: String(i + 1), container: r.container ?? '', contSeal: r.contSeal ?? '', sealNo: r.sealNo ?? '', containerType: totals.containerType ?? '', ...(single ? { b1: totals.b1 ?? '', b21: totals.b21 ?? '', b2: totals.b2 ?? '', b3: totals.b3 ?? '', b4: totals.b4 ?? '' } : {}) }));
  const sums = { b1: totals.b1 ?? '', b21: totals.b1 ?? '', b2: totals.b2 ?? '', b3: single ? '' : (totals.b3 ?? ''), b4: totals.b4 ?? '' };
  if (single && sheet.tables[0]!.cols.some((c) => c.k === 'b21')) sums.b4 = '';
  return renderAccountsFace(sheet, { ...values, tables: { ...values.tables, charges: rows }, sums });
}

async function generateHblFacePdf(face: AccountsFace, data: HblPdfData): Promise<Blob> {
  const values = hblValues(face, data);
  const form = await generateHblForm(withBarcode(face, values.text.house), data, values);
  const sheet = SHEETS[`./hblSheets/${face.code}.json`];
  const containers = sheet && (await containerSheet((await sheet()).default, values));
  return containers ? append(form, containers) : form;
}

function hblValues(face: AccountsFace, data: HblPdfData): AccountsValues {
  if (HOUSE_AWB.test(face.code)) return buildAirWaybillValues(data);
  const own = buildHblValues(data);
  const documentNo = face.code === MAWB_DRAFT_1 ? `AWB No. : ${own.text.mawb ?? ''}` : `B/L No. : ${own.text.house ?? ''}`;
  return { ...own, text: { ...own.text, documentNo } };
}

function attachedList(data: HblPdfData, values: AccountsValues): Promise<Blob> {
  const containers = String(data.containerNo ?? '').split(/[,;\n]+/).map((c) => c.trim()).filter(Boolean);
  const rows = values.tables.charges.map((r, i) => ({ container: containers[i] ?? r.container ?? '', type: i ? '' : (values.text.containerType ?? ''), sealNo: r.sealNo ?? '', marks: i ? '' : (values.text.marks ?? '') }));
  return renderAccountsFace(ATTACHED, { ...values, tables: { ...values.tables, charges: rows } });
}

/** For a bill of lading drawn elsewhere: adds the sheet with every container and the full description. */
export async function appendAttachedCargo(form: Blob, data: HblPdfData): Promise<Blob> {
  const own = buildHblValues(data);
  return append(form, await attachedList(data, { ...own, text: { ...own.text, documentNo: `B/L No. : ${own.text.house ?? ''}` } }));
}

async function generateHblForm(face: AccountsFace, data: HblPdfData, values: AccountsValues): Promise<Blob> {
  const cut = new Set<string>();
  const page = await renderAccountsFace(face, { ...values, onCut: (k) => { if (CARGO.has(k)) cut.add(k); } });
  if (!cut.size) return page;
  const note = 'AS PER ATTACHED LIST';
  const short = (from: Record<string, string>) => Object.fromEntries(Object.entries(from).map(([k, v]) => [k, cut.has(k) ? note : v]));
  const blocks = Object.fromEntries(Object.entries(values.blocks).map(([k, v]) => [k, cut.has(k) ? [note] : v]));
  const [form, list] = await Promise.all([renderAccountsFace(face, { ...values, text: short(values.text), blocks }), attachedList(data, values)]);
  return append(form, list);
}

export async function generateCatalogueFacePdf(faceCode: string, data: AccountsPdfData): Promise<Blob> {
  const hbl = HBL_FACES[`./hblFaces/${faceCode}.json`];
  if (hbl) return generateHblFacePdf((await hbl()).default, data);
  const load = FACES[`./faces/${faceCode}.json`];
  if (!load) throw new Error(`No catalogue face for ${faceCode}`);
  const face = (await load()).default;
  if (faceCode === MAWB_DRAFT_1 || HOUSE_AWB.test(faceCode)) return generateHblFacePdf(face, data);
  const values = buildCatalogueValues(data);
  if (faceCode !== COPIES.code) return renderAccountsFace(face, values);

  const [first, second] = await Promise.all(COPIES.names.map((copyName) => renderAccountsFace(face, { ...values, text: { ...values.text, copyName } })));
  const out = await PDFDocument.load(await first!.arrayBuffer());
  const page = out.getPage(0);
  const { width, height } = page.getSize();
  const copy = (await PDFDocument.load(await second!.arrayBuffer())).getPage(0);
  const part = await out.embedPage(copy, { left: 0, right: width, bottom: height - COPIES.half, top: height - 45 });
  page.drawPage(part, { x: 0, y: height - COPIES.half - COPIES.step });
  // Cut here.
  page.drawLine({ start: { x: 50, y: height - 425 }, end: { x: 545, y: height - 425 }, thickness: 1.5, dashArray: [10, 6] });
  const bytes = await out.save();
  return new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
}
