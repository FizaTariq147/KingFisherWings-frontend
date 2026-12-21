import { describe, expect, it } from 'vitest';
import { invoiceRecordToFormatPdfData } from './generateInvoiceFormatLayoutPdf';
import {
  jobRecordToFormatPdfData,
  mergeJobPdfData,
} from './resolveCatalogContextPdfData';

describe('invoice+job PDF resolve (charges preferred, routing from job)', () => {
  it('keeps invoice number/charges and fills POL/POD/vessel from the linked job', () => {
    const invoice = invoiceRecordToFormatPdfData({
      invoice_number: 'INV-LIVE-1001',
      invoice_date: '2026-03-01',
      due_date: '2026-03-31',
      job_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
      job_number: 'JOB-9001',
      party_name: 'Live Bill To LLC',
      currency_code: 'INR',
      subtotal: 1000,
      tax_total: 180,
      total_amount: 1180,
      lines: [
        {
          description: 'Ocean Freight Live Long Description That Should Wrap',
          quantity: 1,
          unit_price: 1000,
          amount: 1000,
          tax_amount: 180,
          sac: '996511',
        },
      ],
    });

    const job = jobRecordToFormatPdfData({
      job_number: 'JOB-9001',
      origin_port_code: '',
      origin_port_name: 'Nhava Sheva',
      dest_port_code: '',
      dest_port_name: 'Jebel Ali',
      place_of_receipt: 'Mumbai ICD',
      place_of_delivery: 'Dubai Free Zone',
      vessel_name: 'CMA CGM TITAN',
      voyage_number: '0ABCE',
      carrier_name: 'CMA CGM',
      etd: '2026-03-10',
      eta: '2026-03-20',
      currency_code: 'USD',
    });

    const merged = mergeJobPdfData(invoice, job);

    expect(merged.invoiceNumber).toBe('INV-LIVE-1001');
    expect(merged.jobNumber).toBe('JOB-9001');
    expect(merged.lines).toHaveLength(1);
    expect(merged.lines?.[0]?.description).toMatch(/Ocean Freight Live/);
    expect(merged.lines?.[0]?.sac).toBe('996511');
    expect(merged.pol).toBe('Nhava Sheva');
    expect(merged.pod).toBe('Jebel Ali');
    expect(merged.placeOfReceipt).toBe('Mumbai ICD');
    expect(merged.portOfDischarge).toBe('Jebel Ali');
    expect(merged.vesselFlight).toMatch(/CMA CGM TITAN/);
    expect(merged.vesselFlight).toMatch(/0ABCE/);
    expect(merged.etd).toBeTruthy();
    expect(merged.eta).toBeTruthy();
    // Invoice currency wins when already set.
    expect(merged.currencyCode).toBe('INR');
    // Total is the sum of charge line amounts when charges are present.
    expect(merged.total).toBe('1,000.00');
  });

  it('sums multiple charge lines into Total', () => {
    const invoice = invoiceRecordToFormatPdfData({
      invoice_number: 'INV-SUM',
      total_amount: 1,
      lines: [
        { description: 'Freight', quantity: 1, amount: 100 },
        { description: 'THC', quantity: 1, amount: 25.5 },
        { description: 'Docs', quantity: 2, unit_price: 10, amount: 20 },
      ],
    });
    expect(invoice.total).toBe('145.50');
  });

  it('does not let job charges replace invoice lines', () => {
    const invoice = invoiceRecordToFormatPdfData({
      invoice_number: 'INV-2',
      lines: [{ description: 'Invoice THC', quantity: 1, amount: 50 }],
    });
    const jobOnlyCharges = {
      ...jobRecordToFormatPdfData({ job_number: 'JOB-2', origin_port_code: 'INNSA' }),
      lines: [{ description: 'Job Sale Charge', qty: '1', amount: '99.00' }],
    };
    const merged = mergeJobPdfData(invoice, jobOnlyCharges);
    expect(merged.lines?.[0]?.description).toBe('Invoice THC');
    expect(merged.lines).toHaveLength(1);
  });
});
