import type { MyReportColumnSpec } from './officialFace.types';
import { MY_REPORT_COLUMNS } from './myReportColumns.generated';
import { isFresaIdentityText } from './officialBranding';

const BY_CODE = new Map(MY_REPORT_COLUMNS.map((row) => [row.code.toUpperCase(), row]));

export function listMyReportColumns(): readonly MyReportColumnSpec[] {
  return MY_REPORT_COLUMNS;
}

export function getMyReportColumns(code: string): MyReportColumnSpec | undefined {
  return BY_CODE.get(code.trim().toUpperCase());
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function columnName(index: number): string {
  let n = index + 1;
  let name = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

function crc32(buf: Uint8Array): number {
  let c = ~0;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return ~c >>> 0;
}

function storeZip(files: Array<{ name: string; data: Uint8Array }>): Uint8Array {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const encoder = new TextEncoder();
  for (const file of files) {
    const name = encoder.encode(file.name);
    const local = new Uint8Array(30 + name.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(8, 0, true);
    view.setUint32(14, crc32(file.data), true);
    view.setUint32(18, file.data.length, true);
    view.setUint32(22, file.data.length, true);
    view.setUint16(26, name.length, true);
    local.set(name, 30);
    parts.push(local, file.data);
    const centralHeader = new Uint8Array(46 + name.length);
    const centralView = new DataView(centralHeader.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint32(16, crc32(file.data), true);
    centralView.setUint32(20, file.data.length, true);
    centralView.setUint32(24, file.data.length, true);
    centralView.setUint16(28, name.length, true);
    centralView.setUint32(42, offset, true);
    centralHeader.set(name, 46);
    central.push(centralHeader);
    offset += local.length + file.data.length;
  }
  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, offset, true);
  const chunks = [...parts, ...central, end];
  const total = chunks.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}

/** Column widths, alignment and heading style of the reference sheet. */
export type MyReportSheetLook = { cols: Array<{ width: number; align: 'l' | 'c' | 'r'; money?: boolean }>; bold?: boolean; fill?: string; headers?: string[] };

const LOOK_STYLE = { l: 0, c: 1, r: 2 } as const;
/** Cell styles: heading 1, then text, date, figure and amount, each left, centred and right. */
function lookStyles(look: MyReportSheetLook): string {
  const h = (a: 'l' | 'c' | 'r') => `<alignment horizontal="${{ l: 'left', c: 'center', r: 'right' }[a]}"/>`;
  const xf = (num: number, a: 'l' | 'c' | 'r') => `<xf numFmtId="${num}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1">${h(a)}</xf>`;
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>',
    `<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF${(look.fill ?? '#ffffff').slice(1).toUpperCase()}"/></patternFill></fill></fills>`,
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="14">',
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
    `<xf numFmtId="0" fontId="${look.bold ? 1 : 0}" fillId="${look.fill ? 2 : 0}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1">${h(look.bold ? 'c' : 'l')}</xf>`,
    ...[0, 15, 0, 4].flatMap((num) => (['l', 'c', 'r'] as const).map((a) => xf(num, a))),
    '</cellXfs></styleSheet>',
  ].join('');
}

function lookCell(value: string | number, ref: string, col: MyReportSheetLook['cols'][number]): string {
  if (value === '') return '';
  const a = LOOK_STYLE[col.align];
  if (typeof value === 'number') return `<c r="${ref}" s="${(col.money ? 11 : 8) + a}"><v>${value}</v></c>`;
  const day = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(`${value}T00:00:00Z`) : NaN;
  if (Number.isFinite(day)) return `<c r="${ref}" s="${5 + a}"><v>${Math.round(day / 86_400_000) + 25569}</v></c>`;
  return `<c r="${ref}" s="${2 + a}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
}

/**
 * Workbook whose header row matches the Fresa sample column order.
 * Cell values are the caller's rows, not the sample's demo data.
 */
export function generateMyReportXlsx(
  code: string,
  rows: Array<Array<string | number>>,
  look?: MyReportSheetLook,
): { bytes: Uint8Array; fileName: string; spec: MyReportColumnSpec } {
  const spec = getMyReportColumns(code);
  if (!spec) throw new Error(`No My Report column spec for ${code}`);
  if (spec.headers.some((header) => isFresaIdentityText(header))) {
    throw new Error(`${code} headers still name Fresa`);
  }
  const sheetRows: Array<Array<string | number>> = [look?.headers ?? spec.headers, ...rows];
  const sheetXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    look ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${look.cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width}" customWidth="1"/>`).join('')}</cols>` : '',
    '<sheetData>',
    ...sheetRows.map((row, rowIndex) => {
      const cells = row.map((value, columnIndex) => {
        const ref = `${columnName(columnIndex)}${rowIndex + 1}`;
        if (look && rowIndex) return lookCell(value ?? '', ref, look.cols[columnIndex]!);
        return `<c r="${ref}"${look ? ' s="1"' : ''} t="inlineStr"><is><t>${xmlEscape(String(value ?? ''))}</t></is></c>`;
      });
      return `<row r="${rowIndex + 1}">${cells.join('')}</row>`;
    }),
    '</sheetData></worksheet>',
  ].join('');
  const encoder = new TextEncoder();
  const bytes = storeZip([
    {
      name: '[Content_Types].xml',
      data: encoder.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'.replace(
          '</Types>',
          look ? '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' : '</Types>',
        ),
      ),
    },
    {
      name: '_rels/.rels',
      data: encoder.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      ),
    },
    {
      name: 'xl/workbook.xml',
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xmlEscape(spec.sheetName.slice(0, 31) || 'Report')}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      ),
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      data: encoder.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'.replace(
          '</Relationships>',
          look ? '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' : '</Relationships>',
        ),
      ),
    },
    ...(look ? [{ name: 'xl/styles.xml', data: encoder.encode(lookStyles(look)) }] : []),
    { name: 'xl/worksheets/sheet1.xml', data: encoder.encode(sheetXml) },
  ]);
  return {
    bytes,
    fileName: `${spec.code}.xlsx`,
    spec,
  };
}
