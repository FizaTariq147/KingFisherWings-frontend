import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateHawbOfficialPdf } from './generateHawbOfficialPdf';

describe('HAWB Draft-1 overlap fix', () => {
  it(
    'does not stack shipper/consignee phone+email on the same baseline',
    { timeout: 45000 },
    async () => {
      const { blob } = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT_1',
        {
          entityBound: true,
          companyName: 'Zoyan Logistics',
          companyPhone: '+971541266616',
          hawbNo: 'JBJOBAE112600024',
          jobNumber: 'JOB/AE/11/26/00024',
          shipperLines: [
            'Hassan Ahmed',
            'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
            'Faisalabad, AE',
            '+97134878928',
            'hafsaanwaar8@gmail.com',
          ],
          consigneeLines: [
            'Hafsa Anwaar',
            'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
            'Faisalabad, PK',
            '+923487892866',
            'hafsaanwaar8@gmail.com',
          ],
          pieces: '10',
          grossWeight: '100',
          measurement: '100',
          pol: 'AEAUH',
          pod: 'AUABP',
        },
        { appendCustomerTerms: false },
      );

      const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i) => 'str' in i && String(i.str).trim())
        .map((i) => {
          const t = (i as { transform: number[]; str: string }).transform;
          return { y: +t[5].toFixed(1), x: +t[4].toFixed(1), s: String((i as { str: string }).str) };
        });

      const byY = new Map<string, string[]>();
      for (const it of items) {
        if (it.x > 100) continue; // left party column only
        const key = String(it.y);
        const list = byY.get(key) || [];
        list.push(it.s);
        byY.set(key, list);
      }
      for (const [y, strs] of byY) {
        expect(strs.length, `stacked at y=${y}: ${strs.join(' | ')}`).toBeLessThanOrEqual(1);
      }

      const text = items.map((i) => i.s).join(' ');
      expect(text).not.toMatch(/JOB NO\.: JOB\/AE\/11\/26\/00024[\s\S]*JOB NO\.: JOB\/AE/);
      // Accounting band must not repeat the job number as freight text collision source.
      const accountingHits = items.filter((i) => i.y > 450 && i.y < 470 && /JOB NO/i.test(i.s));
      expect(accountingHits.length).toBe(0);
      // Party addresses must wrap fully — not truncate mid-street.
      expect(text).toMatch(/Peoples colony/i);
      expect(text).toMatch(/faisalabad/i);
      expect(text).toMatch(/Hassan Ahmed/i);
      expect(text).toMatch(/Hafsa Anwaar/i);
      const shipperBand = items.filter((i) => i.y >= 708 && i.y <= 800 && i.x < 100);
      expect(shipperBand.some((i) => /colony|faisalabad|Pakistan/i.test(i.s))).toBe(true);
      await doc.destroy();
    },
  );

  it(
    'keeps nature inside the page and does not stamp full airline name as By-carrier',
    { timeout: 45000 },
    async () => {
      const longNature =
        'GENERAL MERCHANDISE STC ELECTRONIC COMPONENTS AND ACCESSORIES PACKED IN CARTONS AS PER INVOICE';
      const { blob } = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT_1',
        {
          entityBound: true,
          companyName: 'Zoyan Logistics',
          carrier: 'EMIRATES',
          hawbNo: '176-99998888',
          pieces: '2',
          grossWeight: '10',
          commodity: longNature,
          pol: 'AEAUH',
          pod: 'AUABP',
        },
        { appendCustomerTerms: false },
      );
      const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
      const page = await doc.getPage(1);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[]; width?: number } => 'str' in i && 'transform' in i)
        .map((i) => ({
          str: i.str,
          x: i.transform[4] ?? 0,
          y: i.transform[5] ?? 0,
          w: i.width ?? 0,
        }));
      // Nature must not exit the right page edge.
      for (const it of items) {
        if (!/GENERAL|MERCHANDISE|ELECTRONIC|COMPONENTS|CARTONS/i.test(it.str)) continue;
        expect(it.x + it.w, `nature overflow: ${it.str}`).toBeLessThanOrEqual(viewport.width + 1);
      }
      // By-first-Carrier cell (~y 512) must not get the full airline name.
      const byCarrierBand = items.filter(
        (i) => i.y > 505 && i.y < 520 && i.x < 120 && /\bEMIRATES\b/i.test(i.str),
      );
      expect(byCarrierBand.length).toBe(0);
      // Mis-keyed carrier slot must not paint airline into the Consignee band.
      const consigneeBandCarrier = items.filter(
        (i) => i.y > 640 && i.y < 690 && i.x < 80 && /\bEMIRATES\b/i.test(i.str),
      );
      expect(consigneeBandCarrier.length).toBe(0);
      expect(items.some((i) => /AS ARRANGED/i.test(i.str))).toBe(true);
      expect(items.some((i) => /^AS ARRAN$/i.test(i.str.trim()))).toBe(false);
      // Nature goods + CTN under-pieces (pin has both).
      expect(items.some((i) => /GENERAL MERCHANDISE|ELECTRONIC/i.test(i.str))).toBe(true);
      await doc.destroy();
    },
  );

  it(
    'paints org logo in the pin logo box when logoUrl is set',
    { timeout: 45000 },
    async () => {
      // 1×1 PNG (pdf-lib embeddable)
      const logoUrl =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
      const { blob } = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT_1',
        {
          entityBound: true,
          companyName: 'Zoyan Logistics',
          logoUrl,
          hawbNo: 'JBJOBAE112600024',
        },
        { appendCustomerTerms: false },
      );
      const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
      const page = await doc.getPage(1);
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      type M = [number, number, number, number, number, number];
      const stack: M[] = [[1, 0, 0, 1, 0, 0]];
      const mul = (a: number[], b: M): M => [
        a[0]! * b[0] + a[1]! * b[2],
        a[0]! * b[1] + a[1]! * b[3],
        a[2]! * b[0] + a[3]! * b[2],
        a[2]! * b[1] + a[3]! * b[3],
        a[4]! * b[0] + a[5]! * b[2] + b[4],
        a[4]! * b[1] + a[5]! * b[3] + b[5],
      ];
      let ctm = stack[0]!;
      const imageBoxes: Array<{ x: number; y: number; w: number; h: number }> = [];
      for (let i = 0; i < ops.fnArray.length; i += 1) {
        const fn = ops.fnArray[i];
        const a = (ops.argsArray[i] || []) as number[];
        if (fn === OPS.save) stack.push(ctm.slice() as M);
        else if (fn === OPS.restore) {
          stack.pop();
          ctm = stack[stack.length - 1]!;
        } else if (fn === OPS.transform) {
          ctm = mul(a, ctm);
          stack[stack.length - 1] = ctm;
        } else if (
          fn === OPS.paintImageXObject ||
          fn === OPS.paintInlineImageXObject ||
          fn === OPS.paintImageMaskXObject
        ) {
          imageBoxes.push({
            x: ctm[4],
            y: ctm[5],
            w: Math.hypot(ctm[0], ctm[1]),
            h: Math.hypot(ctm[2], ctm[3]),
          });
        }
      }
      expect(imageBoxes.length, `expected logo image; got ${JSON.stringify(imageBoxes)}`).toBeGreaterThan(
        0,
      );
      const inPinBox = imageBoxes.some(
        (b) => b.x > 420 && b.x < 520 && b.y > 740 && b.y < 800 && b.w >= 1 && b.h >= 1,
      );
      expect(inPinBox, `logo not in pin box: ${JSON.stringify(imageBoxes)}`).toBe(true);
      const text = (await page.getTextContent()).items
        .map((i) => ('str' in i ? i.str : ''))
        .join(' ');
      // Full job HAWB should appear in footer even if badge shrinks.
      expect(text).toMatch(/JBJOBAE112600024/);
      await doc.destroy();
    },
  );
});
