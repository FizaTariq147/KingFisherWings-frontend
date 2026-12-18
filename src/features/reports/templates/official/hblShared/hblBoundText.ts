import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';

export type HblFaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
export type HblPageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

export function hblPrintable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Fit one line to maxWidth on word boundaries. Never mid-word-clip multi-word
 * strings. Single oversized tokens may soft-break at - / _ before last resort.
 */
export function hblFitWholeWords(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
): string {
  const cleaned = hblPrintable(text);
  if (!cleaned) return '';
  if (font.widthOfTextAtSize(cleaned, size) <= maxWidth) return cleaned;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    let fitted = '';
    for (const word of words) {
      const next = fitted ? `${fitted} ${word}` : word;
      if (fitted && font.widthOfTextAtSize(next, size) > maxWidth) break;
      fitted = next;
    }
    if (fitted) return fitted;
  }
  // Single token: prefer hyphen / slash / underscore break.
  let line = cleaned;
  while (line.length > 1 && font.widthOfTextAtSize(line, size) > maxWidth) {
    const breakAt = Math.max(line.lastIndexOf('-'), line.lastIndexOf('/'), line.lastIndexOf('_'));
    if (breakAt > 4) {
      line = line.slice(0, breakAt);
      continue;
    }
    line = line.slice(0, -1);
  }
  return line;
}

/**
 * Word-wrap into up to maxLines. Remainder of last line uses whole-word fit
 * (no discarded tail mid-word). Optionally shrink size 0.5pt if still overflowing.
 */
export function hblWrapWords(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
  maxLines: number,
): { lines: string[]; size: number } {
  const cleaned = hblPrintable(text);
  if (!cleaned || maxLines < 1) return { lines: [], size };
  let useSize = size;
  const build = (sz: number): string[] => {
    if (font.widthOfTextAtSize(cleaned, sz) <= maxWidth) return [cleaned];
    const words = cleaned.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = '';
    let i = 0;
    while (i < words.length) {
      const word = words[i]!;
      const next = current ? `${current} ${word}` : word;
      if (current && font.widthOfTextAtSize(next, sz) > maxWidth) {
        lines.push(current);
        current = '';
        if (lines.length >= maxLines - 1) {
          lines.push(hblFitWholeWords(font, words.slice(i).join(' '), sz, maxWidth));
          return lines.slice(0, maxLines);
        }
        continue;
      }
      current = next;
      i += 1;
    }
    if (current) lines.push(current);
    return lines.slice(0, maxLines);
  };
  let lines = build(useSize);
  // If last line still looks heavily clipped vs remaining text, try 0.5pt smaller.
  const joined = lines.join(' ');
  if (
    cleaned.length > joined.length + 8 &&
    useSize > 6 &&
    maxLines >= 2
  ) {
    useSize = size - 0.5;
    lines = build(useSize);
  }
  return { lines, size: useSize };
}

export function hblWipe(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  frame?: HblPageFrame | null,
): void {
  let wx = Math.max(0, x);
  let wy = Math.max(0, y);
  let ww = Math.max(1, width);
  let wh = Math.max(1, height);
  if (frame) {
    const inset = 1.25;
    wx = Math.max(wx, frame.left + inset);
    wy = Math.max(wy, frame.bottom + inset);
    ww = Math.min(ww, Math.max(2, frame.right - inset - wx));
    wh = Math.min(wh, Math.max(2, frame.top - inset - wy));
  }
  page.drawRectangle({
    x: wx,
    y: wy,
    width: Math.max(2, ww),
    height: Math.max(2, wh),
    color: rgb(1, 1, 1),
  });
}

/** Single-line stamp — whole-word fit, never mid-word chop of multi-word text. */
export function hblPutLine(
  page: PDFPage,
  fonts: HblFaceFonts,
  frame: HblPageFrame | null | undefined,
  x: number,
  y: number,
  text: string | undefined,
  size: number,
  maxWidth: number,
): void {
  const line = hblFitWholeWords(fonts.latin, text || '', size, maxWidth);
  if (!line) return;
  hblWipe(page, x - 1, y - 1, maxWidth + 2, size + 3, frame);
  page.drawText(line, {
    x,
    y,
    size: Math.max(5.5, Math.min(size, 14)),
    font: fonts.latin,
    color: INK,
  });
}

/**
 * Multi-line wrap stamp — wipes the value band then draws wrapped lines.
 * wipeCeiling: never erase above this y (keeps section labels intact).
 * floorY: never draw/wipe below this y (keeps next-row labels intact).
 */
export function hblPutWrapped(
  page: PDFPage,
  fonts: HblFaceFonts,
  frame: HblPageFrame | null | undefined,
  x: number,
  startY: number,
  text: string | undefined,
  size: number,
  maxWidth: number,
  maxLines: number,
  lineGap: number,
  opts?: { wipeCeiling?: number; floorY?: number },
): void {
  let allowedLines = Math.max(1, maxLines);
  if (opts?.floorY != null && lineGap > 0) {
    const room = startY - opts.floorY - 1;
    allowedLines = Math.max(1, Math.min(allowedLines, Math.floor(room / lineGap) + 1));
  }
  const { lines, size: useSize } = hblWrapWords(
    fonts.latin,
    text || '',
    size,
    maxWidth,
    allowedLines,
  );
  if (!lines.length) return;
  const bottomY = startY - (lines.length - 1) * lineGap;
  const wipeBottom = Math.max(0, bottomY - 1);
  let wipeTop = startY + useSize + 1;
  if (opts?.wipeCeiling != null) {
    wipeTop = Math.min(wipeTop, opts.wipeCeiling - 0.5);
  }
  const wipeH = Math.max(useSize + 2, wipeTop - wipeBottom);
  hblWipe(page, x - 1, wipeBottom, maxWidth + 2, wipeH, frame);
  lines.forEach((line, i) => {
    const y = startY - i * lineGap;
    if (opts?.floorY != null && y < opts.floorY) return;
    page.drawText(line, {
      x,
      y,
      size: Math.max(5.5, Math.min(useSize, 14)),
      font: fonts.latin,
      color: INK,
    });
  });
}

export function hblWithUnit(value: string, unit: string): string {
  const v = hblPrintable(value);
  if (!v) return '';
  return new RegExp(unit, 'i').test(v) ? v : `${v} ${unit}`;
}

export function hblPackagesLine(raw: string): string {
  const v = hblPrintable(raw);
  if (!v) return '';
  return /PACKAGES|CTN|PKGS|PCS|CARTONS/i.test(v) ? v : `${v} PACKAGES`;
}

/** Deduped container identities from a joined containerNo string. */
export function hblSplitContainerNumbers(raw: string): string[] {
  const cleaned = hblPrintable(raw).replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '').trim();
  if (!cleaned) return [];
  return [
    ...new Set(
      cleaned
        .split(/[,;/|]+/)
        .map((p) => hblPrintable(p))
        .filter(Boolean),
    ),
  ];
}

/**
 * Real cargo marks only. When marksFromJob falls back to joined container nos
 * (or echoes them with dups), return '' so stamps that also list containers
 * do not double-print.
 */
export function hblRealMarksOnly(
  marks: string | undefined | null,
  containerNos: string[] | string,
): string {
  const marksClean = hblPrintable(marks || '');
  if (!marksClean) return '';
  const numbers = Array.isArray(containerNos)
    ? containerNos.map(hblPrintable).filter(Boolean)
    : hblSplitContainerNumbers(containerNos);
  if (!numbers.length) return marksClean;
  const tokens = marksClean
    .split(/[,;/|]+/)
    .map((p) => hblPrintable(p))
    .filter(Boolean);
  const marksOnlyContainers =
    tokens.length > 0 &&
    tokens.every((tok) => numbers.some((n) => n.toUpperCase() === tok.toUpperCase()));
  return marksOnlyContainers ? '' : marksClean;
}
