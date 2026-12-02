import fs from 'fs';
import { getOfficialMeasuredFace } from '../src/features/reports/templates/official/officialFaceRegistry.ts';
import {
  getReportBrandingSlots,
  ensureReportBrandingChrome,
} from '../src/features/reports/templates/official/brandingSlots.ts';

const code = 'HBL_DRAFT_REPORT_FORMAT_69';
const face = getOfficialMeasuredFace(code);
const raw = getReportBrandingSlots(code);
const chrome = ensureReportBrandingChrome(raw, {
  code,
  widthPt: face?.widthPt || 595,
  heightPt: face?.heightPt || 842,
  rotateDeg: 0,
});
const out = {
  face: face && {
    code: face.code,
    w: face.widthPt,
    h: face.heightPt,
    pages: face.pageCount,
    texts: face.pages?.[0]?.texts?.length,
    lines: face.pages?.[0]?.lines?.length,
    fields: face.fieldSlots,
    branding: face.branding,
    ref: face.referenceFile,
  },
  raw: {
    logo: raw?.logo,
    company: raw?.company,
    addressLines: raw?.addressLines?.slice?.(0, 10),
    issuerCompany: raw?.issuerCompany,
    signatureBy: raw?.signatureBy,
    footerPrintedBy: raw?.footer?.printedByLabel,
  },
  chrome: {
    logo: chrome.logo,
    company: chrome.company,
    addressLines: chrome.addressLines,
    issuerCompany: chrome.issuerCompany,
    signatureBy: chrome.signatureBy,
    footerPrintedBy: chrome.footer?.printedByLabel,
  },
};
fs.mkdirSync('reports/qa/fresa-multi-format/hbl-format69-931', { recursive: true });
fs.writeFileSync(
  'reports/qa/fresa-multi-format/hbl-format69-931/_face69.json',
  JSON.stringify(out, null, 2),
);
console.log(JSON.stringify(out, null, 2));
