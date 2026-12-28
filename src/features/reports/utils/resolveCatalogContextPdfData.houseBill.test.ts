import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

vi.mock('@/features/jobs/services/job.service', () => ({
  jobService: new Proxy({} as Record<string, unknown>, {
    get: (bag, key: string) => (bag[key] ??= vi.fn(async () => [])),
  }),
}));
vi.mock('@/features/invoices/utils/loadInvoiceJobForPdf', () => ({ loadInvoiceJobForPdf: vi.fn() }));

import { loadInvoiceJobForPdf } from '@/features/invoices/utils/loadInvoiceJobForPdf';
import { jobService } from '@/features/jobs/services/job.service';
import { generateCatalogLayoutPdf } from './generateCatalogLayoutPdf';
import { houseBillNumber, jobRecordToFormatPdfData, resolveCatalogContextPdfData } from './resolveCatalogContextPdfData';

const JOB_ID = '11111111-1111-4111-a111-111111111111';

async function firstPage(blob: Blob): Promise<string> {
  const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()), useSystemFonts: true }).promise;
  const { items } = await (await doc.getPage(1)).getTextContent();
  await doc.destroy();
  return items.map((i) => ('str' in i ? String(i.str) : '')).join(' ');
}

describe('house bill of lading number', () => {
  beforeEach(() => vi.clearAllMocks());

  it('comes from the bills on the job, never a master bill or an air waybill', () => {
    const master = { bl_type: 'MBL', bl_number: 'M-1' };
    expect(houseBillNumber([master, { bl_type: 'HAWB', bl_number: 'A-1' }])).toBeUndefined();
    expect(houseBillNumber([master, { bl_type: 'ORIGINAL', bl_number: 'O-1' }, { bl_type: 'HBL', bl_number: 'H-1' }])).toBe('H-1');
    expect(jobRecordToFormatPdfData({ bl_number: 'M-1', bills_of_lading: [master, { bl_type: 'BL', bl_number: 'B-1' }] }).hblNo).toBe('B-1');
  });

  it('uses the number received from the agent, and the job field first', () => {
    const agent = { hbl_number_from_agent: 'AG-1' };
    expect(jobRecordToFormatPdfData({ sea_fcl_details: agent }).hblNo).toBe('AG-1');
    expect(jobRecordToFormatPdfData({ sea_fcl_details: { ...agent, hbl_number: 'H-1' } }).hblNo).toBe('H-1');
  });

  it.each(['HBL_KINGFISHER_WINGS', 'HBL_KINGFISHER_WINGS_DRAFT_1_1'])(
    '%s prints a number that exists only as a bill on the job',
    { timeout: 90_000 },
    async (code) => {
      vi.mocked(loadInvoiceJobForPdf).mockResolvedValue({ id: JOB_ID, job_number: 'JOB-77', sea_fcl_details: {} } as never);
      vi.mocked(jobService.listBillsOfLading).mockResolvedValue([{ id: '1', bl_type: 'HBL', bl_number: 'KFW-HBL-000777' }]);
      const data = await resolveCatalogContextPdfData({ job_id: JOB_ID }, { formatCode: code });
      expect(data.hblNo).toBe('KFW-HBL-000777');
      const made = await generateCatalogLayoutPdf(code, data, { purpose: 'generate' });
      expect(await firstPage(made!.blob)).toContain('KFW-HBL-000777');
    },
  );
});
