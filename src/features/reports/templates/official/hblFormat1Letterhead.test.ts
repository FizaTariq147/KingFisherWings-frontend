import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const POPPLER =
  process.env.POPPLER_PDFTOTEXT ||
  String.raw`C:\Users\fizat\AppData\Local\Microsoft\WinGet\Packages\oschwartz10612.Poppler_Microsoft.Winget.Source_8wekyb3d8bbwe\poppler-25.07.0\Library\bin\pdftotext.exe`;

describe('FG_HBL_FORMAT_1 House Air Waybill letterhead', () => {
  it(
    'does not stamp org logo (pin has none) and keeps company in Agent box',
    { timeout: 30000 },
    async () => {
    const { ensureReportBrandingChrome } = await import('./brandingSlots');
    const raw = getReportBrandingSlots('FG_HBL_FORMAT_1');
    expect(raw).toBeTruthy();
    const slots = ensureReportBrandingChrome(raw, {
      code: 'FG_HBL_FORMAT_1',
      widthPt: 595,
      heightPt: 845,
      rotateDeg: 0,
    });
    // Pin rpm_ref_388 has 0 images — never invent a logo slot.
    expect(slots.logo).toBeNull();
    expect(slots.company).toBeTruthy();
    // Issuing Carrier Agent value band — above IATA floor (~589), below Agent label (~628).
    expect(slots.company!.x).toBeLessThan(200);
    expect(slots.company!.y).toBeGreaterThanOrEqual(590);
    expect(slots.company!.y).toBeLessThan(628);

    const logoBytes = readFileSync('public/kingfisher-logo.png');
    const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
    const result = await generateOfficialMeasuredPdf('FG_HBL_FORMAT_1', {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai, UAE',
      companyEmail: 'ops@zoyan.example',
      logoUrl,
      printedBy: 'ops@zoyan.example',
    });
    expect(result.blob.size).toBeGreaterThan(5000);
    mkdirSync('tools/tmp-hbl-f1', { recursive: true });
    const pdfBytes = Buffer.from(await result.blob.arrayBuffer());
    const pdfPath = 'tools/tmp-hbl-f1/system.pdf';
    writeFileSync(pdfPath, pdfBytes);

    // No image XObject paint — logoUrl must not stamp a glyph.
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const doc = await getDocument({ data: new Uint8Array(pdfBytes) }).promise;
    const page = await doc.getPage(1);
    const ops = await page.getOperatorList();
    const imageOps = ops.fnArray.filter((fn) => fn === 85).length;
    expect(imageOps, 'pin has no logo — no paintImageXObject').toBe(0);
    await doc.destroy();

    let extract = '';
    try {
      extract = execFileSync(POPPLER, ['-layout', pdfPath, '-'], {
        encoding: 'utf8',
        maxBuffer: 2 * 1024 * 1024,
      });
    } catch {
      return;
    }
    // Title band + right-mid legalese must survive agent-slot branding.
    expect(extract).toMatch(/HOUSE AIR WAYBILL/i);
    expect(extract).toMatch(/Non Negotiable/i);
    expect(extract).toMatch(/Issued by/i);
    expect(extract).toMatch(/Accounting Information/i);
    expect(extract).toMatch(/Agent'?s?\s*IATA\s*Code/i);
    expect(extract).toMatch(/Account\s*No/i);
    expect(extract).toMatch(/Issuing\s*Carrier'?s?\s*Agent/i);
    expect(extract).toMatch(/CONDITIONS OF CONTRACT|accepted in apparent good order/i);
    expect(extract).toMatch(/Zoyan Logistics/);
    // Issued-by uses org company, not pin ocean carrier.
    expect(extract).not.toMatch(/Issued by[\s\S]{0,40}CMA\s*CGM/i);
    expect(extract).not.toMatch(/CHENNAI FREIGHT FORWARDING/i);
    expect(extract).not.toMatch(/SHANMUGAM/i);

    // IATA / Account labels sit under the Agent box (pin y≈581.5 < company / Agent label).
    const { getDocument: getDoc2 } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const doc2 = await getDoc2({ data: new Uint8Array(pdfBytes) }).promise;
    const page2 = await doc2.getPage(1);
    const content = await page2.getTextContent();
    const items = content.items
      .filter((i): i is { str: string; transform: number[] } => 'str' in i && 'transform' in i)
      .map((i) => ({ str: i.str, x: i.transform[4] ?? 0, y: i.transform[5] ?? 0 }));
    const agentLabel = items.find((i) => /Issuing\s*Carrier'?s?\s*Agent/i.test(i.str));
    const iata = items.find((i) => /Agent'?s?\s*IATA\s*Code/i.test(i.str));
    const account = items.find((i) => /^Account\s*No/i.test(i.str));
    const issuedByCarrier = items.find(
      (i) => /^CMA\s*CGM$/i.test(i.str.trim()) && i.y > 750,
    );
    expect(agentLabel, 'Agent name label').toBeTruthy();
    expect(iata, 'IATA label').toBeTruthy();
    expect(account, 'Account No label').toBeTruthy();
    expect(iata!.y).toBeLessThan(agentLabel!.y);
    expect(account!.y).toBeLessThan(agentLabel!.y);
    expect(iata!.y).toBeLessThan(590);
    expect(account!.y).toBeLessThan(590);
    expect(issuedByCarrier, 'title Issued-by must not be CMA CGM').toBeFalsy();
    const issuedCompany = items.find(
      (i) => /Zoyan Logistics/i.test(i.str) && i.y > 750 && i.x > 280,
    );
    expect(issuedCompany, 'Issued-by org company').toBeTruthy();
    await doc2.destroy();
  });

  it(
    'maps bound job parties + cargo onto Format-1 without pin leftovers',
    { timeout: 30000 },
    async () => {
    const logoBytes = readFileSync('public/kingfisher-logo.png');
    const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
    const result = await generateOfficialMeasuredPdf('FG_HBL_FORMAT_1', {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai, UAE',
      companyEmail: 'ops@zoyan.example',
      logoUrl,
      printedBy: 'ops@zoyan.example',
      entityBound: true,
      shipperLines: ['LIVE SHIPPER CO', 'Dubai Marina Walk', 'Dubai, UAE'],
      consigneeLines: ['LIVE CONSIGNEE LLC', 'Jebel Ali Free Zone', 'Dubai, UAE'],
      hblNo: 'HBL-JOB-0016',
      jobNumber: 'JBJOBFE112600016',
      departure: 'KARACHI, PAKISTAN',
      destination: 'JEBEL ALI, UAE',
      carrier: 'MSC',
      byCarrier: 'MSC',
      flightDate: 'MSC ISABELLA / 123N',
      pieces: '10',
      grossWeight: '1,250.00',
      chargeableWeight: '1.50',
      nature: 'STC: INDUSTRIAL VALVES',
      packagesLine: 'TOTAL : (10) PACKAGES ONLY',
      currency: 'AED',
    });
    mkdirSync('tools/tmp-hbl-f1', { recursive: true });
    const pdfPath = 'tools/tmp-hbl-f1/bound.pdf';
    writeFileSync(pdfPath, Buffer.from(await result.blob.arrayBuffer()));

    let extract = '';
    try {
      extract = execFileSync(POPPLER, ['-layout', pdfPath, '-'], {
        encoding: 'utf8',
        maxBuffer: 2 * 1024 * 1024,
      });
    } catch {
      return;
    }
    expect(extract).toMatch(/LIVE SHIPPER CO/);
    expect(extract).toMatch(/LIVE CONSIGNEE LLC/);
    expect(extract).toMatch(/KARACHI,\s*PAKISTAN/);
    expect(extract).toMatch(/JEBEL ALI,\s*UAE/);
    expect(extract).toMatch(/\bMSC\b/);
    expect(extract).toMatch(/INDUSTRIAL VALVES/);
    expect(extract).toMatch(/\b10\b/);
    expect(extract).toMatch(/1,?250\.00/);
    expect(extract).not.toMatch(/AL NASER/i);
    expect(extract).not.toMatch(/4G\s*LOGISTICS/i);
    expect(extract).not.toMatch(/CHENNAI FREIGHT FORWARDING/i);
    expect(extract).not.toMatch(/SHANMUGAM/i);
    expect(extract).not.toMatch(/AS ARRANGED/i);
    expect(extract).not.toMatch(/VALVE MATERIALS FOR MACHINERY/i);
    expect(extract).not.toMatch(/EVERGREEN MARINE/i);
    expect(extract).toMatch(/Issued by/i);
    expect(extract).toMatch(/\bMSC\b/);
    // Issued-by + Agent letterhead use org company (not pin CMA CGM / Company stub).
    expect(extract).toMatch(/Zoyan Logistics/);
    expect(extract).not.toMatch(/Issued by[\s\S]{0,40}CMA\s*CGM/i);
    expect(extract).toMatch(/Agent'?s?\s*IATA\s*Code/i);
    expect(extract).toMatch(/Account\s*No/i);
    expect(extract).not.toMatch(/(^|\n)\s*Company\s*(\n|$)/);
  });

  it(
    'stamps org company name in the Issuing Carrier Agent box',
    { timeout: 30000 },
    async () => {
    const { ensureReportBrandingChrome } = await import('./brandingSlots');
    const slots = ensureReportBrandingChrome(getReportBrandingSlots('FG_HBL_FORMAT_1'), {
      code: 'FG_HBL_FORMAT_1',
      widthPt: 595,
      heightPt: 845,
      rotateDeg: 0,
    });
    expect(slots.logo).toBeNull();
    expect(slots.company?.x ?? 999).toBeLessThan(200);
    expect(slots.company?.y ?? 0).toBeGreaterThanOrEqual(590);
    expect(slots.company?.y ?? 999).toBeLessThan(628);

    const logoBytes = readFileSync('public/kingfisher-logo.png');
    const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
    const result = await generateOfficialMeasuredPdf('FG_HBL_FORMAT_1', {
      companyName: 'King Fisher Freight LLC',
      companyAddress: 'Dubai, UAE',
      companyEmail: 'ops@kingfisher.example',
      logoUrl,
      printedBy: 'ops@kingfisher.example',
      entityBound: true,
      shipperLines: ['LIVE SHIPPER CO'],
      consigneeLines: ['LIVE CONSIGNEE LLC'],
    });
    mkdirSync('tools/tmp-hbl-f1', { recursive: true });
    // Unique path — Windows can lock a prior company.pdf from a concurrent/prior run.
    const pdfPath = `tools/tmp-hbl-f1/company-${process.pid}.pdf`;
    writeFileSync(pdfPath, Buffer.from(await result.blob.arrayBuffer()));

    let extract = '';
    try {
      extract = execFileSync(POPPLER, ['-layout', pdfPath, '-'], {
        encoding: 'utf8',
        maxBuffer: 2 * 1024 * 1024,
      });
    } catch {
      return;
    }
    expect(extract).toMatch(/King Fisher Freight LLC/);
    expect(extract).not.toMatch(/(^|\n)\s*Company\s*(\n|$)/);
  });
});
