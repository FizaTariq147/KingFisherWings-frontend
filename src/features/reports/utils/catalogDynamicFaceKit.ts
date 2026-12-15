import { rgb, type PDFDocument, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import type { EmbeddedPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

/**
 * Shared primitives for dedicated "growing cell" catalogue faces
 * (Arrival Confirmation family, Cargo Manifest, Carting Confirmation).
 * Nothing here truncates body text: cells wrap, rows grow, tables break pages
 * (and slice a single oversized row) instead of clipping.
 */

export const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
export const NAVY_DEEP = rgb(10 / 255, 41 / 255, 66 / 255);
export const CYAN = rgb(154 / 255, 215 / 255, 255 / 255);
export const ACCENT_BLUE = rgb(5 / 255, 135 / 255, 202 / 255);
export const ORANGE = rgb(247 / 255, 162 / 255, 28 / 255);
export const RED = rgb(222 / 255, 31 / 255, 38 / 255);
export const INK = rgb(0.08, 0.08, 0.08);
export const MUTED = rgb(0.32, 0.32, 0.32);
export const RULE = rgb(0.12, 0.12, 0.12);
export const WHITE = rgb(1, 1, 1);
export const PANEL_BLUE = rgb(0.89, 0.95, 0.99);
export const PANEL_GREY = rgb(0.93, 0.94, 0.95);
export const FILL_GREY = rgb(0.953, 0.953, 0.953);

export type Align = 'l' | 'r' | 'c';
export type Fonts = { font: PDFFont; bold: PDFFont };

export function measure(font: PDFFont, text: string, size: number): number {
  if (!text) return 0;
  return font.widthOfTextAtSize(text, size);
}

/** Footer-only helper (fixed chrome); body text must use wrapLines. */
export function fitText(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
  minSize = 5,
): { text: string; size: number } {
  if (!text || maxWidth <= 0) return { text: '', size };
  let s = size;
  while (s > minSize && measure(font, text, s) > maxWidth) s -= 0.25;
  if (measure(font, text, s) <= maxWidth) return { text, size: s };
  let out = text;
  while (out.length > 1 && measure(font, `${out}...`, s) > maxWidth) out = out.slice(0, -1);
  return { text: `${out}...`, size: s };
}

/**
 * Greedy word wrap on /\s+/ with hard-break for single words wider than the cell.
 * Explicit line breaks in the source are preserved. Never drops text.
 */
export function wrapLines(font: PDFFont, text: string | undefined | null, size: number, maxWidth: number): string[] {
  if (!text || maxWidth <= 0) return [];
  const out: string[] = [];
  for (const rawPara of String(text).split(/\r?\n/)) {
    const para = safePdfText(rawPara, '').replace(/\s+/g, ' ').trim();
    if (!para) continue;
    let current = '';
    for (const word of para.split(/\s+/)) {
      const next = current ? `${current} ${word}` : word;
      if (measure(font, next, size) <= maxWidth) {
        current = next;
        continue;
      }
      if (current) {
        out.push(current);
        current = '';
      }
      if (measure(font, word, size) <= maxWidth) {
        current = word;
        continue;
      }
      let rest = word;
      while (rest) {
        let take = rest.length;
        while (take > 1 && measure(font, rest.slice(0, take), size) > maxWidth) take -= 1;
        const piece = rest.slice(0, take);
        rest = rest.slice(take);
        if (rest) out.push(piece);
        else current = piece;
      }
    }
    if (current) out.push(current);
  }
  return out;
}

export function parseNum(raw: string | undefined | null): number {
  if (!raw) return 0;
  const n = Number(String(raw).replace(/,/g, '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export function formatNum(n: number, digits = 3): string {
  if (!n) return '';
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** Drop any demo text that identifies Fresa. */
export function scrubFresa(text: string | undefined | null): string {
  const v = safePdfText(text || '', '').trim();
  return /fresa/i.test(v) ? '' : v;
}

export function cleanLines(lines: string[] | undefined | null): string[] {
  return (lines || []).map((l) => safePdfText(l || '', '').trim()).filter(Boolean);
}

export function formatPrintedDate(data: InvoiceFormatPdfData): string {
  return safePdfText(
    data.printedDate ||
      new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
    '',
  );
}

export type OrgBlock = {
  company: string;
  address: string;
  phone: string;
  email: string;
  web: string;
  logoUrl: string;
};

/** Org letterhead from data first, then the organization profile. Never Fresa. */
export async function resolveOrgBlock(
  data: InvoiceFormatPdfData,
  options: { logoUrl?: string } = {},
): Promise<OrgBlock> {
  const chrome = await resolveReportOrgChrome().catch(() => null);
  const pick = (a?: string, b?: string) => scrubFresa(a?.trim() || b?.trim() || '');
  return {
    company: pick(data.companyName, chrome?.company),
    address: pick(data.companyAddress, chrome?.address),
    phone: pick(data.companyPhone, chrome?.phone),
    email: pick(data.companyEmail, chrome?.email),
    web: pick(data.companyWeb, chrome?.web),
    logoUrl:
      options.logoUrl?.trim() ||
      data.logoUrl?.trim() ||
      chrome?.logoUrl?.trim() ||
      resolveCommercialPdfLogoUrl() ||
      '',
  };
}

/** Org letterhead: logo left, company block right. Returns y just below it. */
export function drawLetterhead(
  page: PDFPage,
  logo: EmbeddedPdfLogo,
  org: OrgBlock,
  fonts: Fonts,
  geo: { pageW: number; margin: number; top: number; logoMaxW?: number; logoMaxH?: number; companyMaxW?: number },
): number {
  const { font, bold } = fonts;
  const logoMaxW = geo.logoMaxW ?? 100;
  const logoMaxH = geo.logoMaxH ?? 42;
  let lw = logo.width;
  let lh = logo.height;
  if (logo.image) {
    if (lw > logoMaxW) {
      const s = logoMaxW / lw;
      lw *= s;
      lh *= s;
    }
    if (lh > logoMaxH) {
      const s = logoMaxH / lh;
      lw *= s;
      lh *= s;
    }
    page.drawImage(logo.image, { x: geo.margin, y: geo.top - lh, width: lw, height: lh });
  }
  const maxW = geo.companyMaxW ?? Math.min(280, (geo.pageW - geo.margin * 2) * 0.55);
  const right = geo.pageW - geo.margin;
  let ry = geo.top - 2;
  if (org.company) {
    for (const line of wrapLines(bold, org.company.toUpperCase(), 12, maxW)) {
      page.drawText(line, { x: right - measure(bold, line, 12), y: ry - 12, size: 12, font: bold, color: NAVY });
      ry -= 13;
    }
    ry -= 2;
  }
  const detail = [
    org.address,
    org.web ? `WEB : ${org.web}` : '',
    org.phone ? `PHONE: ${org.phone}` : '',
    org.email ? `EMAIL: ${org.email}` : '',
  ].filter(Boolean);
  for (const raw of detail) {
    for (const line of wrapLines(font, raw, 7, maxW)) {
      page.drawText(line, { x: right - measure(font, line, 7), y: ry - 7, size: 7, font, color: MUTED });
      ry -= 9;
    }
  }
  return Math.min(geo.top - (logo.image ? lh : 0), ry) - 8;
}

/**
 * Slim repeating header for continuation pages: org name left, "{title}
 * (continued)" right, cyan rule. Returns the y where body content resumes.
 */
export function drawContinuationHeader(
  page: PDFPage,
  org: OrgBlock,
  fonts: Fonts,
  title: string,
  geo: { pageW: number; pageH: number; margin: number; inset: number },
): number {
  const { bold } = fonts;
  const top = geo.pageH - geo.inset - 12;
  const right = geo.pageW - geo.margin;
  const cont = `${title} (continued)`;
  const contW = measure(bold, cont, 8);
  if (org.company) {
    const nameW = Math.max(40, right - geo.margin - contW - 12);
    const name = wrapLines(bold, org.company.toUpperCase(), 9, nameW)[0] || '';
    page.drawText(name, { x: geo.margin, y: top - 9, size: 9, font: bold, color: NAVY });
  }
  page.drawText(cont, { x: right - contW, y: top - 9, size: 8, font: bold, color: INK });
  page.drawLine({
    start: { x: geo.margin, y: top - 16 },
    end: { x: right, y: top - 16 },
    thickness: 0.7,
    color: CYAN,
  });
  return top - 24;
}

/** navy | orange | red bar with Printed By / date / Powered by KingFisher Wings. */
export function drawBarFooter(
  page: PDFPage,
  fonts: Fonts,
  geo: { x: number; width: number; y: number; h: number },
  texts: { left: string; mid: string; right: string },
): void {
  const { font } = fonts;
  const navyW = geo.width * 0.34;
  const orangeW = geo.width * 0.26;
  const redW = geo.width - navyW - orangeW;
  page.drawRectangle({ x: geo.x, y: geo.y, width: navyW, height: geo.h, color: NAVY });
  page.drawRectangle({ x: geo.x + navyW, y: geo.y, width: orangeW, height: geo.h, color: ORANGE });
  page.drawRectangle({ x: geo.x + navyW + orangeW, y: geo.y, width: redW, height: geo.h, color: RED });
  const size = 6.5;
  const ty = geo.y + (geo.h - size) / 2 + 1;
  const l = fitText(font, texts.left, size, navyW - 10);
  page.drawText(l.text, { x: geo.x + 5, y: ty, size: l.size, font, color: WHITE });
  const m = fitText(font, texts.mid, size, orangeW - 10);
  page.drawText(m.text, {
    x: geo.x + navyW + (orangeW - measure(font, m.text, m.size)) / 2,
    y: ty,
    size: m.size,
    font,
    color: WHITE,
  });
  const r = fitText(font, texts.right, size, redW - 10);
  page.drawText(r.text, {
    x: geo.x + geo.width - measure(font, r.text, r.size) - 5,
    y: ty,
    size: r.size,
    font,
    color: WHITE,
  });
}

// ─────────────────────────────── page flow ────────────────────────────────

export type FlowOptions = {
  pdf: PDFDocument;
  pageSize: [number, number];
  /** Border inset; 0 = no border. */
  inset: number;
  /** Lowest y that body content may reach (above the footer bar). */
  floor: number;
  /** Draws the repeating header on continuation pages; returns the new y. */
  continuationHeader: (page: PDFPage, index: number) => number;
};

export class PdfFlow {
  readonly pages: PDFPage[] = [];
  page!: PDFPage;
  y = 0;
  /** True right after an automatic page break (nothing but the header drawn). */
  fresh = false;

  private readonly o: FlowOptions;

  constructor(options: FlowOptions) {
    this.o = options;
  }

  get floor(): number {
    return this.o.floor;
  }

  private addPage(): PDFPage {
    const page = this.o.pdf.addPage(this.o.pageSize);
    if (this.o.inset > 0) {
      page.drawRectangle({
        x: this.o.inset,
        y: this.o.inset,
        width: this.o.pageSize[0] - this.o.inset * 2,
        height: this.o.pageSize[1] - this.o.inset * 2,
        borderColor: RULE,
        borderWidth: 1,
      });
    }
    this.pages.push(page);
    this.page = page;
    return page;
  }

  begin(firstHeader: (page: PDFPage) => number): void {
    const page = this.addPage();
    this.y = firstHeader(page);
    this.fresh = false;
  }

  breakPage(): void {
    const page = this.addPage();
    this.y = this.o.continuationHeader(page, this.pages.length - 1);
    this.fresh = true;
  }

  /** Start a new page when `h` does not fit (no-op on a fresh page). */
  ensure(h: number): void {
    if (this.y - h < this.o.floor && !this.fresh) this.breakPage();
  }

  consume(h: number, keepFresh = false): void {
    this.y -= h;
    if (!keepFresh) this.fresh = false;
  }
}

// ─────────────────────────────── tables ───────────────────────────────────

export type TableStyle = {
  x: number;
  widths: number[];
  headerFill?: RGB;
  headerInk: RGB;
  border: RGB;
  size: number;
  hdrSize: number;
  lineH: number;
  hdrLineH: number;
  padX: number;
  padY: number;
  align: Align[];
};

export type TableRow = { cells: string[]; bold?: boolean; fill?: RGB };

function drawCellLines(
  page: PDFPage,
  lines: string[],
  font: PDFFont,
  size: number,
  lineH: number,
  colX: number,
  colW: number,
  padX: number,
  topY: number,
  padY: number,
  align: Align,
  color: RGB,
): void {
  lines.forEach((line, li) => {
    const tw = measure(font, line, size);
    const x =
      align === 'r' ? colX + colW - padX - tw : align === 'c' ? colX + (colW - tw) / 2 : colX + padX;
    page.drawText(line, { x, y: topY - padY - size - li * lineH + (lineH - size - 1) / 2, size, font, color });
  });
}

/**
 * Bordered grid table. Rows grow with wrapped text; when a row does not fit it
 * moves to the next page (header repeats), and a row taller than a whole page is
 * sliced across pages line by line — nothing is ever truncated.
 */
export function drawTable(
  flow: PdfFlow,
  style: TableStyle,
  headers: string[] | null,
  rows: TableRow[],
  fonts: Fonts,
): void {
  const { font, bold } = fonts;
  const { widths, padX, padY } = style;
  const totalW = widths.reduce((a, b) => a + b, 0);
  const inner = widths.map((w) => Math.max(4, w - padX * 2));
  const prepHeader = headers ? headers.map((h, i) => wrapLines(bold, h, style.hdrSize, inner[i]!)) : null;
  const hdrH = prepHeader
    ? padY * 2 + Math.max(1, ...prepHeader.map((l) => l.length)) * style.hdrLineH
    : 0;

  const drawHeader = () => {
    if (!prepHeader) return;
    flow.ensure(hdrH + style.lineH + padY * 2);
    const page = flow.page;
    const top = flow.y;
    if (style.headerFill) {
      page.drawRectangle({ x: style.x, y: top - hdrH, width: totalW, height: hdrH, color: style.headerFill });
    }
    page.drawRectangle({
      x: style.x,
      y: top - hdrH,
      width: totalW,
      height: hdrH,
      borderColor: style.border,
      borderWidth: 0.6,
    });
    let x = style.x;
    prepHeader.forEach((lines, i) => {
      if (i > 0) {
        page.drawLine({
          start: { x, y: top - hdrH },
          end: { x, y: top },
          thickness: 0.4,
          color: style.border,
        });
      }
      drawCellLines(page, lines, bold, style.hdrSize, style.hdrLineH, x, widths[i]!, padX, top, padY, 'l', style.headerInk);
      x += widths[i]!;
    });
    flow.consume(hdrH, true);
  };

  const drawChunk = (row: TableRow, lines: string[][], count: number) => {
    const h = count * style.lineH + padY * 2;
    const page = flow.page;
    const top = flow.y;
    if (row.fill) {
      page.drawRectangle({ x: style.x, y: top - h, width: totalW, height: h, color: row.fill });
    }
    page.drawRectangle({
      x: style.x,
      y: top - h,
      width: totalW,
      height: h,
      borderColor: style.border,
      borderWidth: 0.55,
    });
    let x = style.x;
    lines.forEach((cellLines, i) => {
      if (i > 0) {
        page.drawLine({ start: { x, y: top - h }, end: { x, y: top }, thickness: 0.4, color: style.border });
      }
      drawCellLines(
        page,
        cellLines.slice(0, count),
        row.bold ? bold : font,
        style.size,
        style.lineH,
        x,
        widths[i]!,
        padX,
        top,
        padY,
        style.align[i] ?? 'l',
        INK,
      );
      x += widths[i]!;
    });
    flow.consume(h);
  };

  drawHeader();
  for (const row of rows) {
    const cells = widths.map((_, i) => row.cells[i] ?? '');
    let lines = cells.map((c, i) => wrapLines(row.bold ? bold : font, c, style.size, inner[i]!));
    let total = Math.max(1, ...lines.map((l) => l.length));
    // Bounded: each pass either draws, breaks the page, or slices ≥1 line.
    for (let guard = 0; guard < 10_000 && total > 0; guard += 1) {
      const maxFit = Math.floor((flow.y - flow.floor - padY * 2) / style.lineH);
      if (total <= maxFit || (flow.fresh && total <= Math.max(1, maxFit))) {
        drawChunk(row, lines, total);
        break;
      }
      if (!flow.fresh) {
        flow.breakPage();
        drawHeader();
        continue;
      }
      const take = Math.max(1, maxFit);
      drawChunk(row, lines, take);
      lines = lines.map((l) => l.slice(take));
      total -= take;
      flow.breakPage();
      drawHeader();
    }
  }
}

// ─────────────────────────────── paragraphs ───────────────────────────────

export function drawParagraph(
  flow: PdfFlow,
  text: string,
  o: { font: PDFFont; size: number; x: number; width: number; lineH: number; color?: RGB; gap?: number },
): void {
  const lines = wrapLines(o.font, text, o.size, o.width);
  for (const line of lines) {
    flow.ensure(o.lineH);
    flow.page.drawText(line, { x: o.x, y: flow.y - o.size, size: o.size, font: o.font, color: o.color ?? INK });
    flow.consume(o.lineH);
  }
  if (lines.length && o.gap) flow.consume(o.gap);
}

// ─────────────────────────────── label grids ──────────────────────────────

export type GridStyle = {
  x: number;
  width: number;
  cols: number;
  size: number;
  lineH: number;
  padY: number;
  fill?: RGB;
  border?: RGB;
  /** Right-align labels against their value (Fresa field grid look). */
  labelRight: boolean;
  /** Label column width; computed from labels when omitted. */
  labelW?: number;
  gap?: number;
};

/**
 * Label : value grid. Each row is as tall as its tallest wrapped cell; fully
 * empty cells keep their label (matches the Fresa pins).
 */
export function drawFieldGrid(
  flow: PdfFlow,
  style: GridStyle,
  pairs: Array<[string, string]>,
  fonts: Fonts,
): void {
  const { font, bold } = fonts;
  const cols = Math.max(1, style.cols);
  const colW = style.width / cols;
  const gap = style.gap ?? 6;
  const labelTexts = pairs.map(([k]) => `${k} :`);
  const wanted = Math.max(0, ...labelTexts.map((t) => measure(bold, t, style.size))) + 4;
  const labelW = style.labelW ?? Math.min(colW * 0.46, wanted);
  const valueW = Math.max(20, colW - labelW - gap - 8);

  for (let i = 0; i < pairs.length; i += cols) {
    const cells = pairs.slice(i, i + cols).map(([k, v]) => ({
      label: wrapLines(bold, `${k} :`, style.size, labelW),
      value: wrapLines(font, v, style.size, valueW),
    }));
    const n = Math.max(1, ...cells.map((c) => Math.max(c.label.length, c.value.length)));
    const h = n * style.lineH + style.padY * 2;
    flow.ensure(h);
    const page = flow.page;
    const top = flow.y;
    if (style.fill) {
      page.drawRectangle({ x: style.x, y: top - h, width: style.width, height: h, color: style.fill });
    }
    if (style.border) {
      page.drawLine({ start: { x: style.x, y: top - h }, end: { x: style.x, y: top }, thickness: 0.5, color: style.border });
      page.drawLine({
        start: { x: style.x + style.width, y: top - h },
        end: { x: style.x + style.width, y: top },
        thickness: 0.5,
        color: style.border,
      });
    }
    cells.forEach((cell, ci) => {
      const cx = style.x + ci * colW;
      cell.label.forEach((line, li) => {
        const tw = measure(bold, line, style.size);
        page.drawText(line, {
          x: style.labelRight ? cx + 4 + labelW - tw : cx + 4,
          y: top - style.padY - style.size - li * style.lineH,
          size: style.size,
          font: bold,
          color: INK,
        });
      });
      cell.value.forEach((line, li) => {
        page.drawText(line, {
          x: cx + 4 + labelW + gap,
          y: top - style.padY - style.size - li * style.lineH,
          size: style.size,
          font,
          color: INK,
        });
      });
    });
    flow.consume(h);
  }
}

/**
 * Side-by-side party blocks (label + wrapped lines). Row grows with the
 * tallest block.
 */
export function drawPartyRow(
  flow: PdfFlow,
  o: {
    x: number;
    width: number;
    size: number;
    lineH: number;
    padY: number;
    fill?: RGB;
    labelW: number;
    parties: Array<[string, string]>;
  },
  fonts: Fonts,
): void {
  const { font, bold } = fonts;
  const colW = o.width / o.parties.length;
  const valueW = Math.max(20, colW - o.labelW - 12);
  const cells = o.parties.map(([k, v]) => ({
    label: wrapLines(bold, `${k} :`, o.size, o.labelW),
    value: wrapLines(font, v, o.size, valueW),
  }));
  const n = Math.max(1, ...cells.map((c) => Math.max(c.label.length, c.value.length)));
  const h = n * o.lineH + o.padY * 2;
  flow.ensure(h);
  const page = flow.page;
  const top = flow.y;
  if (o.fill) page.drawRectangle({ x: o.x, y: top - h, width: o.width, height: h, color: o.fill });
  cells.forEach((cell, ci) => {
    const cx = o.x + ci * colW + 4;
    cell.label.forEach((line, li) => {
      const tw = measure(bold, line, o.size);
      page.drawText(line, { x: cx + o.labelW - tw, y: top - o.padY - o.size - li * o.lineH, size: o.size, font: bold, color: INK });
    });
    cell.value.forEach((line, li) => {
      page.drawText(line, { x: cx + o.labelW + 6, y: top - o.padY - o.size - li * o.lineH, size: o.size, font, color: INK });
    });
  });
  flow.consume(h);
}

export function drawTitleBand(
  flow: PdfFlow,
  o: {
    x: number;
    width: number;
    text: string;
    fill: RGB;
    ink: RGB;
    border?: RGB;
    size: number;
    bold: PDFFont;
    gapAfter?: number;
  },
): void {
  const lines = wrapLines(o.bold, o.text, o.size, o.width - 16);
  const lh = o.size + 3;
  const h = Math.max(1, lines.length) * lh + 10;
  flow.ensure(h);
  const page = flow.page;
  const top = flow.y;
  page.drawRectangle({ x: o.x, y: top - h, width: o.width, height: h, color: o.fill });
  if (o.border) {
    page.drawRectangle({ x: o.x, y: top - h, width: o.width, height: h, borderColor: o.border, borderWidth: 0.6 });
  }
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: o.x + (o.width - measure(o.bold, line, o.size)) / 2,
      y: top - 5 - o.size - i * lh + 1,
      size: o.size,
      font: o.bold,
      color: o.ink,
    });
  });
  flow.consume(h + (o.gapAfter ?? 6));
}

export function normKey(label: string): string {
  return label.toLowerCase().replace(/[\s.:]+/g, '');
}
