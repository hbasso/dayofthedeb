import { describe, expect, it } from 'vitest';
import { countedPlusOne, plusOneCount, plusOneGuestsLabel, storedPlusOneName } from '@/lib/plus-one';

describe('storedPlusOneName', () => {
  it('keeps a trimmed name for an eligible guest who is attending', () => {
    expect(storedPlusOneName(true, 'yes', '  Priya Raman ')).toBe('Priya Raman');
  });

  it('turns embedded control characters into a single space', () => {
    const withLf = 'Priya' + String.fromCharCode(10) + 'Raman';
    const withTab = 'Priya' + String.fromCharCode(9) + 'Raman';
    const withCr = 'Priya' + String.fromCharCode(13) + 'Raman';
    expect(storedPlusOneName(true, 'yes', withLf)).toBe('Priya Raman');
    expect(storedPlusOneName(true, 'yes', withTab)).toBe('Priya Raman');
    expect(storedPlusOneName(true, 'yes', withCr)).toBe('Priya Raman');
  });

  it('collapses runs of whitespace and trims the ends', () => {
    expect(storedPlusOneName(true, 'yes', '  Priya   Raman  ')).toBe('Priya Raman');
  });

  it('clears the name when the guest is not attending', () => {
    expect(storedPlusOneName(true, 'no', 'Priya Raman')).toBeNull();
  });

  it('clears a blank or missing name', () => {
    expect(storedPlusOneName(true, 'yes', '   ')).toBeNull();
    expect(storedPlusOneName(true, 'yes', undefined)).toBeNull();
  });

  it('never keeps a name for a guest without plus-one eligibility', () => {
    expect(storedPlusOneName(false, 'yes', 'Sneaky Guest')).toBeNull();
  });
});

describe('countedPlusOne', () => {
  it('counts a named plus-one only for an eligible attending guest', () => {
    expect(countedPlusOne({ hasPlusOne: true, attending: 'yes', plusOneName: ' Priya ' })).toBe('Priya');
    expect(countedPlusOne({ hasPlusOne: true, attending: 'yes', plusOneName: '  ' })).toBeNull();
    expect(countedPlusOne({ hasPlusOne: true, attending: 'no', plusOneName: 'Priya' })).toBeNull();
    expect(countedPlusOne({ hasPlusOne: true, attending: null, plusOneName: 'Priya' })).toBeNull();
    expect(countedPlusOne({ hasPlusOne: false, attending: 'yes', plusOneName: 'Priya' })).toBeNull();
  });
});

describe('plusOneCount', () => {
  it('counts one per guest who has a plus one', () => {
    expect(plusOneCount([{ hasPlusOne: true }, { hasPlusOne: false }, { hasPlusOne: true }])).toBe(2);
  });

  it('is zero for an empty household', () => {
    expect(plusOneCount([])).toBe(0);
  });
});

describe('plusOneGuestsLabel', () => {
  it('is null when nobody has a plus one', () => {
    expect(plusOneGuestsLabel([{ hasPlusOne: false }, { hasPlusOne: false }])).toBeNull();
  });

  it('says +1 guest for a single plus one', () => {
    expect(plusOneGuestsLabel([{ hasPlusOne: true }, { hasPlusOne: false }])).toBe('+1 guest');
  });

  it('says guests for more than one', () => {
    expect(plusOneGuestsLabel([{ hasPlusOne: true }, { hasPlusOne: true }, { hasPlusOne: true }])).toBe('+3 guests');
  });
});
