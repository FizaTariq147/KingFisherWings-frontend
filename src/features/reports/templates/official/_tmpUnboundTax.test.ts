import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now',
);

describe('tmp unbound repaired tax face', () => {
  it('redraws the repaired tax face', { timeout: 60_000 }, async () => {
    mkdirSync(OUT, { recursive: true });
    const generated = await generateOfficialMeasuredPdf('TAX_INVOICE_INDIA_RPM_REF_351', {
      companyName: 'Zoyan Logistics',
    });
    writeFileSync(
      path.join(OUT, 'UNBOUND-TAX-351.pdf'),
      Buffer.from(await generated.blob.arrayBuffer()),
    );
  });
});
