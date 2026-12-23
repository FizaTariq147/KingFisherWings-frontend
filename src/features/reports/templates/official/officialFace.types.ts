/** Measured native face. Geometry comes from a Fresa sample; the sample PDF is never embedded. */

export type OfficialFaceFamily =
  | 'hbl'
  | 'delivery_order'
  | 'wms_asn'
  | 'arrival_notice'
  | 'invoice'
  | 'accounts'
  | 'quotation'
  | 'mawb'
  | 'other'
  | 'my_reports';

/** [x, y, w, h, r, g, b, kind] — kind 1 is a filled band, kind 0 is a stroked box. */
export type OfficialRect = number[];

/** [x1, y1, x2, y2, r, g, b, width] in PDF points. */
export type OfficialLine = number[];

/** [text, x, y, fontSize, bold] in PDF points, origin bottom-left. */
export type OfficialTextRun = [string, number, number, number, number?];

export type OfficialBrandingSlot = {
  x: number;
  y: number;
  size: number;
};

/** Exact header/footer geometry taken from reports/specs/<code>.json. */
export type ReportBrandingBox = {
  x: number;
  y: number;
  width: number;
  height: number;
  size?: number;
  color?: string;
  /** Fresa Tax Invoice style: company/address sit on the right edge. */
  align?: 'left' | 'right';
};

export type ReportBrandingSlots = {
  code: string;
  logo: ReportBrandingBox | null;
  company: ReportBrandingBox | null;
  addressLines: ReportBrandingBox[];
  /** Sample branding name/phone/address spans to wipe before drawing org chrome. */
  companyWipes: ReportBrandingBox[];
  headerBand: ReportBrandingBox | null;
  /**
   * Ocean HBL (e.g. FG_HBL_HKG): second org name under the agent logo
   * (Fresa “FRESA DEMO INDIA PVT LTD” block).
   */
  issuerCompany?: ReportBrandingBox | null;
  /** Contact lines under issuerCompany (Tel / Email). */
  issuerAddressLines?: ReportBrandingBox[];
  /** Value to the right of “Prepared By :”. */
  preparedByValue?: ReportBrandingBox | null;
  /** “By {company}” under Signed on behalf of the Carrier. */
  signatureBy?: ReportBrandingBox | null;
  /** Top-right Code 128 box (B/L number). */
  barcode?: ReportBrandingBox | null;
  footer: {
    printedByLabel: ReportBrandingBox | null;
    printedByValue: ReportBrandingBox | null;
    printedDateLabel: ReportBrandingBox | null;
    printedDateValue: ReportBrandingBox | null;
    pageLabel: ReportBrandingBox | null;
    poweredByWipe: ReportBrandingBox | null;
  };
};

export type OfficialMeasuredFace = {
  code: string;
  name: string;
  family: OfficialFaceFamily;
  referenceFile: string;
  samplePdfUrl: string | null;
  pageCount: number;
  widthPt: number;
  heightPt: number;
  /**
   * PDF /Rotate degrees (0/90/180/270). Geometry is stored in mediaBox
   * (unrotated) space; the drawer applies this so viewers match Fresa.
   */
  rotateDeg?: number;
  branding: OfficialBrandingSlot;
  /** Label text -> field key filled from live data when present. */
  fieldSlots: Array<{ key: string; x: number; y: number; size: number }>;
  pages: Array<{
    rects: OfficialRect[];
    lines: OfficialLine[];
    texts: OfficialTextRun[];
  }>;
};

export type OfficialFaceData = {
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWeb?: string;
  logoUrl?: string;
  printedBy?: string;
  printedDate?: string;
  pageLabel?: string;
  entityBound?: boolean;
  shipperLines?: string[];
  consigneeLines?: string[];
  notifyLines?: string[];
  /** Invoice Bill To party (customer) — separate from BL shipper. */
  billToLines?: string[];
  billToPhone?: string;
  billToEmail?: string;
  billToGstin?: string;
  jobNumber?: string;
  referenceNo?: string;
  invoiceNumber?: string;
  /** Carrier / client booking reference when present on the job. */
  bookingNo?: string;
  /** Voyage number when distinct from vesselFlight. */
  voyageNo?: string;
  hawbNo?: string;
  hblNo?: string;
  mawbNo?: string;
  /** Ocean master BL when distinct from mawbNo. */
  mblNo?: string;
  /** HAWB cargo / routing (measured HAWB faces). */
  pieces?: string;
  grossWeight?: string;
  chargeableWeight?: string;
  nature?: string;
  handling?: string;
  accounting?: string;
  packagesLine?: string;
  /** Ocean HBL cargo marks / container identity. */
  marks?: string;
  containerNo?: string;
  containerType?: string;
  containersInWords?: string;
  /** Optional seal (also joined into containerNo as `SEAL NO. : …` by catalogue map). */
  sealNo?: string;
  /** Optional net weight (Format-147 cargo + page-2 annex). */
  netWeight?: string;
  /** Optional FCL/LCL load type. */
  loadType?: string;
  /** Optional shipped-on-board date (Format-147 footer row). */
  shippedOnBoardDate?: string;
  /** Optional freight payable-at place. */
  freightPayableAt?: string;
  /** Optional cargo freight-terms note (e.g. ALL DESTINATION CHARGES…). */
  freightTermsNote?: string;
  /** Multi-container cargo rows (HBL Draft Format-6). */
  containerRows?: Array<{
    marks: string;
    packages: string;
    description: string;
    weight: string;
    measurement: string;
  }>;
  /** Distinct ocean routing (Format-6); fall back to departure/destination when unset. */
  placeOfReceipt?: string;
  portOfLoading?: string;
  placeOfDelivery?: string;
  portOfDischarge?: string;
  preCarriage?: string;
  numberOfBls?: string;
  departure?: string;
  destination?: string;
  flightDate?: string;
  toCode?: string;
  currency?: string;
  declaredCarriage?: string;
  declaredCustoms?: string;
  insurance?: string;
  carrier?: string;
  /** Short flight designator for By first Carrier (e.g. EK9876). */
  byCarrier?: string;
  executedOn?: string;
  executedAt?: string;
  total?: string;
  tax?: string;
  subtotal?: string;
  rateCharge?: string;
  prepaidMark?: string;
  carrierSign?: string;
  /** Optional explicit company stamp (HAWB Issued-by / agent). */
  companyNameSlot?: string;
  /** Invoice catalogue: due / shipment / routing / charges / bank. */
  dueDate?: string;
  invoiceDate?: string;
  shipmentNumber?: string;
  etd?: string;
  eta?: string;
  pol?: string;
  pod?: string;
  vesselFlight?: string;
  commodity?: string;
  incoterm?: string;
  currencyCode?: string;
  measurement?: string;
  bankName?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankIban?: string;
  bankSwift?: string;
  bankAddress?: string;
  remarks?: string;
  /** Bill of Entry / customs entry when present on the job. */
  boeNo?: string;
  /** Import General Manifest number when present. */
  igmNo?: string;
  lines?: Array<{
    description?: string;
    qty?: string;
    rate?: string;
    amount?: string;
    currency?: string;
    taxAmount?: string;
    sac?: string;
    taxable?: string;
    sgstRate?: string;
    sgstAmount?: string;
    cgstRate?: string;
    cgstAmount?: string;
    igstRate?: string;
    igstAmount?: string;
  }>;
};

export type MyReportColumnSpec = {
  code: string;
  name: string;
  referenceFile: string;
  sheetName: string;
  headers: string[];
};
