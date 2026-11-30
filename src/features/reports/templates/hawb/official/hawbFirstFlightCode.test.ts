import { describe, expect, it } from 'vitest';
import { hawbFirstFlightCode } from './hawbOfficialStyles';

describe('hawbFirstFlightCode', () => {
  it('returns flight designator from flight/date string', () => {
    expect(hawbFirstFlightCode('EK9876 / 06NOV', 'EMIRATES')).toBe('EK9876');
  });

  it('never returns a full airline name into the By-carrier cell', () => {
    expect(hawbFirstFlightCode('', 'EMIRATES')).toBe('');
    expect(hawbFirstFlightCode('', 'Qatar Airways')).toBe('');
  });

  it('accepts a compact IATA designator as carrier fallback', () => {
    expect(hawbFirstFlightCode('', 'EK')).toBe('EK');
    expect(hawbFirstFlightCode('', 'EK9876')).toBe('EK9876');
  });
});
