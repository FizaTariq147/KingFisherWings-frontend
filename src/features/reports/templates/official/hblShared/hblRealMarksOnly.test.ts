import { describe, expect, it } from 'vitest';
import { hblRealMarksOnly, hblSplitContainerNumbers } from './hblBoundText';

describe('hblRealMarksOnly / hblSplitContainerNumbers', () => {
  it('dedupes joined container numbers', () => {
    expect(hblSplitContainerNumbers('CUD89304, FCIU828705, FCIU828705')).toEqual([
      'CUD89304',
      'FCIU828705',
    ]);
  });

  it('suppresses marks that only echo container identities', () => {
    const nos = ['CUD89304', 'FCIU828705'];
    expect(hblRealMarksOnly('CUD89304, FCIU828705, FCIU828705', nos)).toBe('');
    expect(hblRealMarksOnly('CUD89304, FCIU828705', 'CUD89304, FCIU828705')).toBe('');
  });

  it('keeps real marks that are not container nos', () => {
    expect(hblRealMarksOnly('NIL MARKS', ['CUD89304'])).toBe('NIL MARKS');
    expect(hblRealMarksOnly('MK-29 HANDLE WITH CARE', ['MSCU1234567'])).toBe(
      'MK-29 HANDLE WITH CARE',
    );
  });

  it('strips seal tail before splitting container numbers', () => {
    expect(hblSplitContainerNumbers('CUD89304, FCIU828705 / SEAL NO. : SL99')).toEqual([
      'CUD89304',
      'FCIU828705',
    ]);
  });
});
