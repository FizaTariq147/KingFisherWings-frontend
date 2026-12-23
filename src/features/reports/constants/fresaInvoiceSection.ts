/**
 * Official Invoice Formats section on
 * https://fresatechnologies.com/sample-report-formats/
 * Order and link text match that page. Codes are the catalogue faces for each row.
 */
export type FresaInvoiceSectionEntry = {
  serial: number;
  code: string;
  name: string;
};

export const FRESA_INVOICE_SECTION: readonly FresaInvoiceSectionEntry[] = [
  {
    "serial": 1,
    "code": "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA",
    "name": "Invoice Report Format-1 Tax Invoice India"
  },
  {
    "serial": 2,
    "code": "INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA",
    "name": "Invoice Report Format-2 Tax Invoice India"
  },
  {
    "serial": 3,
    "code": "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE",
    "name": "Invoice Report Format-3 Summary Invoice"
  },
  {
    "serial": 4,
    "code": "INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE",
    "name": "Invoice Report Format-4 Standard Tax Invoice"
  },
  {
    "serial": 5,
    "code": "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA",
    "name": "Invoice Report Format-5 Tax Invoice India"
  },
  {
    "serial": 6,
    "code": "INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA",
    "name": "Invoice Report Format-6 Simple Invoice (India)"
  },
  {
    "serial": 7,
    "code": "INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE",
    "name": "Invoice Report Format-7 Simple Invoice"
  },
  {
    "serial": 8,
    "code": "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC",
    "name": "Invoice Report Format-8 Standard Invoice Arabic"
  },
  {
    "serial": 9,
    "code": "INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA",
    "name": "Invoice Report Format-9 Standard Invoice USA"
  },
  {
    "serial": 10,
    "code": "INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE",
    "name": "Invoice Report Format-10 Standard Invoice"
  },
  {
    "serial": 11,
    "code": "INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND",
    "name": "Invoice Report Format-11 Standard Invoice Land"
  },
  {
    "serial": 12,
    "code": "INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED",
    "name": "Invoice Report Format-12 Standard Invoice Preprinted"
  },
  {
    "serial": 13,
    "code": "INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA",
    "name": "Invoice Report Format-13 Standard Invoice USA"
  },
  {
    "serial": 14,
    "code": "INVOICE_REPORT_FORMAT_14_INVOICE",
    "name": "Invoice Report Format-14 Invoice"
  },
  {
    "serial": 15,
    "code": "INVOICE_REPORT_FORMAT_15_INVOICE_FCY",
    "name": "Invoice Report Format-15 Invoice FCY"
  },
  {
    "serial": 16,
    "code": "INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED",
    "name": "Invoice Report Format-16 Standard Tax Invoice Preprinted"
  },
  {
    "serial": 17,
    "code": "INVOICE_REPORT_FORMAT_17_INVOICE_JASPER",
    "name": "Invoice Report Format-17 Invoice Jasper"
  },
  {
    "serial": 18,
    "code": "INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE",
    "name": "Invoice Report Format-18 Land Freight Transportation Invoice"
  },
  {
    "serial": 19,
    "code": "INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM",
    "name": "Invoice Report Format-19 Debit Note Vietnam"
  },
  {
    "serial": 20,
    "code": "INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA",
    "name": "Invoice Report Format-20 Tax Invoice India"
  },
  {
    "serial": 21,
    "code": "INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE",
    "name": "Invoice Report Format-21 Warehouse Invoice"
  },
  {
    "serial": 22,
    "code": "PURCHASE_INVOICE_REPORT_FORMAT_1",
    "name": "Purchase Invoice Report Format-1"
  },
  {
    "serial": 23,
    "code": "PURCHASE_INVOICE_REPORT_FORMAT_2",
    "name": "Purchase Invoice Report Format-2"
  },
  {
    "serial": 24,
    "code": "OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES",
    "name": "Outstanding Letter Report Format-5 Outstanding Letter With Invoices"
  },
  {
    "serial": 25,
    "code": "PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES",
    "name": "Proforma Invoice Report Format-1 Proforma Invoice All Charges"
  },
  {
    "serial": 26,
    "code": "PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES",
    "name": "Proforma Invoice Report Format-2 Proforma Invoice All Charges"
  },
  {
    "serial": 27,
    "code": "LEFTOVER_INVOICE_FORMAT12_JASPER",
    "name": "Invoice Format12 – Jasper"
  },
  {
    "serial": 28,
    "code": "LEFTOVER_INVOICE_FORMAT14_JASPER",
    "name": "Invoice Format14 – Jasper"
  },
  {
    "serial": 29,
    "code": "LEFTOVER_INVOICE_FORMAT8_WITH_QRIRN_JASPER",
    "name": "Invoice Format8 with QR/IRN – Jasper"
  },
  {
    "serial": 30,
    "code": "LEFTOVER_INVOICE_FORMAT9_WITH_QRIRN_JASPER",
    "name": "Invoice Format9 with QR/IRN – Jasper"
  },
  {
    "serial": 31,
    "code": "LEFTOVER_INVOICE_SINGAPORE_JASPER",
    "name": "Invoice Singapore – Jasper"
  },
  {
    "serial": 32,
    "code": "LEFTOVER_INVOICE_FORMAT1_JASPER",
    "name": "Invoice format1 – Jasper"
  },
  {
    "serial": 33,
    "code": "LEFTOVER_INVOICE_FORMAT15_JASPER_PREPRINTED",
    "name": "Invoice format15 – Jasper Preprinted"
  },
  {
    "serial": 34,
    "code": "LEFTOVER_INVOICE_FORMAT15_JASPER_STANDARD",
    "name": "Invoice format15 – Jasper Standard"
  },
  {
    "serial": 35,
    "code": "LEFTOVER_INVOICE_FORMAT2_FCY_JASPER",
    "name": "Invoice format2 FCY- Jasper"
  },
  {
    "serial": 36,
    "code": "LEFTOVER_INVOICE_FORMAT3_JASPER",
    "name": "Invoice format3 – Jasper"
  },
  {
    "serial": 37,
    "code": "LEFTOVER_INVOICE_FORMAT3_FCY_WITH_QRIRN_JASPER",
    "name": "Invoice format3 FCY with QR/IRN – Jasper"
  },
  {
    "serial": 38,
    "code": "LEFTOVER_INVOICE_FORMAT4_FCY_JASPER",
    "name": "Invoice format4 FCY- Jasper"
  },
  {
    "serial": 39,
    "code": "LEFTOVER_INVOICE_FORMAT5_JASPER",
    "name": "Invoice format5 – Jasper"
  },
  {
    "serial": 40,
    "code": "LEFTOVER_INVOICE_FORMAT6",
    "name": "Invoice format6"
  },
  {
    "serial": 41,
    "code": "LEFTOVER_INVOICE_FORMAT7_JASPER_INDIA",
    "name": "Invoice format7 – Jasper India"
  },
  {
    "serial": 42,
    "code": "LEFTOVER_INVOICE_FORMAT7_JASPER_USA",
    "name": "Invoice format7 – Jasper USA"
  },
  {
    "serial": 43,
    "code": "LAND_FREIGHT_TRANSPORTATION_INVOICE_RPM_REF_525",
    "name": "Land Freight/ Transportation Invoice"
  },
  {
    "serial": 44,
    "code": "LEFTOVER_LAND_FREIGHT_TRANSPORTATION_INVOICE_FORMAT_1",
    "name": "Land Freight/ Transportation Invoice Format 1"
  },
  {
    "serial": 45,
    "code": "LEFTOVER_OVERSEAS_DEBIT_NOTE_EXPORT_INVOICE_JASPER_FORMAT2",
    "name": "Overseas Debit Note (Export Invoice) – Jasper Format2"
  },
  {
    "serial": 46,
    "code": "LEFTOVER_PROFORMA_INVOICE_FORMAT_1",
    "name": "Proforma Invoice format 1"
  },
  {
    "serial": 47,
    "code": "LEFTOVER_SAUDI_TAX_INVOICE_ARABIC_JASPER",
    "name": "Saudi TAX Invoice – Arabic Jasper"
  },
  {
    "serial": 48,
    "code": "SIMPLE_INVOICE_RPM_REF_325",
    "name": "Simple Invoice"
  },
  {
    "serial": 49,
    "code": "LEFTOVER_SIMPLE_INVOICE_INDIA",
    "name": "Simple Invoice – India"
  },
  {
    "serial": 50,
    "code": "LEFTOVER_SIMPLE_INVOICE_INDIA_JASPER",
    "name": "Simple Invoice – India Jasper"
  },
  {
    "serial": 51,
    "code": "LEFTOVER_SIMPLE_INVOICE_INDIA_WITH_OS",
    "name": "Simple Invoice – India with O/S"
  },
  {
    "serial": 52,
    "code": "LEFTOVER_SIMPLE_INVOICE_JASPER",
    "name": "Simple Invoice – Jasper"
  },
  {
    "serial": 53,
    "code": "LEFTOVER_SIMPLE_INVOICE_US_JASPER",
    "name": "Simple Invoice – US Jasper"
  },
  {
    "serial": 54,
    "code": "LEFTOVER_SIMPLE_INVOICE_WITH_OS",
    "name": "Simple Invoice with O/S"
  },
  {
    "serial": 55,
    "code": "LEFTOVER_SIMPLE_INVOICEVAT",
    "name": "Simple Invoice(VAT)"
  },
  {
    "serial": 56,
    "code": "STANDARD_INVOICE_RPM_REF_79",
    "name": "Standard Invoice"
  },
  {
    "serial": 57,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER",
    "name": "Standard Invoice – Jasper"
  },
  {
    "serial": 58,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT4",
    "name": "Standard Invoice – Jasper Format4"
  },
  {
    "serial": 59,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_TANZANIA",
    "name": "Standard Invoice – Jasper Tanzania"
  },
  {
    "serial": 60,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT10",
    "name": "Standard Invoice – Jasper format10"
  },
  {
    "serial": 61,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT12_LETTERHEAD",
    "name": "Standard Invoice – Jasper format12 Letterhead"
  },
  {
    "serial": 62,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT13",
    "name": "Standard Invoice – Jasper format13"
  },
  {
    "serial": 63,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT14_QR_CODE",
    "name": "Standard Invoice – Jasper format14 QR code"
  },
  {
    "serial": 64,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT15",
    "name": "Standard Invoice – Jasper format15"
  },
  {
    "serial": 65,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT16",
    "name": "Standard Invoice – Jasper format16"
  },
  {
    "serial": 66,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT17_WITH_HOLDING_TAX",
    "name": "Standard Invoice – Jasper format17 (With Holding Tax)"
  },
  {
    "serial": 67,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT18",
    "name": "Standard Invoice – Jasper format18"
  },
  {
    "serial": 68,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT19",
    "name": "Standard Invoice – Jasper format19"
  },
  {
    "serial": 69,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT20_UAE_LOCAL_CURRENCY",
    "name": "Standard Invoice – Jasper format20 – UAE Local Currency"
  },
  {
    "serial": 70,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT21_WITH_HOLDING_TAX",
    "name": "Standard Invoice – Jasper format21 (With Holding Tax)"
  },
  {
    "serial": 71,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT22",
    "name": "Standard Invoice – Jasper format22"
  },
  {
    "serial": 72,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT3",
    "name": "Standard Invoice – Jasper format3"
  },
  {
    "serial": 73,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT5",
    "name": "Standard Invoice – Jasper format5"
  },
  {
    "serial": 74,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT6",
    "name": "Standard Invoice – Jasper format6"
  },
  {
    "serial": 75,
    "code": "LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT9",
    "name": "Standard Invoice – Jasper format9"
  },
  {
    "serial": 76,
    "code": "LEFTOVER_STANDARD_INVOICE_LAND",
    "name": "Standard Invoice -Land"
  },
  {
    "serial": 77,
    "code": "LEFTOVER_STANDARD_INVOICE_3_DECIMAL",
    "name": "Standard Invoice 3 Decimal"
  },
  {
    "serial": 78,
    "code": "LEFTOVER_STANDARD_INVOICE_ARABIC_JASPER",
    "name": "Standard Invoice Arabic – Jasper"
  },
  {
    "serial": 79,
    "code": "LEFTOVER_STANDARD_INVOICE_ARABIC_JASPER_FORMAT1",
    "name": "Standard Invoice Arabic – Jasper Format1"
  },
  {
    "serial": 80,
    "code": "LEFTOVER_STANDARD_INVOICE_ARABIC_JASPER_FORMAT1_WITH_LETTER_HEAD",
    "name": "Standard Invoice Arabic – Jasper Format1 With Letter head"
  },
  {
    "serial": 81,
    "code": "LEFTOVER_STANDARD_INVOICE_ARABIC_OMAN_JASPER",
    "name": "Standard Invoice Arabic Oman – Jasper"
  },
  {
    "serial": 82,
    "code": "LEFTOVER_STANDARD_INVOICE_ARABIC_WITH_QR_CODE_JASPER_FORMAT2",
    "name": "Standard Invoice Arabic with QR code – Jasper Format2"
  },
  {
    "serial": 83,
    "code": "LEFTOVER_STANDARD_INVOICE_ARABIC_WITH_QR_CODE_JASPER_FORMAT3",
    "name": "Standard Invoice Arabic with QR code – Jasper Format3"
  },
  {
    "serial": 84,
    "code": "LEFTOVER_STANDARD_INVOICE_ARABIC_WITH_QR_CODE_JASPER_FORMAT4",
    "name": "Standard Invoice Arabic with QR code – Jasper Format4"
  },
  {
    "serial": 85,
    "code": "LEFTOVER_STANDARD_INVOICE_ARABIC_WITH_QR_CODE_JASPER_FORMAT5",
    "name": "Standard Invoice Arabic with QR code – Jasper Format5"
  },
  {
    "serial": 86,
    "code": "LEFTOVER_STANDARD_INVOICE_ARABIC_WITH_QR_CODE_JASPER_FORMAT7",
    "name": "Standard Invoice Arabic with QR code – Jasper Format7"
  },
  {
    "serial": 87,
    "code": "LEFTOVER_STANDARD_INVOICE_COURIER_JASPER",
    "name": "Standard Invoice Courier – Jasper"
  },
  {
    "serial": 88,
    "code": "STANDARD_INVOICE_FCY_RPM_REF_486",
    "name": "Standard Invoice FCY"
  },
  {
    "serial": 89,
    "code": "LEFTOVER_STANDARD_INVOICE_FCY_FORMAT2",
    "name": "Standard Invoice FCY Format2"
  },
  {
    "serial": 90,
    "code": "LEFTOVER_STANDARD_INVOICE_FCY_WITH_QRIRN_JASPER",
    "name": "Standard Invoice FCY with QR/IRN – Jasper"
  },
  {
    "serial": 91,
    "code": "STANDARD_INVOICE_KAMPALA_RPM_REF_879",
    "name": "Standard Invoice Kampala"
  },
  {
    "serial": 92,
    "code": "STANDARD_INVOICEUSA_RPM_REF_412",
    "name": "Standard Invoice USA"
  },
  {
    "serial": 93,
    "code": "LEFTOVER_STANDARD_INVOICE_CUM_ARRIVAL_NOTICE_JASPER_FORMAT16",
    "name": "Standard Invoice cum Arrival Notice – Jasper format16"
  },
  {
    "serial": 94,
    "code": "LEFTOVER_STANDARD_INVOICE_MALAYSIA",
    "name": "Standard Invoice-Malaysia"
  },
  {
    "serial": 95,
    "code": "LEFTOVER_STANDARD_INVOICE_USA_FORMAT_2",
    "name": "Standard Invoice-USA Format 2"
  },
  {
    "serial": 96,
    "code": "LEFTOVER_STANDARD_TAX_INVOICE_JASPER",
    "name": "Standard Tax Invoice – Jasper"
  },
  {
    "serial": 97,
    "code": "SUMMARY_INVOICE_RPM_REF_202",
    "name": "Summary Invoice"
  },
  {
    "serial": 98,
    "code": "LEFTOVER_TAX_INVOICE_INDIA",
    "name": "TAX Invoice – India"
  },
  {
    "serial": 99,
    "code": "LEFTOVER_TAX_INVOICE_INDIA_REIMBURSEMENT_BILL",
    "name": "TAX Invoice – India (Reimbursement Bill)"
  },
  {
    "serial": 100,
    "code": "LEFTOVER_TAX_INVOICE_INDIA_JASPER",
    "name": "TAX Invoice – India Jasper"
  },
  {
    "serial": 101,
    "code": "LEFTOVER_TAX_INVOICE_INDIA_JASPER_FORMAT1",
    "name": "TAX Invoice – India Jasper Format1"
  },
  {
    "serial": 102,
    "code": "LEFTOVER_TAX_INVOICE_INDIA_FORMAT1",
    "name": "TAX Invoice – India format1"
  },
  {
    "serial": 103,
    "code": "LEFTOVER_TAX_INVOICE_INDIA_FORMAT2",
    "name": "TAX Invoice – India format2"
  },
  {
    "serial": 104,
    "code": "LEFTOVER_TAX_INVOICE_INDIA_FORMAT2_JASPER",
    "name": "TAX Invoice – India format2 Jasper"
  },
  {
    "serial": 105,
    "code": "LEFTOVER_TAX_INVOICE_INDIA_FORMAT6_JASPER",
    "name": "TAX Invoice – India format6 Jasper"
  },
  {
    "serial": 106,
    "code": "LEFTOVER_TAX_INVOICE_INDIA_FORMAT7_JASPER",
    "name": "TAX Invoice – India format7 Jasper"
  },
  {
    "serial": 107,
    "code": "LEFTOVER_TAX_INVOICE_INDIA_FORMAT8_JASPER",
    "name": "TAX Invoice – India format8 Jasper"
  },
  {
    "serial": 108,
    "code": "LEFTOVER_TAX_INVOICE_WITH_QR_INDIA_FORMAT3_JASPER",
    "name": "TAX Invoice with QR – India format3 Jasper"
  },
  {
    "serial": 109,
    "code": "LEFTOVER_TAX_INVOICE_WITH_QRIRN_INDIA_FORMAT4_JASPER",
    "name": "TAX Invoice with QR/IRN – India format4 Jasper"
  },
  {
    "serial": 110,
    "code": "LEFTOVER_TAX_INVOICE_WITH_QRIRN_INDIA_FORMAT5_JASPER",
    "name": "TAX Invoice with QR/IRN – India format5 Jasper"
  },
  {
    "serial": 111,
    "code": "LEFTOVER_TAX_INVOICE_MALAYSIA_JASPER",
    "name": "Tax Invoice Malaysia – Jasper"
  },
  {
    "serial": 112,
    "code": "LEFTOVER_TAX_INVOICE_SINGAPORE_JASPER",
    "name": "Tax Invoice Singapore – Jasper"
  },
  {
    "serial": 113,
    "code": "LEFTOVER_VIETNAM_INVOICE",
    "name": "Vietnam Invoice"
  },
  {
    "serial": 114,
    "code": "WAREHOUSE_INVOICE_RPM_REF_201",
    "name": "Warehouse Invoice"
  },
  {
    "serial": 115,
    "code": "LEFTOVER_WAREHOUSE_INVOICE_INDIA_FORMAT",
    "name": "Warehouse Invoice – India Format"
  },
  {
    "serial": 116,
    "code": "PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT",
    "name": "Proforma Invoice All Charges Report Format"
  }
];

const BY_CODE = new Map(FRESA_INVOICE_SECTION.map((row) => [row.code.toUpperCase(), row]));

export function fresaInvoiceSectionEntry(code: string): FresaInvoiceSectionEntry | undefined {
  return BY_CODE.get(String(code || '').trim().toUpperCase());
}

export function isFresaInvoiceSectionCode(code: string): boolean {
  return BY_CODE.has(String(code || '').trim().toUpperCase());
}

export function fresaInvoiceSectionName(code: string, fallback: string): string {
  return fresaInvoiceSectionEntry(code)?.name || fallback;
}

export function compareFresaInvoiceSection(aCode: string, bCode: string): number {
  const a = fresaInvoiceSectionEntry(aCode)?.serial ?? 9999;
  const b = fresaInvoiceSectionEntry(bCode)?.serial ?? 9999;
  return a - b;
}
