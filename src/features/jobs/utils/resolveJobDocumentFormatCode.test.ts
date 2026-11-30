import { describe, expect, it } from 'vitest';
import {
  CATALOG_LAYOUT_JOB_DOCUMENT_KEYS,
  CLASSIC_BL_DRAFT_DOCUMENT_KEYS,
  resolveJobDocumentFormatCode,
} from './resolveJobDocumentFormatCode';

describe('resolveJobDocumentFormatCode', () => {
  it('maps from-job HBL draft / BL draft to HBL_DRAFT_REPORT_FORMAT_6', () => {
    expect(resolveJobDocumentFormatCode('hbl-draft')).toBe('HBL_DRAFT_REPORT_FORMAT_6');
    expect(resolveJobDocumentFormatCode('bl-draft')).toBe('HBL_DRAFT_REPORT_FORMAT_6');
    expect(resolveJobDocumentFormatCode('bl_draft')).toBe('HBL_DRAFT_REPORT_FORMAT_6');
  });

  it('maps from-job HAWB / airway bill draft to HAWB_DRAFT_REPORT_FORMAT', () => {
    expect(resolveJobDocumentFormatCode('hawb')).toBe('HAWB_DRAFT_REPORT_FORMAT');
    expect(resolveJobDocumentFormatCode('hawb-draft')).toBe('HAWB_DRAFT_REPORT_FORMAT');
    expect(resolveJobDocumentFormatCode('hawb-draft-gated')).toBe(
      'HAWB_DRAFT_REPORT_FORMAT',
    );
    expect(resolveJobDocumentFormatCode('hawb-final-gated')).toBe(
      'HAWB_DRAFT_REPORT_FORMAT_1',
    );
  });

  it('maps from-job MAWB to the IATA MAWB_DRAFT_REPORT_FORMAT and layouts it from the catalogue', () => {
    expect(resolveJobDocumentFormatCode('mawb')).toBe('MAWB_DRAFT_REPORT_FORMAT');
    expect(CATALOG_LAYOUT_JOB_DOCUMENT_KEYS.has('mawb')).toBe(true);
  });

  it('keeps Documents HBL / Express Release on classic FG_HBL_HKG', () => {
    expect(resolveJobDocumentFormatCode('hbl')).toBe('FG_HBL_HKG');
    expect(resolveJobDocumentFormatCode('hbl-er')).toBe('FG_HBL_HKG');
    expect(CLASSIC_BL_DRAFT_DOCUMENT_KEYS.has('hbl')).toBe(true);
    expect(CLASSIC_BL_DRAFT_DOCUMENT_KEYS.has('hbl-draft')).toBe(false);
    expect(CLASSIC_BL_DRAFT_DOCUMENT_KEYS.has('bl-draft')).toBe(false);
  });
});
