import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from '../generateOfficialMeasuredPdf';
import { jobRecordToFormatPdfData } from '../../../utils/resolveCatalogContextPdfData';

const CODE = 'HBL_DRAFT_REPORT_FORMAT_29';
const OUT = 'tools/tmp-f29-hkg';

describe('HBL_DRAFT_REPORT_FORMAT_29 job BL / Job No', () => {
  it('maps HBL from sea_fcl_details / bl_number when job.hbl_number is empty', () => {
    const fromSea = jobRecordToFormatPdfData({
      job_number: 'JOB/FE/11/26/00015',
      sea_fcl_details: { hbl_number: 'HBL-SEA-0015' },
    });
    expect(fromSea.hblNo).toBe('HBL-SEA-0015');
    expect(fromSea.jobNumber).toBe('JOB/FE/11/26/00015');

    const fromBl = jobRecordToFormatPdfData({
      job_number: 'JOB/FE/11/26/00015',
      bl_number: 'BL-TOP-0015',
    });
    expect(fromBl.hblNo).toBe('BL-TOP-0015');
  });

  it(
    'stamps live BL under MTD/B/L.No and Job No on the value row (not the label)',
    { timeout: 90000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = readFileSync('public/kingfisher-logo.png');
      const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
      const result = await generateOfficialMeasuredPdf(CODE, {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub, Dubai',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        logoUrl,
        printedBy: 'ops@zoyan.example',
        entityBound: true,
        hblNo: 'HBL-JOB-0015',
        jobNumber: 'JOB/FE/11/26/00015',
        shipperLines: ['LIVE SHIPPER'],
        consigneeLines: ['LIVE CONSIGNEE'],
      });
      const bytes = new Uint8Array(await result.blob.arrayBuffer());
      writeFileSync(`${OUT}/${CODE}-job-fields.pdf`, bytes);

      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items.filter((i) => 'str' in i && String(i.str).trim()) as Array<{
        str: string;
        transform: number[];
      }>;

      const blLabel = items.find((i) => /MTD\s*\/\s*B\/L\.?\s*No/i.test(i.str));
      expect(blLabel, 'MTD / B/L.No: label must stay intact').toBeTruthy();
      // Redrawn below cell-top rule (~787) with clearance for ascenders.
      expect(blLabel!.transform[5]).toBeGreaterThan(774);
      expect(blLabel!.transform[5]).toBeLessThan(782);

      const bl = items.find((i) => /HBL-JOB-0015/i.test(i.str));
      expect(bl).toBeTruthy();
      expect(bl!.transform[4]).toBeGreaterThan(290);
      expect(bl!.transform[4]).toBeLessThan(320);
      expect(bl!.transform[5]).toBeGreaterThan(764);
      expect(bl!.transform[5]).toBeLessThan(772);
      // Value must sit below the label baseline.
      expect(bl!.transform[5]).toBeLessThan(blLabel!.transform[5] - 4);

      const job = items.find((i) => /JOB\/FE\/11\/26\/00015/i.test(i.str));
      expect(job).toBeTruthy();
      // Value row under Job No: (pin y≈656), not label row (y≈664.7),
      // and below logo-cell floor (y≈671.8).
      expect(job!.transform[5]).toBeGreaterThan(650);
      expect(job!.transform[5]).toBeLessThan(662);
      expect(job!.transform[5]).toBeLessThan(671);
      expect(job!.transform[4]).toBeGreaterThan(290);
      expect(job!.transform[4]).toBeLessThan(320);

      const text = items.map((i) => i.str).join(' ');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/CEXP190150/i);
      expect(text).toMatch(/MULTIMODAL\s+TRANSPORT/i);
      expect(text).toMatch(/Consignor/i);
      expect(text).toMatch(/LIVE SHIPPER/i);
      expect(text).toMatch(/LIVE CONSIGNEE/i);

      // Party values must stay under Consignor top rule (y=787) — never title-band.
      for (const run of items.filter((i) => /LIVE (SHIPPER|CONSIGNEE)/i.test(i.str))) {
        expect(run.transform[5], `"${run.str}" spilled above Consignor top`).toBeLessThan(787);
        expect(run.transform[4], `"${run.str}" must stay in left party column`).toBeLessThan(300);
      }
      const consignLabel = items.find((i) => /^Consignor/i.test(i.str));
      expect(consignLabel).toBeTruthy();
      expect(consignLabel!.transform[5]).toBeGreaterThan(774);
      expect(consignLabel!.transform[5]).toBeLessThan(786);

      // Logo-cell floor + Job-row rules must be restroked after branding wipes.
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const paths: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
      }
      const hasRule = (y: number, x1: number, x2: number) =>
        paths.some(
          (c) =>
            c.includes(y) && c.includes(x1) && c.includes(x2),
        );
      expect(hasRule(787, 15.5, 299.3), 'missing Consignor top border').toBe(true);
      expect(hasRule(671.8, 299.3, 583), 'missing logo-cell floor').toBe(true);
      expect(hasRule(649.6, 299.3, 583), 'missing Job-row floor').toBe(true);
      // Place and Date / Pages boxes (signature wipe must not erase these).
      expect(hasRule(107.1, 299.3, 583), 'missing Place/Date top').toBe(true);
      expect(hasRule(83.2, 299.3, 583), 'missing Place/Date floor').toBe(true);
      expect(
        paths.some((c) => c.includes(447.1) && c.includes(83.2) && c.includes(107.1)),
        'missing Pages divider',
      ).toBe(true);
      await doc.destroy();
    },
  );
});
