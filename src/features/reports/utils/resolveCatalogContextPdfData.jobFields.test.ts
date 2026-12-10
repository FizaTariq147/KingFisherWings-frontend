import { describe, expect, it } from 'vitest';
import { jobRecordToFormatPdfData } from './resolveCatalogContextPdfData';

describe('jobRecordToFormatPdfData (job → Reports formats)', () => {
  it('picks nested ports, parties, sea places, marks, freight and flight', () => {
    const data = jobRecordToFormatPdfData({
      job_number: 'JOB/FE/12/26/00042',
      shipper_name: '',
      consignee_name: '',
      origin_port_code: '',
      dest_port_code: '',
      shipper: { name: 'Nested Shipper LLC' },
      consignee: { name: 'Nested Consignee SA' },
      origin_port: { name: 'Nhava Sheva', code: 'INNSA' },
      destination_port: { name: 'Jebel Ali', code: 'AEJEA' },
      sea_fcl_details: {
        place_of_receipt: 'Mundra ICD',
        place_of_delivery: 'Dubai Free Zone',
        vessel_name: 'MSC LORETO',
        voyage_number: '0XYZ1',
        booking_number: 'BK-NEST-0042',
        hbl_number: 'HBL-NEST-0042',
        mbl_number: 'MBL-NEST-0042',
        incoterms: 'FOB',
        freight_terms: 'Prepaid',
        etd: '2026-04-01',
        eta: '2026-04-18',
      },
      commodity_description: 'General merchandise — long description',
      freight_payable_at: 'Dubai',
      container_number: 'MSCU1234567',
      cargo: [{ marks_numbers: 'CTN 1-20' }, { marks_numbers: 'CTN 21-40' }],
      flight_number: '',
      currency_code: 'USD',
    });

    expect(data.jobNumber).toBe('JOB/FE/12/26/00042');
    expect(data.shipperLines).toEqual(['Nested Shipper LLC']);
    expect(data.consigneeLines).toEqual(['Nested Consignee SA']);
    expect(data.notifyLines).toEqual(['Nested Consignee SA']);
    expect(data.billToName).toBe('Nested Consignee SA');
    // Route/commodity must not pollute Bill To address on invoice formats.
    expect(data.billToAddress).toBeUndefined();
    expect(data.pol).toBe('Nhava Sheva');
    expect(data.pod).toBe('Jebel Ali');
    expect(data.placeOfReceipt).toBe('Mundra ICD');
    expect(data.placeOfDelivery).toBe('Dubai Free Zone');
    expect(data.portOfLoading).toBe('Nhava Sheva');
    expect(data.portOfDischarge).toBe('Jebel Ali');
    expect(data.vesselFlight).toMatch(/MSC LORETO/);
    expect(data.vesselFlight).toMatch(/0XYZ1/);
    expect(data.voyageNo).toBe('0XYZ1');
    expect(data.bookingNo).toBe('BK-NEST-0042');
    expect(data.hblNo).toBe('HBL-NEST-0042');
    expect(data.referenceNo).toBe('MBL-NEST-0042');
    expect(data.incoterm).toBe('FOB');
    expect(data.freightTermsNote).toBe('Prepaid');
    expect(data.freightPayableAt).toBe('Dubai');
    expect(data.marks).toBe('CTN 1-20, CTN 21-40');
    expect(data.containerNo).toBe('MSCU1234567');
    expect(data.commodity).toMatch(/General merchandise/);
    expect(data.etd).toBeTruthy();
    expect(data.eta).toBeTruthy();
    expect(data.currencyCode).toBe('USD');
  });

  it('maps air flight into vesselFlight and BL alias into hblNo', () => {
    const air = jobRecordToFormatPdfData({
      job_number: 'JOB-AIR-9',
      flight_number: 'EK512',
      airline_name: 'Emirates',
      air_details: { hawb_number: '176-12345678', mawb_number: '176-87654321' },
      origin_port_name: 'DXB',
      dest_port_name: 'LHR',
    });
    expect(air.vesselFlight).toMatch(/EK512/);
    expect(air.vesselFlight).toMatch(/Emirates/);
    expect(air.hawbNo).toBe('176-12345678');
    expect(air.mawbNo).toBe('176-87654321');

    const fromBl = jobRecordToFormatPdfData({
      job_number: 'JOB/FE/11/26/00015',
      bl_number: 'BL-TOP-0015',
    });
    expect(fromBl.hblNo).toBe('BL-TOP-0015');
    expect(fromBl.jobNumber).toBe('JOB/FE/11/26/00015');
  });
});
