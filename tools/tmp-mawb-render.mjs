import fs from 'node:fs';
import * as mupdf from 'mupdf';

const [, , src, out, pageArg, scaleArg] = process.argv;
const doc = mupdf.Document.openDocument(fs.readFileSync(src), 'application/pdf');
const page = doc.loadPage(Number(pageArg || 0));
const s = Number(scaleArg || 1.4);
const pix = page.toPixmap(mupdf.Matrix.scale(s, s), mupdf.ColorSpace.DeviceRGB, false, true);
fs.writeFileSync(out, pix.asPNG());
