/** Accounts faces: definitions are lazy-loaded, one JSON file per reference. */
import routes from './accountsFaceRoutes.json';
import type { AccountsFace } from './accountsFace.types';
import { buildAccountsValues, type AccountsPdfData } from './buildAccountsValues';
import { renderAccountsFace } from './renderAccountsFace';

const FACES = import.meta.glob<{ default: AccountsFace }>('./faces/*.json');

/** Accounts report code -> validated face. Codes that are not listed keep their existing renderer. */
export function accountsFaceFor(code: string): string | undefined {
  const face = (routes as Record<string, string>)[String(code || '').trim().toUpperCase()];
  return face && `./faces/${face}.json` in FACES ? face : undefined;
}

export async function generateAccountsFacePdf(faceCode: string, data: AccountsPdfData): Promise<Blob> {
  const load = FACES[`./faces/${faceCode.trim().toUpperCase()}.json`];
  if (!load) throw new Error(`No Accounts face for ${faceCode}`);
  let face = (await load()).default;
  // Without a selected record a finance form prints blank, never invoice lines.
  const values = buildAccountsValues(face.finance && !data.finance ? { ...data, finance: { text: {}, rows: [] } } : data);
  // A format with its own tax number field does not repeat that number under the address.
  const taxIds = face.fields.filter((f) => f.k === 'billToGstin').sort((p, q) => p.y - q.y);
  if (taxIds.length && values.blocks.billTo) {
    const plain = (rows: string[]) => rows.filter((l) => !/^TRN No\. :/.test(l));
    values.blocks = { ...values.blocks, billTo: plain(values.blocks.billTo), billToAddress: plain(values.blocks.billToAddress ?? []) };
  }
  if (taxIds.length > 1) {
    const extra = taxIds.slice(0, -1);
    const label = (t: { t: string; x: number; y: number }) => /VAT|GST|TRN|TAX/i.test(t.t) && extra.some((f) => Math.abs(f.y - t.y) < 1.5 && t.x <= f.x);
    face = { ...face, fields: face.fields.filter((f) => !extra.includes(f)), texts: face.texts.filter((t) => !label(t)) };
  }
  // A form with its own container type box prints the type there only.
  if (face.fields.some((f) => f.k === 'containerType')) values.text = { ...values.text, container: values.text.containerNos ?? '' };
  if (face.taxLine) {
    // The tax is the last, bold line of the charges, so the lines above it print before tax.
    const tax = values.tables.tax.filter((r) => /[1-9]/.test(r.taxAmount ?? '')).map((r) => ({ _s: 'tax', description: r.taxLabel ?? '', currency: values.text.currencyCode ?? '', qty: '1', fcy: r.taxAmount ?? '', local: r.taxAmount ?? '' }));
    values.tables = { ...values.tables, charges: [...values.tables.charges, ...tax] };
    face = { ...face, tables: face.tables.map((t) => (t.k === 'charges' ? { ...t, styles: { ...t.styles, tax: { b: 1 } } } : t)) };
  }
  if (face.fields.some((f) => f.k === 'totalWordsUpper')) values.text = { ...values.text, totalWordsUpper: (values.text.totalWords ?? '').toUpperCase() };
  if (face.swap) values.tables = { ...values.tables, charges: values.tables.cargo, cargo: values.tables.charges };
  return renderAccountsFace(face, values);
}
