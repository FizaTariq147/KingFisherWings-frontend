import { describe, expect, it } from 'vitest';
import { FRESA_INVOICE_SECTION, isFresaInvoiceSectionCode } from '../../constants/fresaInvoiceSection';
import { FRESA_REPORT_REGISTRY } from '../../data/fresaReportRegistry';
import { isOfficialMeasuredNativeCode } from '../../templates/official';
import { prefersDedicatedClientPdfOverPack } from '../../utils/generateCatalogLayoutPdf';
import { isInvoiceDuplicateCatalogCode } from '../../utils/invoiceDuplicateCatalog';
import kinds from '../accountsFinanceKinds.json';
import routes from '../accountsFaceRoutes.json';
import { accountsFaceFor } from '../generateAccountsFacePdf';


describe('Accounts routing', () => {
  it('covers Accounts codes only, never an Air or Sea freight report', () => {
    const wrong = Object.keys(routes).filter((code) => {
      const meta = FRESA_REPORT_REGISTRY.find((t) => t.code === code);
      // Some invoices are listed by the dashboard's invoice section only, or are a second code for one of those.
      return (!meta && !isFresaInvoiceSectionCode(code) && !isInvoiceDuplicateCatalogCode(code)) || /^(sea|air)/i.test(meta?.family ?? '') || /^(HBL|HAWB|MAWB|AWB|ARRIVAL|CARGO|DELIVERY|FREIGHT_MANIFEST|BOOKING)/.test(code);
    });
    expect(wrong).toEqual([]);
  });
  it('covers the dashboard invoice section except the two formats still to be migrated', () => {
    expect(FRESA_INVOICE_SECTION.map((r) => r.code).filter((code) => !accountsFaceFor(code))).toEqual(['SUMMARY_INVOICE_RPM_REF_202', 'LEFTOVER_VIETNAM_INVOICE']);
  });
  it('leaves every other catalogue code on its existing renderer', () => {
    const other = FRESA_REPORT_REGISTRY.filter((t) => !(t.code in routes));
    expect(other.length).toBeGreaterThan(200);
    expect(other.filter((t) => accountsFaceFor(t.code))).toEqual([]);
  });
  it('has a face file for every route and a data kind for every finance face', () => {
    expect(Object.keys(routes).filter((code) => !accountsFaceFor(code))).toEqual([]);
    expect(Object.keys(kinds).filter((code) => !(code in routes))).toEqual([]);
  });
  it('sends every routed code to the client renderer when Generate is pressed', () => {
    expect(Object.keys(routes).filter((c) => !isOfficialMeasuredNativeCode(c) && !prefersDedicatedClientPdfOverPack(c))).toEqual([]);
  });
});
