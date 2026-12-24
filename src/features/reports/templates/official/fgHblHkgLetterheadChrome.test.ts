import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { FG_HBL_HKG_CODE } from './fgHblHkg/fgHblHkg.types';

const OUT = 'tools/tmp-hbl-out';

describe('FG_HBL_HKG issuer Email / Prepared By chrome', () => {
  it(
    'does not duplicate or clip org email; keeps Prepared By label',
    { timeout: 90000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const email = 'oliviacontentmarketing@gmail.com';
      const logoBytes = await import('node:fs').then((fs) =>
        fs.readFileSync('public/kingfisher-logo.png'),
      );
      const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
      const generated = await generateCatalogLayoutPdf(
        FG_HBL_HKG_CODE,
        {
          companyName: 'Zoyan Logistics',
          companyAddress: 'Dubai, UAE',
          companyPhone: '+971541266616',
          companyEmail: email,
          printedBy: email,
          logoUrl,
          entityBound: false,
        },
        { logoUrl, purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(4000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      writeFileSync(`${OUT}/FG_HBL_HKG_email_chrome.pdf`, bytes);

      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items.filter((i) => 'str' in i && String(i.str).trim()) as Array<{
        str: string;
        transform: number[];
      }>;
      const text = items.map((i) => i.str).join(' ');

      expect(text).toMatch(/Tel:\s*\+971541266616/i);
      expect(text).toMatch(/Email:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/Prepared By\s*:/i);
      expect(text).toMatch(/DRAFT/i);

      // Tel / Email / Prepared By stay inside the agent column (right of divider).
      for (const run of items) {
        if (!/^(Tel:|Email:|Prepared By)/i.test(run.str)) continue;
        expect(run.transform[4] || 0, run.str).toBeGreaterThanOrEqual(300);
      }

      // Issuer-band orphan: truncated email without Email:/Prepared By, y>100.
      // Footer Printed By @ y≈22 is expected and must not fail this check.
      const orphans = items.filter((i) => {
        const y = i.transform[5] || 0;
        if (y < 40) return false;
        if (/^Email:/i.test(i.str) || /Prepared By/i.test(i.str)) return false;
        return /oliviacontentmarketing@gm/i.test(i.str);
      });
      for (const run of orphans) {
        expect(run.str).toMatch(/oliviacontentmarketing@gmail\.com/);
        expect(run.transform[4] || 0).toBeGreaterThanOrEqual(300);
      }

      const emailLines = items.filter((i) => /^Email:/i.test(i.str));
      expect(emailLines.length).toBeLessThanOrEqual(1);
      expect(text).not.toMatch(/Email:[^\n]{0,40}oliviacontentmarketing@gmail[^. ]*\s+oliviacontentmarketing@gm(?!ail\.com)/i);

      // Logo + agent wipes must not leave floating party / Notify borders.
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const paths: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
      }
      const hasRule = (a: number, b: number, c: number) =>
        paths.some((coords) => coords.includes(a) && coords.includes(b) && coords.includes(c));
      expect(hasRule(713.5, 20, 300), 'missing Shipper|Consignee rule').toBe(true);
      expect(hasRule(640.5, 20, 300), 'missing Consignee|Notify rule').toBe(true);
      expect(hasRule(565.5, 20, 575), 'missing Notify bottom').toBe(true);
      expect(hasRule(299.5, 512, 791), 'missing party|agent divider').toBe(true);
      await doc.destroy();
    },
  );
});
