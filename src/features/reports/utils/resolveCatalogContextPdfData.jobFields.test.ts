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
    expect(data.shipperAccountNo).toBeUndefined();
    expect(data.consigneeAccountNo).toBeUndefined();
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

  it('binds HBL face fields from cargo, containers, notify and sea meta', () => {
    const data = jobRecordToFormatPdfData({
      job_number: 'JOB/SEA/HBL/0007',
      job_type: 'SEA_FCL_EXPORT',
      notify_name: 'Notify Agent FZCO',
      pieces: 99,
      gross_weight: 1,
      volume_cbm: 0,
      net_weight: 8500,
      service_scope: 'Door to CY',
      number_of_originals: 3,
      sea_fcl_details: {
        hbl_number: 'HBL-0007',
        mbl_number: 'MBL-0007',
        booking_number: 'BK-0007',
        vessel_name: 'EVER GIVEN',
        voyage_number: '001E',
        place_of_receipt: 'Nhava Sheva CFS',
        place_of_delivery: 'Jebel Ali',
        freight_terms: 'Prepaid',
        sailed_at: '2026-05-01',
        stuffing_location: 'CY',
        transhipment_port: 'Colombo',
      },
      containers: [
        {
          id: 'c1',
          container_type_id: 't1',
          container_number: 'MSCU1111111',
          seal_number: 'SEAL-A',
          container_type_name: "40' HC",
          gross_weight: 18000,
          cbm: 55,
        },
        {
          id: 'c2',
          container_type_id: 't1',
          container_number: 'MSCU2222222',
          seal_number: 'SEAL-B',
          container_type_code: '40HC',
          gross_weight: 12000,
          cbm: 40,
        },
      ],
      cargo: [
        {
          marks_numbers: 'MK-1',
          description: 'VALVE MATERIALS',
          packages: 40,
          gross_weight: 10000,
          measurement: 30,
        },
        {
          marks_numbers: 'MK-2',
          commodity: 'MACHINERY PARTS',
          packages: 20,
          gross_weight: 5000,
          measurement: 15,
        },
      ],
    });

    expect(data.hblNo).toBe('HBL-0007');
    expect(data.bookingNo).toBe('BK-0007');
    expect(data.referenceNo).toBe('MBL-0007');
    expect(data.mawbNo).toBe('MBL-0007');
    expect(data.notifyLines).toEqual(['Notify Agent FZCO']);
    // Packages from cargo — not container count (2).
    expect(data.pieces).toBe('60');
    expect(data.grossWeight).toBe('15000');
    expect(data.measurement).toBe('45');
    expect(data.netWeight).toBe('8500');
    expect(data.commodity).toMatch(/VALVE MATERIALS/);
    expect(data.commodity).toMatch(/MACHINERY PARTS/);
    expect(data.containerNo).toMatch(/MSCU1111111/);
    expect(data.containerNo).toMatch(/MSCU2222222/);
    expect(data.sealNo).toMatch(/SEAL-A/);
    expect(data.containerType).toMatch(/40/);
    expect(data.loadType).toBe('CY');
    expect(data.preCarriage).toMatch(/Door to CY|Colombo/);
    expect(data.shippedOnBoardDate).toBeTruthy();
    expect(data.numberOfBls).toBe('3');
    expect(data.marks).toMatch(/MK-1/);
    expect(data.containerRows?.length).toBe(2);
    expect(data.freightTermsNote).toBe('Prepaid');
    expect(data.placeOfReceipt).toBe('Nhava Sheva CFS');
    expect(data.placeOfDelivery).toBe('Jebel Ali');
  });

  it('binds shipper and consignee account numbers from job party fields', () => {
    const explicit = jobRecordToFormatPdfData({
      job_number: 'JOB/AIR/AWB/0001',
      shipper_account_number: 'SHP-10021',
      consignee_account_no: 'CNE-20045',
      shipper_code: 'IGNORE-SHIPPER',
      consignee_code: 'IGNORE-CONSIGNEE',
    });
    expect(explicit.shipperAccountNo).toBe('SHP-10021');
    expect(explicit.consigneeAccountNo).toBe('CNE-20045');

    const fromParty = jobRecordToFormatPdfData({
      job_number: 'JOB/AIR/AWB/0002',
      shipper: { name: 'Nested Shipper LLC', code: 'SHP-CODE' },
      consignee: { name: 'Nested Consignee SA', account_number: 'CNE-ACCT' },
      shipper_code: 'SHP-FLAT',
      consignee_code: 'CNE-FLAT',
    });
    expect(fromParty.shipperAccountNo).toBeUndefined();
    expect(fromParty.consigneeAccountNo).toBe('CNE-ACCT');
  });

  it('falls marks back to container numbers when cargo marks are empty', () => {
    const data = jobRecordToFormatPdfData({
      job_number: 'JOB/SEA/HBL/0008',
      containers: [
        {
          id: 'c1',
          container_type_id: 't1',
          container_number: 'MSCU9999999',
        },
      ],
      cargo: [{ description: 'GENERAL CARGO', packages: 10 }],
    });
    expect(data.marks).toBe('MSCU9999999');
    expect(data.commodity).toMatch(/GENERAL CARGO/);
    expect(data.pieces).toBe('10');
  });
});

