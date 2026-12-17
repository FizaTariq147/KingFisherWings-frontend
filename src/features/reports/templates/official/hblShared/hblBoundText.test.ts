import { describe, expect, it } from 'vitest';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { hblFitWholeWords, hblWrapWords } from './hblBoundText';

describe('hblBoundText wrap', () => {
  it('fits multi-word ports on word boundaries (no mid-word clip)', async () => {
    const pdf = await PDFDocument.create();
    pdf.registerFontkit(fontkit);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const long =
      'CHENNAI PORT TRUST TERMINAL COMPLEX (EX MADRAS), INDIA';
    const fitted = hblFitWholeWords(font, long, 7.6, 138);
    expect(fitted).toBeTruthy();
    expect(fitted).not.toMatch(/TERMINAL C$/i);
    // Ends on a complete word from the input.
    const last = fitted.split(/\s+/).pop()!;
    expect(long.split(/\s+/)).toContain(last);
  });

  it('wraps commodity across lines without discarding the last words mid-token', async () => {
    const pdf = await PDFDocument.create();
    pdf.registerFontkit(fontkit);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const goods =
      'VALVE MATERIALS FOR MACHINERY PARTS INCLUDING GASKETS AND FLANGES';
    const { lines } = hblWrapWords(font, goods, 7.6, 190, 4);
    expect(lines.length).toBeGreaterThan(1);
    const joined = lines.join(' ');
    expect(joined).toMatch(/VALVE MATERIALS/i);
    // Last line ends on a whole word from the source.
    const last = lines[lines.length - 1]!.split(/\s+/).pop()!;
    expect(goods.split(/\s+/)).toContain(last);
  });
});
