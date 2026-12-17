/**
 * Continuation face page(s) for HAWB party/nature text that does not fit the
 * pin band. Appended after the measured/sparse face and BEFORE Airway T&C —
 * terms PDF is never modified.
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';

export type HawbOverflowSection = {
  title: string;
  lines: string[];
};

function wrapLine(font: { widthOfTextAtSize: (t: string, s: number) => number }, text: string, size: number, maxW: number): string[] {
  const raw = safePdfText(text, '').replace(/\s+/g, ' ').trim();
  if (!raw) return [];
  if (font.widthOfTextAtSize(raw, size) <= maxW) return [raw];
  const words = raw.split(' ');
  const out: string[] = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && font.widthOfTextAtSize(next, size) > maxW) {
      out.push(cur);
      cur = word;
    } else {
      cur = next;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * Append one or more continuation pages listing overflow Shipper / Consignee /
 * Notify / Nature text. Returns the original blob when sections are empty.
 */
export async function appendHawbOverflowContinuationPdf(
  layoutBlob: Blob,
  sections: HawbOverflowSection[],
  meta: { hawbNo?: string; mawbNo?: string; jobNo?: string; companyName?: string } = {},
): Promise<Blob> {
  const usable = sections
    .map((s) => ({
      title: s.title,
      lines: s.lines.map((l) => safePdfText(l, '').trim()).filter(Boolean),
    }))
    .filter((s) => s.lines.length > 0);
  if (!usable.length) return layoutBlob;

  const layoutBytes = await layoutBlob.arrayBuffer();
  const out = await PDFDocument.create();
  const layoutDoc = await PDFDocument.load(layoutBytes, { ignoreEncryption: true });
  const copied = await out.copyPages(layoutDoc, layoutDoc.getPageIndices());
  for (const p of copied) out.addPage(p);

  const font = await out.embedFont(StandardFonts.Helvetica);
  const bold = await out.embedFont(StandardFonts.HelveticaBold);
  const pageW = 595;
  const pageH = 842;
  const margin = 36;
  const contentW = pageW - margin * 2;
  const size = 9;
  const lineH = 11;

  let page = out.addPage([pageW, pageH]);
  let y = pageH - margin;

  const ensure = (need: number) => {
    if (y - need >= margin + 24) return;
    page = out.addPage([pageW, pageH]);
    y = pageH - margin;
    drawHeader();
  };

  const drawHeader = () => {
    const title = 'HAWB CONTINUATION — ADDITIONAL DETAILS';
    page.drawText(title, { x: margin, y: y - 12, size: 11, font: bold, color: rgb(0.06, 0.3, 0.59) });
    y -= 18;
    const metaLine = [
      meta.hawbNo ? `HAWB: ${safePdfText(meta.hawbNo, '')}` : '',
      meta.mawbNo ? `MAWB: ${safePdfText(meta.mawbNo, '')}` : '',
      meta.jobNo ? `Job: ${safePdfText(meta.jobNo, '')}` : '',
      meta.companyName ? safePdfText(meta.companyName, '') : '',
    ]
      .filter(Boolean)
      .join('   |   ');
    if (metaLine) {
      for (const line of wrapLine(font, metaLine, 8, contentW)) {
        page.drawText(line, { x: margin, y: y - 10, size: 8, font, color: rgb(0.2, 0.2, 0.2) });
        y -= 11;
      }
    }
    page.drawLine({
      start: { x: margin, y: y - 4 },
      end: { x: pageW - margin, y: y - 4 },
      thickness: 0.7,
      color: rgb(0.06, 0.3, 0.59),
    });
    y -= 14;
  };

  drawHeader();

  for (const section of usable) {
    ensure(28);
    page.drawText(section.title, {
      x: margin,
      y: y - 10,
      size: 9,
      font: bold,
      color: rgb(0.05, 0.05, 0.08),
    });
    y -= 14;
    for (const raw of section.lines) {
      for (const line of wrapLine(font, raw, size, contentW)) {
        ensure(lineH + 2);
        page.drawText(line, {
          x: margin,
          y: y - 9,
          size,
          font,
          color: rgb(0.05, 0.05, 0.08),
        });
        y -= lineH;
      }
    }
    y -= 8;
  }

  const bytes = await out.save();
  return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
}

/** Estimate which party/nature lines exceed the fixed HAWB pin band capacity. */
export function estimateHawbBandOverflow(input: {
  shipperLines?: string[];
  consigneeLines?: string[];
  notifyLines?: string[];
  nature?: string;
}): HawbOverflowSection[] {
  const capacity = { shipper: 7, consignee: 6, notify: 5, nature: 4 };
  const sections: HawbOverflowSection[] = [];
  const push = (title: string, lines: string[] | undefined, cap: number) => {
    const cleaned = (lines || []).map((l) => String(l || '').trim()).filter(Boolean);
    if (cleaned.length <= cap) return;
    sections.push({ title, lines: cleaned.slice(cap) });
  };
  push('Shipper (continued)', input.shipperLines, capacity.shipper);
  push('Consignee (continued)', input.consigneeLines, capacity.consignee);
  push('Notify (continued)', input.notifyLines, capacity.notify);
  const natureLines = String(input.nature || '')
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  push('Nature and Quantity of Goods (continued)', natureLines, capacity.nature);
  return sections;
}
