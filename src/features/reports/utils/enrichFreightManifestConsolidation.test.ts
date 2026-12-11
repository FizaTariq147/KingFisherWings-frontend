import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/features/jobs/services/job.service', () => ({
  jobService: {
    getById: vi.fn(),
    listHouseJobs: vi.fn(),
    listCargo: vi.fn(),
    listJobCharges: vi.fn(),
  },
}));

import { jobService } from '@/features/jobs/services/job.service';
import { enrichFreightManifestConsolidationChildren } from './resolveCatalogContextPdfData';

describe('enrichFreightManifestConsolidationChildren', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('leaves data unchanged for a house (child) job', async () => {
    vi.mocked(jobService.getById).mockResolvedValue({
      id: '11111111-1111-4111-a111-111111111111',
      parent_job_id: '22222222-2222-4222-a222-222222222222',
      job_number: 'HOUSE-1',
    } as never);

    const base = { jobNumber: 'HOUSE-1', entityBound: true };
    const next = await enrichFreightManifestConsolidationChildren(
      '11111111-1111-4111-a111-111111111111',
      base,
    );
    expect(next.tableRows).toBeUndefined();
    expect(jobService.listHouseJobs).not.toHaveBeenCalled();
  });

  it('builds one table row per house job under a consolidation master', async () => {
    const masterId = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    const houseA = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
    const houseB = 'cccccccc-cccc-4ccc-cccc-cccccccccccc';

    vi.mocked(jobService.getById).mockImplementation(async (id: string) => {
      if (id === masterId) {
        return {
          id: masterId,
          job_number: 'MASTER-1',
          parent_job_id: null,
        } as never;
      }
      if (id === houseA) {
        return {
          id: houseA,
          job_number: 'CHILD-1',
          parent_job_id: masterId,
          shipper_name: 'Shipper A',
          consignee_name: 'Consignee A',
          origin_port_code: 'INMAA',
          dest_port_code: 'AEJEA',
          hbl_number: 'HBL-A',
          pieces: 10,
          gross_weight: 1000,
          volume_cbm: 2.5,
          commodity: 'VALVES',
        } as never;
      }
      return {
        id: houseB,
        job_number: 'CHILD-2',
        parent_job_id: masterId,
        shipper_name: 'Shipper B',
        consignee_name: 'Consignee B',
        origin_port_code: 'INMAA',
        dest_port_code: 'AEJEA',
        hbl_number: 'HBL-B',
        pieces: 5,
        gross_weight: 500,
        volume_cbm: 1.2,
        commodity: 'PARTS',
      } as never;
    });

    vi.mocked(jobService.listHouseJobs).mockResolvedValue([
      {
        id: houseA,
        job_number: 'CHILD-1',
        parent_job_id: masterId,
        shipper_name: 'Shipper A',
        consignee_name: 'Consignee A',
        origin_port_code: 'INMAA',
        dest_port_code: 'AEJEA',
        pieces: 10,
      },
      {
        id: houseB,
        job_number: 'CHILD-2',
        parent_job_id: masterId,
        shipper_name: 'Shipper B',
        consignee_name: 'Consignee B',
        origin_port_code: 'INMAA',
        dest_port_code: 'AEJEA',
        pieces: 5,
      },
    ] as never);

    vi.mocked(jobService.listCargo).mockResolvedValue([]);
    vi.mocked(jobService.listJobCharges).mockImplementation(async (id: string) => {
      if (id === houseA) {
        return [
          {
            id: 'c1',
            charge_code: 'OFRT',
            description: 'Ocean Freight',
            sale_amount: 1000,
            currency_code: 'AED',
          },
        ] as never;
      }
      return [] as never;
    });

    const next = await enrichFreightManifestConsolidationChildren(masterId, {
      jobNumber: 'MASTER-1',
      entityBound: true,
      containerNo: 'CLHU123',
    });

    expect(next.tableRows).toHaveLength(2);
    expect(next.tableRows?.[0]?.[0]).toMatch(/HBL-A/i);
    expect(next.tableRows?.[0]?.[3]).toMatch(/Shipper A/i);
    expect(next.tableRows?.[0]?.[4]).toMatch(/Consignee A/i);
    expect(next.tableRows?.[0]?.[10]).toMatch(/Ocean Freight/i);
    expect(next.tableRows?.[1]?.[0]).toMatch(/HBL-B/i);
    expect(next.tableRows?.[1]?.[3]).toMatch(/Shipper B/i);
    expect(next.containerNo).toBe('CLHU123');
  });
});
