import { describe, it, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { getOfficialMeasuredFace } from './officialFaceRegistry';

describe('footer lines', () => {
  it('dump', () => {
    for (const code of ['INVOICE_REPORT_FORMAT_15_INVOICE_FCY', 'INVOICE_REPORT_FORMAT_14_INVOICE']) {
      const face = getOfficialMeasuredFace(code)!;
      const lines = (face.pages[0]!.lines || []).filter((l) => Math.min(l[1], l[3]) < 50);
      const rects = (face.pages[0]!.rects || []).filter((r) => r[1] < 50);
      writeFileSync(
        `reports/qa/fresa-multi-format/invoice-format15-fcy/_footer-${code.slice(-12)}.json`,
        JSON.stringify({ code, lines, rects, texts: face.pages[0]!.texts.filter((t) => (t[2] || 0) < 50) }, null, 2),
      );
    }
    expect(true).toBe(true);
  });
});
