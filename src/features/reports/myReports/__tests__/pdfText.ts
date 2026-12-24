/** Reads the printed text of a PDF back, with its position, for the MY REPORTS tests. */
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

type Piece = { str: string; transform: number[]; width: number };
export async function readPages(bytes: Uint8Array) {
  const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  const read = await Promise.all(Array.from({ length: doc.numPages }, async (_, i) => {
    const p = await doc.getPage(i + 1);
    const items = ((await p.getTextContent()).items as Piece[]).filter((t) => t.str.trim());
    return { text: items.map((t) => t.str).join(' ').replace(/\s+/g, ' '), items, w: p.view[2]!, h: p.view[3]! };
  }));
  await doc.destroy();
  return read;
}
export type Page = Awaited<ReturnType<typeof readPages>>[number];
/** Text printed over other text, or outside the page. */
export const faults = (ps: Page[]) => ps.flatMap((p, n) => {
  const box = p.items.map((t) => ({ t: t.str, x0: t.transform[4]!, x1: t.transform[4]! + t.width, y: t.transform[5]!, s: Math.hypot(t.transform[2]!, t.transform[3]!) }));
  const out = box.filter((b) => b.x0 < 5 || b.x1 > p.w - 5 || b.y < 5 || b.y > p.h - 5).map((b) => `p${n + 1} outside: ${b.t}`);
  box.forEach((a, i) => box.slice(i + 1).forEach((b) => { if (Math.abs(a.y - b.y) < Math.min(a.s, b.s) * 0.62 && Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1) out.push(`p${n + 1} overlap: ${a.t} | ${b.t}`); }));
  return out;
});
export const squash = (t: string) => t.replace(/\s+/g, '').toUpperCase();
export const has = (ps: Page[], ...want: string[]) => { const all = squash(ps.map((p) => p.text).join(' ')); return want.filter((w) => !all.includes(squash(w))); };
