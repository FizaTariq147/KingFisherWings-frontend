/** Reads a generated PDF back and lists every defect found. Test use only. */
// @ts-expect-error build tool without type declarations
import { readReference } from '../../../../../tools/reports/accounts/read-reference.mjs';
import type { AccountsCase } from './accountsCases';

type Word = { t: string; x: number; e: number };
type Page = { pages: number; width: number; height: number; runs: Array<{ y: number; s: number; t: string; c: string; words: Word[] }>; lines: Array<{ x1: number; y1: number; x2: number; y2: number }>; rects: Array<{ x: number; y: number; w: number; h: number; c: string }> };
const light = (c: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return (r! * 299 + g! * 587 + b! * 114) / 1000; };
const SAMPLE = /fresa|DEMOCLIE|shanmugam|parthiban|kavitha|BOMINV|MAAINV|INV1800|4G LOGISTICS|MANNARGUDI|NUNGAMBAKKAM|PORT BLAIR|TTNU0712894|TEMU6105051|SAI SHAHI/i;

export function checkAccountsPdf(bytes: Uint8Array, c: AccountsCase): string[] {
  const issues: string[] = [];
  const pages: Page[] = [];
  let count = 1;
  for (let i = 0; i < count; i += 1) { const p = readReference(bytes, i) as Page; count = p.pages; pages.push(p); }
  const squash = (t: string) => t.replace(/\s+/g, '').toLowerCase();
  const words = pages.flatMap((p) => p.runs.flatMap((r) => r.words.map((w) => w.t)));
  const all = squash(words.join(''));
  if (SAMPLE.test(words.join(' '))) issues.push('reference sample data printed');
  if (!words.some((w) => w.includes(c.total))) issues.push(`total ${c.total} missing`);
  for (let i = 1; i <= c.lines; i += 1) if (!all.includes(`zl${String(i).padStart(2, '0')}`)) issues.push(`charge line ${i} missing`);
  // A wrapped name may share its rows with a neighbouring field, so each word is looked up on its own.
  for (const w of c.customer.split(' ').filter(Boolean)) if (!all.includes(w.toLowerCase())) issues.push(`customer word "${w}" missing`);
  if (/undefined|\bNaN\b|\[object/.test(words.join(" "))) issues.push("undefined or NaN printed");
  const taxId = String(c.data.billToGstin ?? '');
  if (taxId && pages.some((p) => p.runs.reduce((n, r) => n + r.words.filter((w) => w.t.includes(taxId)).length, 0) > 1)) issues.push('customer tax number printed twice');
  if (words.some((w) => /^\d{1,2}-([A-Z]{3}-)?$/i.test(w))) issues.push('date split over two lines');
  if (c.multiPage && count < 2) issues.push('expected more than one page');
  pages.forEach((p, n) => {
    for (const r of p.runs) {
      const [x, y] = [(r.words[0]!.x + r.words[r.words.length - 1]!.e) / 2, r.y - r.s * 0.3];
      const under = p.rects.filter((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h).pop();
      if (r.t && Math.abs(light(r.c) - light(under?.c ?? '#ffffff')) < 40) issues.push(`page ${n + 1}: "${r.t}" cannot be seen on its background`);
    }
    const boxes = p.runs.flatMap((r) => r.words.map((w) => ({ t: w.t, x0: w.x, x1: w.e, y0: r.y - r.s * 0.68, y1: r.y + r.s * 0.12 }))).filter((b) => b.t.trim() && !/[\u0600-\u06FF\uFB50-\uFEFF]/.test(b.t));
    if (boxes.length < 5) issues.push(`page ${n + 1} is blank`);
    boxes.forEach((a, i) => {
      if (a.x0 < 2 || a.x1 > p.width - 2 || a.y0 < 2 || a.y1 > p.height - 2) issues.push(`page ${n + 1}: "${a.t}" off page`);
      for (let j = i + 1; j < boxes.length; j += 1) {
        const b = boxes[j]!;
        if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 1) issues.push(`page ${n + 1}: "${a.t}" overlaps "${b.t}"`);
      }
      for (const l of p.lines) {
        if (Math.abs(l.x1 - l.x2) < 0.5 && l.x1 > a.x0 + 1.2 && l.x1 < a.x1 - 1.2 && l.y1 < a.y1 - 1 && l.y2 > a.y0 + 1) { issues.push(`page ${n + 1}: "${a.t}" crosses a vertical rule`); break; }
        if (Math.abs(l.y1 - l.y2) < 0.5 && l.y1 > a.y0 + 1 && l.y1 < a.y1 - 1 && l.x1 < a.x1 - 1 && l.x2 > a.x0 + 1) { issues.push(`page ${n + 1}: "${a.t}" crosses a horizontal rule`); break; }
      }
    });
  });
  return [...new Set(issues)];
}
