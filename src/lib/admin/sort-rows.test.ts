import { describe, expect, it } from 'vitest';
import { INVITATIONS } from '@/lib/admin/fixtures';
import { toGuestRows, type GuestRow } from '@/lib/admin/guest-rows';
import { DEFAULT_SORT, firstDirection, lastNameSortKey, nextSort, sortGuestRows } from '@/lib/admin/sort-rows';

const rows = toGuestRows(INVITATIONS);
const names = (list: GuestRow[]) => list.map((row) => row.name);

describe('sortGuestRows', () => {
  it('puts the newest replies first by default, with no-reply guests last in list order', () => {
    expect(names(sortGuestRows(rows, DEFAULT_SORT))).toEqual([
      'Sue Musgrove',
      'Emma Musgrove',
      'Mario Biggs',
      'Grant Biggs',
      'Bill Hunter',
      'Truman Biggs',
      'Daniel Reyes',
      'Sofía Reyes',
    ]);
  });

  it('compares full timestamps, not just the day', () => {
    const sameDay: GuestRow[] = [
      { ...rows[0], guestId: 'a', name: 'Morning', respondedAt: '2026-12-01T09:00:00.000Z' },
      { ...rows[0], guestId: 'b', name: 'Evening', respondedAt: '2026-12-01T22:30:00.000Z' },
    ];
    expect(names(sortGuestRows(sameDay, DEFAULT_SORT))).toEqual(['Evening', 'Morning']);
  });

  it('keeps blanks at the bottom when the date runs oldest first', () => {
    const sorted = names(sortGuestRows(rows, { column: 'responded', direction: 'asc' }));
    expect(sorted.slice(0, 5)).toEqual(['Bill Hunter', 'Grant Biggs', 'Mario Biggs', 'Sue Musgrove', 'Emma Musgrove']);
    expect(sorted.slice(5)).toEqual(['Truman Biggs', 'Daniel Reyes', 'Sofía Reyes']);
  });

  it('sorts names A to Z and back, ignoring accents for order', () => {
    const az = names(sortGuestRows(rows, { column: 'name', direction: 'asc' }));
    expect(az[0]).toBe('Bill Hunter');
    expect(az.indexOf('Sofía Reyes')).toBe(az.indexOf('Sue Musgrove') - 1);
    expect(names(sortGuestRows(rows, { column: 'name', direction: 'desc' }))).toEqual([...az].reverse());
  });

  it('sorts by status as attending, declined, then awaiting', () => {
    const statuses = sortGuestRows(rows, { column: 'status', direction: 'asc' }).map((row) => row.status);
    expect(statuses).toEqual(['attending', 'attending', 'attending', 'declined', 'declined', 'awaiting', 'awaiting', 'awaiting']);
  });

  it('keeps households together on a household sort', () => {
    const households = sortGuestRows(rows, { column: 'household', direction: 'asc' }).map((row) => row.household);
    expect(households).toEqual([
      'Bill & Traci Hunter',
      'Daniel & Sofía Reyes',
      'Daniel & Sofía Reyes',
      'The Biggs Family',
      'The Biggs Family',
      'The Biggs Family',
      'The Musgroves',
      'The Musgroves',
    ]);
  });

  it('puts named plus-ones, then offered ones, before guests without one', () => {
    const sorted = sortGuestRows(rows, { column: 'plusOne', direction: 'asc' });
    expect(names(sorted).slice(0, 4)).toEqual(['Truman Biggs', 'Emma Musgrove', 'Bill Hunter', 'Grant Biggs']);
    expect(sorted.slice(4).every((row) => !row.hasPlusOne)).toBe(true);
  });

  it('does not change the input', () => {
    const copy = [...rows];
    sortGuestRows(rows, { column: 'name', direction: 'desc' });
    expect(rows).toEqual(copy);
  });
});

describe('nextSort', () => {
  it('flips the direction of the column already sorted', () => {
    expect(nextSort(DEFAULT_SORT, 'responded')).toEqual({ column: 'responded', direction: 'asc' });
  });

  it('starts a new text column A to Z and the date newest first', () => {
    expect(nextSort(DEFAULT_SORT, 'name')).toEqual({ column: 'name', direction: 'asc' });
    expect(nextSort({ column: 'name', direction: 'asc' }, 'responded')).toEqual(DEFAULT_SORT);
    expect(firstDirection('household')).toBe('asc');
  });
});

describe('lastNameSortKey', () => {
  it('puts the last name first', () => {
    expect(lastNameSortKey('Grant Biggs')).toBe('Biggs Grant');
    expect(lastNameSortKey('Ralph E. Lehr')).toBe('Lehr Ralph E.');
  });

  it('leaves suffixes out of the last name', () => {
    expect(lastNameSortKey('Andrew Lewis III')).toBe('Lewis Andrew III');
    expect(lastNameSortKey('Alex Pruitt, Jr.')).toBe('Pruitt Alex Jr.');
    expect(lastNameSortKey('Jason Soto Sr.')).toBe('Soto Jason Sr.');
  });

  it('keeps surname particles with the last name', () => {
    expect(lastNameSortKey('Tori Van Epps')).toBe('Van Epps Tori');
  });

  it('handles a single name and stray spaces', () => {
    expect(lastNameSortKey('  Cher ')).toBe('Cher');
    expect(lastNameSortKey('Sue   Musgrove')).toBe('Musgrove Sue');
  });
});

describe('sorting by last name', () => {
  it('orders guests by surname, then first name', () => {
    const sorted = names(sortGuestRows(rows, { column: 'lastName', direction: 'asc' }));
    expect(sorted).toEqual([
      'Grant Biggs',
      'Mario Biggs',
      'Truman Biggs',
      'Bill Hunter',
      'Emma Musgrove',
      'Sue Musgrove',
      'Daniel Reyes',
      'Sofía Reyes',
    ]);
  });

  it('starts A to Z from the header', () => {
    expect(nextSort(DEFAULT_SORT, 'lastName')).toEqual({ column: 'lastName', direction: 'asc' });
  });
});
