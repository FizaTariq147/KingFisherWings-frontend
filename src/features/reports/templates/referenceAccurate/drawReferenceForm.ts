import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { resolveCommercialPdfLogoUrl } from '../../constants/reportBranding.constants';
import { isFresaIdentityText } from '../official/officialBranding';
import type { OfficialMeasuredFace } from '../official/officialFace.types';
import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import { code128BitString } from './code128Vector';

export type PlacedText = {
  text: string;
  x: number;
  y: number;
  size: number;
  bold?: boolean;
  /** Numeric columns. Uses Courier so the digits stay monospaced. */
  mono?: boolean;
  /** `right`/`center` treat `x` as the edge or midpoint (letterhead / title band). */
  align?: 'left' | 'right' | 'center';
  /** Footer bar chrome sits on navy/orange/red fills — use white ink. */
  color?: 'ink' | 'white';
};

export type ReferenceBarcodeBox = {
  value: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

/** Solid chrome painted after face fills (repairs split title/footer bars). */
export type ReferenceChromeRect = {
  x: number;
  y: number;
  width: number;
  height: number;
  r: number;
  g: number;
  b: number;
  /** When set, draws a stroked box instead of a fill. */
  stroke?: boolean;
  strokeWidth?: number;
};

export type ReferenceChromeLine = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  r?: number;
  g?: number;
  b?: number;
  width?: number;
};

function ink(r = 20, g = 20, b = 24) {
  return rgb(Math.min(1, r / 255), Math.min(1, g / 255), Math.min(1, b / 255));
}

/** pdf-lib standard fonts only encode WinAnsi. */
export function pdfSafe(value: string): string {
  return String(value || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function plainLabel(text: string): string {
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stackLines(
  lines: Array<string | undefined> | undefined,
  x: number,
  y: number,
  size: number,
  step: number,
  max = 4,
  align: 'left' | 'right' | 'center' = 'left',
): PlacedText[] {
  return (lines || [])
    .map((line) => pdfSafe(line || ''))
    .filter(Boolean)
    .slice(0, max)
    .map((text, index) => ({ text, x, y: y - index * step, size, align }));
}

/** Helvetica widths, units per 1000 em. Format-1 draws with Helvetica. */
const HELVETICA_WIDTHS: Record<string, number> = {
  ' ': 278, '!': 278, '"': 355, '#': 556, '$': 556, '%': 889, '&': 667, "'": 191,
  '(': 333, ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278,
  '0': 556, '1': 556, '2': 556, '3': 556, '4': 556, '5': 556, '6': 556, '7': 556,
  '8': 556, '9': 556, ':': 278, ';': 278, '<': 584, '=': 584, '>': 584, '?': 556,
  '@': 1015, A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722,
  I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778,
  R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611,
  '[': 278, '\\': 278, ']': 278, '^': 469, _: 556, '`': 333, a: 556, b: 556,
  c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500,
  l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278,
  u: 556, v: 500, w: 722, x: 500, y: 500, z: 500, '{': 334, '|': 260, '}': 334,
  '~': 584,
};

/** Measured Helvetica advance. Used by Format-1 wrapping so lines stay in the cell. */
export function referenceTextWidth(text: string, size: number, bold = false): number {
  let units = 0;
  for (const ch of String(text || '')) {
    units += HELVETICA_WIDTHS[ch] ?? 556;
  }
  return (units * size) / 1000 * (bold ? 1.06 : 1);
}

function wrapMeasuredLine(line: string, size: number, maxWidth: number, bold = false): string[] {
  if (referenceTextWidth(line, size, bold) <= maxWidth) return [line];
  const words = line.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let current = '';
  const pushPiece = (piece: string) => {
    const next = current ? `${current} ${piece}` : piece;
    if (current && referenceTextWidth(next, size, bold) > maxWidth) {
      out.push(current);
      current = piece;
    } else {
      current = next;
    }
  };
  for (const word of words) {
    if (referenceTextWidth(word, size, bold) <= maxWidth) {
      pushPiece(word);
      continue;
    }
    let chunk = '';
    for (const ch of word) {
      const next = chunk + ch;
      if (chunk && referenceTextWidth(next, size, bold) > maxWidth) {
        pushPiece(chunk);
        chunk = ch;
      } else {
        chunk = next;
      }
    }
    if (chunk) pushPiece(chunk);
  }
  if (current) out.push(current);
  return out;
}

/** Word-wrap then stack — keeps long party / cargo lines inside a column. */
export function wrapStackLines(
  lines: Array<string | undefined> | undefined,
  x: number,
  y: number,
  size: number,
  step: number,
  maxWidth: number,
  max = 6,
  align: 'left' | 'right' | 'center' = 'left',
  charFactor = 0.52,
  measured = false,
): PlacedText[] {
  const approxCharW = Math.max(3.2, size * charFactor);
  const maxChars = Math.max(12, Math.floor(maxWidth / approxCharW));
  const wrapped: string[] = [];
  for (const raw of lines || []) {
    const line = pdfSafe(raw || '');
    if (!line) continue;
    if (measured) {
      // One-line slots (company name) stay one line; the drawer shrinks them.
      if (max <= 1) {
        wrapped.push(line);
        continue;
      }
      wrapped.push(...wrapMeasuredLine(line, size, maxWidth));
      continue;
    }
    if (line.length <= maxChars) {
      wrapped.push(line);
      continue;
    }
    const words = line.split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (next.length <= maxChars) {
        current = next;
        continue;
      }
      if (current) wrapped.push(current);
      if (word.length <= maxChars) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += maxChars) {
          wrapped.push(word.slice(i, i + maxChars));
        }
        current = '';
      }
    }
    if (current) wrapped.push(current);
  }
  // Measured Format-1 wrap keeps every line. The approximate path keeps its
  // existing line cap so arrival-notice faces are unchanged.
  const lineCap = measured ? Math.max(max, wrapped.length) : max;
  return stackLines(wrapped, x, y, size, step, lineCap, align);
}

function drawPlaced(
  page: PDFPage,
  item: PlacedText,
  font: PDFFont,
  fontBold: PDFFont,
  fontMono: PDFFont,
): void {
  // Keep the placed string. Measured wrap already splits lines to the column.
  const text = pdfSafe(item.text);
  if (!text || isFresaIdentityText(text)) return;
  const face = item.mono ? fontMono : item.bold ? fontBold : font;
  let size = item.size;
  // Shrink long right-aligned letterhead so org name/address never clip past the page.
  if (item.align === 'right' && item.x > 8) {
    const maxW = Math.max(40, item.x - 110);
    while (size > 7 && face.widthOfTextAtSize(text, size) > maxW) size -= 0.4;
  }
  if (item.align === 'center') {
    while (size > 7 && face.widthOfTextAtSize(text, size) > 520) size -= 0.4;
  }
  const width = face.widthOfTextAtSize(text, size);
  const x =
    item.align === 'right'
      ? item.x - width
      : item.align === 'center'
        ? item.x - width / 2
        : item.x;
  page.drawText(text, {
    x,
    y: item.y,
    size,
    font: face,
    color: item.color === 'white' ? rgb(1, 1, 1) : rgb(0.05, 0.05, 0.08),
  });
}

/**
 * Draws one reference page: sample vectors, static labels, then live fields.
 * Sample party names, amounts and Fresa identity are not drawn.
 */
export async function drawReferenceFormPdf(options: {
  face: OfficialMeasuredFace;
  data: InvoiceFormatPdfData;
  keepLabel: (text: string, x?: number, y?: number) => boolean;
  /** Rewrite a kept pin label, e.g. a currency code that follows the live invoice. */
  labelText?: (text: string) => string;
  fields: PlacedText[];
  letterhead?: PlacedText[];
  logoUrl?: string;
  logoBox?: { x: number; y: number; maxWidth: number; maxHeight: number };
  /** Per-template title weight. Does not change faces that omit it. */
  headingBold?: (text: string, size: number) => boolean;
  /** Per-template label x correction. Does not rewrite the measured face. */
  labelX?: (text: string, x: number) => number;
  /** Live CODE_128. Drawn as black vectors, never from a sample image. */
  barcode?: ReferenceBarcodeBox;
  /**
   * Full chrome bands (title / colorful footer). Drawn after face fills so split
   * pin strips + skipped black middles do not leave gaps.
   */
  chromeRects?: ReferenceChromeRect[];
  chromeLines?: ReferenceChromeLine[];
  /** Drop face fills that sit inside repaired chrome (title/footer bands). */
  skipFaceFill?: (x: number, y: number, w: number, h: number) => boolean;
  /** Drop face lines (e.g. fixed pin charge grids replaced by dynamic tables). */
  skipFaceLine?: (x1: number, y1: number, x2: number, y2: number) => boolean;
}): Promise<Uint8Array> {
  const {
    face,
    keepLabel,
    labelText,
    fields,
    letterhead,
    logoUrl,
    logoBox,
    headingBold,
    labelX,
    barcode,
    chromeRects,
    chromeLines,
    skipFaceFill,
    skipFaceLine,
  } = options;
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const needsMono = [...(letterhead || []), ...fields].some((item) => item.mono);
  const fontMono = needsMono ? await pdf.embedFont(StandardFonts.Courier) : font;
  const page = pdf.addPage([face.widthPt, face.heightPt]);
  const facePage = face.pages[0];
  const pageArea = face.widthPt * face.heightPt;

  if (facePage) {
    for (const rect of facePage.rects) {
      const [x, y, w, h, r, g, b, kind] = rect;
      if (w < 0.4 || h < 0.4) continue;
      if (w * h > pageArea * 0.9) continue;
      if (skipFaceFill?.(x, y, w, h)) continue;
      if (kind === 1) {
        // Black face fills stay omitted. On these samples they are fragments of
        // the pinned barcode, not the table. Near-white header bands are RGB 245
        // and stay, because only values above 245 are treated as blank paper.
        if (r < 40 && g < 40 && b < 40) continue;
        if (r > 245 && g > 245 && b > 245) continue;
        page.drawRectangle({ x, y, width: w, height: h, color: ink(r, g, b) });
      } else {
        page.drawRectangle({
          x,
          y,
          width: w,
          height: h,
          borderWidth: 0.6,
          borderColor: ink(r, g, b),
        });
      }
    }
    for (const line of facePage.lines) {
      const [x1, y1, x2, y2, r, g, b, width] = line;
      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);
      if (maxX < -4 || minX > face.widthPt + 4 || maxY < -4 || minY > face.heightPt + 4) continue;
      if (skipFaceLine?.(x1, y1, x2, y2)) continue;
      page.drawLine({
        start: { x: x1, y: y1 },
        end: { x: x2, y: y2 },
        thickness: Math.max(0.4, Math.min(width || 0.6, 2)),
        color: ink(r, g, b),
      });
    }
    for (const run of facePage.texts) {
      const raw = String(run[0] || '');
      // Pin HTML leftovers (e.g. FCL `<h3>FCL QUOTATION </h3>`) must never redraw —
      // plainLabel strips tags and would duplicate the real title banner.
      if (/[<>]/.test(raw)) continue;
      const kept = plainLabel(raw).replace(/[\u2013\u2014]/g, '-');
      if (!kept || isFresaIdentityText(kept) || !keepLabel(kept, run[1], run[2])) continue;
      const text = labelText ? labelText(kept) : kept;
      // Charge-grid headers on Tax Invoice India are ~5pt stacked labels.
      // Forcing them up to 6pt makes Amount / Qty and the tax columns collide.
      const size = Math.max(4.4, Math.min(run[3] || 8, 16));
      drawPlaced(
        page,
        {
          text,
          x: labelX ? labelX(text, run[1]) : run[1],
          y: run[2],
          size,
          bold: Boolean(run[4]) || Boolean(headingBold?.(text, size)),
        },
        font,
        fontBold,
        fontMono,
      );
    }
  }

  for (const band of chromeRects || []) {
    if (band.stroke) {
      page.drawRectangle({
        x: band.x,
        y: band.y,
        width: band.width,
        height: band.height,
        borderWidth: band.strokeWidth || 0.7,
        borderColor: ink(band.r, band.g, band.b),
      });
    } else {
      page.drawRectangle({
        x: band.x,
        y: band.y,
        width: band.width,
        height: band.height,
        color: ink(band.r, band.g, band.b),
      });
    }
  }
  for (const line of chromeLines || []) {
    page.drawLine({
      start: { x: line.x1, y: line.y1 },
      end: { x: line.x2, y: line.y2 },
      thickness: Math.max(0.4, Math.min(line.width || 0.6, 2)),
      color: ink(line.r ?? 20, line.g ?? 20, line.b ?? 24),
    });
  }

  for (const item of letterhead || []) drawPlaced(page, item, font, fontBold, fontMono);
  await drawLogo(pdf, page, logoUrl, logoBox, resolveCommercialPdfLogoUrl() || undefined);
  drawCode128(page, barcode);
  for (const item of fields) drawPlaced(page, item, font, fontBold, fontMono);

  return pdf.save();
}

/** Quiet zone stays inside the target box so the bars do not grow past it. */
const BARCODE_QUIET_MODULES = 10;

function drawCode128(page: PDFPage, box: ReferenceBarcodeBox | undefined): void {
  if (!box || box.width < 1 || box.height < 1 || /fresa/i.test(box.value)) return;
  const bits = code128BitString(box.value);
  if (!bits) return;
  const padded = `${'0'.repeat(BARCODE_QUIET_MODULES)}${bits}${'0'.repeat(BARCODE_QUIET_MODULES)}`;
  const moduleWidth = box.width / padded.length;
  let index = 0;
  while (index < padded.length) {
    if (padded[index] !== '1') {
      index += 1;
      continue;
    }
    const start = index;
    while (index < padded.length && padded[index] === '1') index += 1;
    page.drawRectangle({
      x: box.x + start * moduleWidth,
      y: box.y,
      width: (index - start) * moduleWidth,
      height: box.height,
      color: rgb(0, 0, 0),
    });
  }
}

function absolutizeFetchUrl(logoUrl: string): string {
  const trimmed = logoUrl.trim();
  if (!trimmed) return '';
  if (/^(data:|blob:|https?:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${trimmed}`;
  }
  return trimmed;
}

async function drawLogo(
  pdf: PDFDocument,
  page: PDFPage,
  logoUrl: string | undefined,
  box: { x: number; y: number; maxWidth: number; maxHeight: number } | undefined,
  fallbackLogoUrl?: string,
): Promise<void> {
  if (!box) return;
  const candidates = [logoUrl, fallbackLogoUrl].filter(
    (u): u is string => Boolean(u && String(u).trim() && !/fresa/i.test(String(u))),
  );
  let loaded: { bytes: Uint8Array; kind: 'png' | 'jpg' } | null = null;
  for (const candidate of candidates) {
    loaded = await loadLogo(candidate);
    if (loaded) break;
  }
  if (!loaded) return;
  const image =
    loaded.kind === 'png' ? await pdf.embedPng(loaded.bytes) : await pdf.embedJpg(loaded.bytes);
  const maxWidth = Math.max(18, box.maxWidth);
  const maxHeight = Math.max(12, box.maxHeight);
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
  const width = Math.max(1, image.width * scale);
  const height = Math.max(1, image.height * scale);
  // Center inside the pin logo box (same convention as measured faces).
  const x = box.x + Math.max(0, (maxWidth - width) / 2);
  const y = box.y + Math.max(0, (maxHeight - height) / 2);
  page.drawImage(image, { x, y, width, height });
}

async function loadLogo(
  logoUrl: string,
): Promise<{ bytes: Uint8Array; kind: 'png' | 'jpg' } | null> {
  try {
    if (/fresa/i.test(logoUrl)) return null;
    if (logoUrl.startsWith('data:image/')) {
      const kind = logoUrl.startsWith('data:image/png')
        ? 'png'
        : /^data:image\/jpe?g/i.test(logoUrl)
          ? 'jpg'
          : null;
      if (!kind) return null;
      const payload = logoUrl.split(',')[1] || '';
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      return { bytes, kind };
    }
    const absolute = absolutizeFetchUrl(logoUrl);
    if (!absolute) return null;
    if (!/^https?:/i.test(absolute) && !absolute.startsWith('/')) return null;
    const response = await fetch(absolute, { credentials: 'include' });
    if (!response.ok) return null;
    const type = (response.headers.get('content-type') || '').toLowerCase();
    const bytes = new Uint8Array(await response.arrayBuffer());
    const kind = type.includes('png')
      ? 'png'
      : type.includes('jpeg') || type.includes('jpg')
        ? 'jpg'
        : bytes[0] === 0x89 && bytes[1] === 0x50
          ? 'png'
          : bytes[0] === 0xff && bytes[1] === 0xd8
            ? 'jpg'
            : null;
    if (!kind) return null;
    return { bytes, kind };
  } catch {
    return null;
  }
}
