import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateHawbOfficialPdf } from './generateHawbOfficialPdf';

describe('HAWB Draft-1 product pagination', () => {
  it(
    'emits one face page + airway T&C as page 2 without a double outer box',
    { timeout: 60000 },
    async () => {
      const { blob } = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT_1',
        {
          companyName: 'Zoyan Logistics',
          companyAddress: 'Dubai, UAE',
          companyEmail: 'ops@zoyan.example',
        },
        { appendCustomerTerms: true },
      );
      mkdirSync('tools/tmp-hawb-draft1', { recursive: true });
      writeFileSync(
        'tools/tmp-hawb-draft1/system-face-terms.pdf',
        Buffer.from(await blob.arrayBuffer()),
      );

      const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
      expect(doc.numPages).toBe(2);
      const face = await doc.getPage(1);
      const faceText = (await face.getTextContent()).items
        .map((i) => ('str' in i ? i.str : ''))
        .join(' ');
      expect(faceText).toMatch(/HOUSE AIR WAYBILL/i);
      expect(faceText).toMatch(/Zoyan Logistics/i);
      expect(faceText).toMatch(/Notify Party/i);
      expect(faceText.toLowerCase()).not.toContain('fresa');

      // Pin outer ~20.5/574.5 only once — no bare-Draft invent (~10/585) and no
      // restroked ±0.5pt twin frame (constructPath + CTM, pdf.js modern ops).
      const ops = await face.getOperatorList();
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
      const apply = (m: M, x: number, y: number) => [
        m[0] * x + m[2] * y + m[4],
        m[1] * x + m[3] * y + m[5],
      ] as const;
      let ctm = stack[0]!;
      let bareDraftOuterHits = 0;
      let draft1OuterHits = 0;
      const draft1Xs = new Set<string>();
      for (let i = 0; i < ops.fnArray.length; i += 1) {
        const fn = ops.fnArray[i];
        const a = (ops.argsArray[i] || []) as number[] | number[][];
        if (fn === OPS.save) stack.push(ctm.slice() as M);
        else if (fn === OPS.restore) {
          stack.pop();
          ctm = stack[stack.length - 1]!;
        } else if (fn === OPS.transform) {
          ctm = mul(a as number[], ctm);
          stack[stack.length - 1] = ctm;
        } else if (fn === OPS.constructPath) {
          const codes = a[0] as number[];
          const coords = a[1] as number[];
          let pi = 0;
          let cx = 0;
          let cy = 0;
          for (const code of codes) {
            if (code === 13) {
              const [x, y] = apply(ctm, coords[pi]!, coords[pi + 1]!);
              pi += 2;
              cx = x;
              cy = y;
            } else if (code === 14) {
              const [x, y] = apply(ctm, coords[pi]!, coords[pi + 1]!);
              pi += 2;
              if (Math.abs(x - cx) < 1.5 && Math.abs(y - cy) > 700) {
                const mid = (cx + x) / 2;
                if (Math.abs(mid - 10.5) < 1.5 || Math.abs(mid - 584.5) < 1.5) {
                  bareDraftOuterHits += 1;
                }
                if (Math.abs(mid - 20.5) < 1.5 || Math.abs(mid - 574.5) < 1.5) {
                  draft1OuterHits += 1;
                  draft1Xs.add(mid.toFixed(1));
                }
              }
              cx = x;
              cy = y;
            } else if (code !== 18) {
              /* non move/line/close — skip coords conservatively */
            }
          }
        }
      }
      expect(bareDraftOuterHits, 'bare-Draft outer wall must not be drawn on Draft-1').toBe(0);
      expect(draft1OuterHits, 'pin Draft-1 outer wall should be present').toBeGreaterThan(0);
      // One embedded outer (L+R = 2). Extra restroke twins used to push this to 6+.
      expect(draft1OuterHits, 'no double outer page box').toBeLessThanOrEqual(2);

      const terms = await doc.getPage(2);
      const termsText = (await terms.getTextContent()).items
        .map((i) => ('str' in i ? i.str : ''))
        .join(' ');
      expect(termsText).toMatch(/NOTICE CONCERNING CARRIER/i);
      expect(termsText).toMatch(/CONDITIONS OF CONTRACT/i);
      await doc.destroy();
    },
  );
});
