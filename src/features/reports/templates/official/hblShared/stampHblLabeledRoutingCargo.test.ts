import { describe, expect, it } from 'vitest';
import { hblOwnsRoutingCargoChrome } from './stampHblLabeledRoutingCargo';

describe('stampHblLabeledRoutingCargo opt-out', () => {
  it('marks Format 29 / 6 / 23 / Magic as owning routing chrome', () => {
    expect(hblOwnsRoutingCargoChrome('HBL_DRAFT_REPORT_FORMAT_29')).toBe(true);
    expect(hblOwnsRoutingCargoChrome('HBL_DRAFT_REPORT_FORMAT_6')).toBe(true);
    expect(hblOwnsRoutingCargoChrome('HBL_DRAFT_REPORT_FORMAT_23')).toBe(true);
    expect(hblOwnsRoutingCargoChrome('FG_HBL_MAGICLOGISYS')).toBe(true);
  });

  it('marks Format 25 / 26 as owning routing chrome', () => {
    expect(hblOwnsRoutingCargoChrome('HBL_DRAFT_REPORT_FORMAT_25')).toBe(true);
    expect(hblOwnsRoutingCargoChrome('HBL_DRAFT_REPORT_FORMAT_26')).toBe(true);
  });

  it('leaves sparse mid-range faces for the shared label stamper', () => {
    expect(hblOwnsRoutingCargoChrome('HBL_DRAFT_REPORT_FORMAT_40')).toBe(false);
    expect(hblOwnsRoutingCargoChrome('HBL_DRAFT_REPORT_FORMAT_45')).toBe(false);
    expect(hblOwnsRoutingCargoChrome('HBL_DRAFT_REPORT_FORMAT_55')).toBe(false);
  });
});
