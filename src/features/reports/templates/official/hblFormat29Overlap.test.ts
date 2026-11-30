import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getReportBrandingSlots } from './brandingSlots';
import { getOfficialMeasuredFace } from './officialFaceRegistry';

const CODE = 'HBL_DRAFT_REPORT_FORMAT_29';
const OUT = 'tools/tmp-f29-hkg';

describe('HBL_DRAFT_REPORT_FORMAT_29 catalogue generate (overlap)', () => {
  it('has measured face and right-side branding (not shipper band)', () => {
    const face = getOfficialMeasuredFace(CODE);
    expect(face).toBeTruthy();
    const slots = getReportBrandingSlots(CODE);
    expect(slots).toBeTruthy();
    if (slots?.logo) {
      expect(slots.logo.x).toBeGreaterThan(200);
    }
    if (slots?.company) {
      expect(slots.company.x).toBeGreaterThan(200);
    }
  });

  it(
    'org address does not stack over Consignor; no BL_SERVICE_TYPE placeholder',
    { timeout: 90000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = readFileSync('public/kingfisher-logo.png');
      const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
      const generated = await generateCatalogLayoutPdf(
        CODE,
        {
          companyName: 'Zoyan Logistics',
          companyAddress:
            'QUICK TRANSPORT SERVICES LLC, ABU DHABI, UAE, QuickParcel hub Dubai Airport Free Zone',
          companyPhone: '+971541266616',
          companyEmail: 'ops@zoyan.example',
          logoUrl,
          printedBy: 'ops@zoyan.example',
          entityBound: false,
        },
        { logoUrl, purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(4000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      writeFileSync(`${OUT}/${CODE}.pdf`, bytes);

      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items.filter((i) => 'str' in i && String(i.str).trim()) as Array<{
        str: string;
        transform: number[];
      }>;

      const quick = items.filter((i) => /QUICK\s*TRANSPORT/i.test(i.str));
      const abu = items.filter((i) => /ABU\s*DHABI/i.test(i.str));
      // Org address must sit in the right agent/issuer band (x > ~280), never shipper.
      for (const run of [...quick, ...abu]) {
        const x = run.transform[4] || 0;
        expect(x, `org glyph "${run.str}" x=${x}`).toBeGreaterThan(280);
      }

      const text = items.map((i) => i.str).join(' ');
      expect(text).not.toMatch(/--BL_SERVICE_TYPE--|~BL_SERVICE_TYPE~/i);
      expect(text).toMatch(/Zoyan Logistics/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      await doc.destroy();
    },
  );
});
