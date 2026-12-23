import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import { withTotalFromChargeLines } from './sumInvoiceFormatChargeAmounts';

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const INK = rgb(0.06, 0.06, 0.08);
const RULE = rgb(0.15, 0.15, 0.18);
const HEADER = rgb(15 / 255, 77 / 255, 150 / 255);
const WHITE = rgb(1, 1, 1);

function text(value: unknown): string {
  return safePdfText(String(value ?? '')).replace(/\s+/g, ' ').trim();
}

function wrap(font: PDFFont, value: string, size: number, maxW: number): string[] {
  const words = text(value).split(' ').filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (!current || font.widthOfTextAtSize(next, size) <= maxW) current = next;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function draw(
  page: PDFPage,
  font: PDFFont,
  value: string,
  x: number,
  y: number,
  size: number,
  color = INK,
): void {
  const printable = text(value);
  if (!printable) return;
  page.drawText(printable, { x, y, size, font, color });
}

/**
 * Vietnam Invoice has no official Fresa sample file.
 * This face prints live org and invoice values only. It is not Format-19.
 */
export async function generateVietnamInvoicePdf(data: InvoiceFormatPdfData): Promise<Blob> {
  const bound = withTotalFromChargeLines(data);
  const doc = await PDFDocument.create();
  const page = doc.addPage([PAGE_W, PAGE_H]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  page.drawRectangle({ x: 18, y: 18, width: PAGE_W - 36, height: PAGE_H - 36, borderColor: RULE, borderWidth: 0.8 });

  const company = text(bound.companyName);
  const address = text(bound.companyAddress);
  const phone = text(bound.companyPhone);
  const email = text(bound.companyEmail);
  let y = 808;
  if (company) {
    draw(page, bold, company, 28, y, 13);
    y -= 16;
  }
  for (const line of wrap(font, address, 8, 320)) {
    draw(page, font, line, 28, y, 8);
    y -= 11;
  }
  if (phone) {
    draw(page, font, phone, 28, y, 8);
    y -= 11;
  }
  if (email) {
    draw(page, font, email, 28, y, 8);
    y -= 11;
  }

  draw(page, bold, 'VIETNAM INVOICE', 360, 808, 14);
  const invoiceNo = text(bound.invoiceNumber || bound.jobNumber);
  if (invoiceNo) draw(page, font, `Invoice No. : ${invoiceNo}`, 360, 790, 8);
  if (text(bound.invoiceDate)) draw(page, font, `Invoice Date : ${text(bound.invoiceDate)}`, 360, 778, 8);
  if (text(bound.dueDate)) draw(page, font, `Due Date : ${text(bound.dueDate)}`, 360, 766, 8);

  y = Math.min(y, 748) - 8;
  page.drawLine({ start: { x: 28, y }, end: { x: 567, y }, thickness: 0.6, color: RULE });
  y -= 16;

  const parties: Array<[string, string[]]> = [
    ['Bill To', bound.billToLines || []],
    ['Shipper', bound.shipperLines || []],
    ['Consignee', bound.consigneeLines || []],
  ];
  const colW = 172;
  parties.forEach(([label, lines], index) => {
    const x = 28 + index * 180;
    draw(page, bold, label, x, y, 8);
    let py = y - 12;
    const joined = lines.map((line) => text(line)).filter(Boolean).join(', ');
    for (const line of wrap(font, joined, 7.2, colW)) {
      draw(page, font, line, x, py, 7.2);
      py -= 9.4;
    }
  });
  y -= 78;

  const meta: Array<[string, string]> = [
    ['Job No.', text(bound.jobNumber)],
    ['MBL / MAWB', text(bound.mblNo || bound.mawbNo)],
    ['HBL / HAWB', text(bound.hblNo || bound.hawbNo)],
    ['POL', text(bound.portOfLoading || bound.pol)],
    ['POD', text(bound.portOfDischarge || bound.pod)],
    ['Vessel / Voyage', text(bound.vesselFlight)],
    ['ETD', text(bound.etd)],
    ['ETA', text(bound.eta)],
    ['Currency', text(bound.currencyCode || bound.currency)],
  ];
  meta.forEach(([label, value], index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = 28 + col * 180;
    const my = y - row * 14;
    draw(page, bold, `${label} :`, x, my, 7.4);
    if (value) draw(page, font, value, x + 78, my, 7.4);
  });
  y -= 56;

  const headers = ['#', 'Charge', 'Qty', 'Rate', 'Currency', 'Amount'];
  const cols = [28, 52, 300, 348, 410, 478, 567];
  const headTop = y;
  const headBot = y - 16;
  page.drawRectangle({ x: 28, y: headBot, width: 539, height: 16, color: HEADER });
  headers.forEach((label, index) => {
    draw(page, bold, label, cols[index]! + 4, headBot + 4.5, 7.4, WHITE);
  });
  for (const x of cols) {
    page.drawLine({ start: { x, y: headBot }, end: { x, y: headTop }, thickness: 0.4, color: RULE });
  }

  const lines = bound.lines || [];
  let rowTop = headBot;
  lines.forEach((line, index) => {
    const desc = wrap(font, text(line.description), 7.4, 236);
    const rowH = Math.max(16, desc.length * 10 + 6);
    const rowBot = rowTop - rowH;
    page.drawRectangle({
      x: 28,
      y: rowBot,
      width: 539,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.4,
    });
    draw(page, font, String(index + 1), 34, rowTop - 12, 7.4);
    desc.forEach((part, partIndex) => {
      draw(page, font, part, 56, rowTop - 12 - partIndex * 10, 7.4);
    });
    if (text(line.qty)) draw(page, font, text(line.qty), 306, rowTop - 12, 7.4);
    if (text(line.rate)) draw(page, font, text(line.rate), 352, rowTop - 12, 7.4);
    const cur = text(line.currency || bound.currencyCode || bound.currency);
    if (cur) draw(page, font, cur, 414, rowTop - 12, 7.4);
    if (text(line.amount)) draw(page, font, text(line.amount), 482, rowTop - 12, 7.4);
    rowTop = rowBot;
  });

  const total = text(bound.total);
  const totalY = rowTop - 20;
  draw(page, bold, 'Total :', 430, totalY, 9);
  if (total) draw(page, bold, total, 482, totalY, 9);
  if (text(bound.remarks)) {
    draw(page, bold, 'Remarks :', 28, totalY, 8);
    wrap(font, text(bound.remarks), 8, 360).forEach((line, index) => {
      draw(page, font, line, 78, totalY - index * 11, 8);
    });
  }

  const bytes = await doc.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
