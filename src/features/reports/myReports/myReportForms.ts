/** MY REPORTS that are printed forms. Their layouts are measured from the Fresa references by tools/reports/my-reports/build-forms.mjs. */
import { PDFDocument } from 'pdf-lib';
import type { AccountsFace, AccountsRow, AccountsValues } from '../accounts/accountsFace.types';
import { buildAccountsValues, type AccountsPdfData } from '../accounts/buildAccountsValues';
import { renderAccountsFace } from '../accounts/renderAccountsFace';
import type { InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import { PLAIN_KEYS, plainFace } from './myReportPlainFace';

const FORMS = import.meta.glob<{ default: AccountsFace }>('./forms/*.json');

/** What one form prints. A form opened from a job may print one document for each of its shipments. */
export type MyReportForm = { text: Record<string, string>; blocks: Record<string, string[]>; tables: Partial<AccountsValues['tables']>; sums?: AccountsRow };

/** Two entries are listed under a short code as well; both are the same Fresa document. */
const SAME: Record<string, string> = {
  BOOKING_CONFIRMATION_REPORT_FORMAT_1: 'BOOKING_CONFIRMATION_REPORT_FORMAT_1_BOOKING_CONFIRMATION',
  BOOKING_CONFIRMATION_REPORT_FORMAT_2: 'BOOKING_CONFIRMATION_REPORT_FORMAT_2_BOOKING_CONFIRMATION',
};
/** The code whose layout and records a form uses. */
export const formCodeOf = (code: string) => { const c = String(code || '').trim().toUpperCase(); return SAME[c] ?? c; };
export const isMyReportForm = (code: string): boolean => `./forms/${formCodeOf(code)}.json` in FORMS;

export async function generateMyReportFormPdf(code: string, data: AccountsPdfData, forms: MyReportForm[] = [], logoUrl?: string): Promise<Blob> {
  const load = FORMS[`./forms/${formCodeOf(code)}.json`];
  if (!load) throw new Error(`No layout for ${code}`);
  const face = (await load()).default;
  return drawForms(() => face, data, forms, logoUrl);
}

/** An entry without a reference, drawn from its own block layout. */
export function generateMyReportPlainPdf(layout: InvoiceFormatUiLayout, data: AccountsPdfData, forms: MyReportForm[] = [], logoUrl?: string): Promise<Blob> {
  const rows = (list: AccountsRow[] = []) => list.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [PLAIN_KEYS[k] ?? k, v])));
  const goods = (t?: string) => (t ? `STC: ${t}` : '');
  const ready = forms.map((f) => ({ ...f, text: { ...f.text, layout: layout.name, goodsText: goods(f.text.goods) }, tables: { charges: rows(f.tables.charges) } }));
  return drawForms((form) => plainFace(layout, (k) => Boolean(form.text[k])), data, ready, logoUrl);
}

async function drawForms(faceOf: (form: MyReportForm) => AccountsFace, data: AccountsPdfData, forms: MyReportForm[], logoUrl?: string): Promise<Blob> {
  const own = buildAccountsValues({ ...data, finance: { text: {}, rows: [] } });
  // Company and print details come from the organisation; everything else from the records of the form only.
  const keep = Object.fromEntries(['companyName', 'printedBy', 'printedDate', 'companyAddressLine'].map((k) => [k, own.text[k] ?? '']));
  const baseOf = (face: AccountsFace) => Object.fromEntries(face.texts.flatMap((t) => [...t.t.matchAll(/\{(\w+)\}/g)].map((m) => [m[1]!, ''])).filter(([k]) => !/^pages?$/.test(k!)));
  const documents = forms.length ? forms : [{ text: {}, blocks: {}, tables: {} }];
  const blobs: Blob[] = [];
  for (const form of documents) {
    const face = faceOf(form);
    blobs.push(await renderAccountsFace(face, {
      text: { ...baseOf(face), ...keep, ...form.text }, blocks: { letterLines: own.blocks.letterLines ?? [], ...form.blocks }, sums: form.sums ?? {},
      tables: { charges: [], cargo: [], tax: [], os: [], osAging: [], ...form.tables }, logoUrl: logoUrl ?? own.logoUrl,
    }));
  }
  return joinPdfs(blobs);
}

/** One file with the pages of all documents. */
async function joinPdfs(blobs: Blob[]): Promise<Blob> {
  if (blobs.length === 1) return blobs[0]!;
  const out = await PDFDocument.create();
  for (const b of blobs) { const part = await PDFDocument.load(await b.arrayBuffer()); (await out.copyPages(part, part.getPageIndices())).forEach((p) => out.addPage(p)); }
  const bytes = await out.save();
  return new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
}
