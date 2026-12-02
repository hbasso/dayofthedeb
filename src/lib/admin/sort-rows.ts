import type { GuestRow, ResponseStatus } from '@/lib/admin/guest-rows';

export type SortColumn = 'name' | 'household' | 'status' | 'plusOne' | 'responded';
export type SortDirection = 'asc' | 'desc';

export interface GuestSort {
  column: SortColumn;
  direction: SortDirection;
}

/** The hosts mostly want to see who answered lately, so the table opens newest first. */
export const DEFAULT_SORT: GuestSort = { column: 'responded', direction: 'desc' };

/** Dates start newest first; text starts A to Z. */
export function firstDirection(column: SortColumn): SortDirection {
  return column === 'responded' ? 'desc' : 'asc';
}

/** Clicking the sorted column flips it; clicking another starts that column at its first direction. */
export function nextSort(current: GuestSort, column: SortColumn): GuestSort {
  if (current.column === column) {
    return { column, direction: current.direction === 'asc' ? 'desc' : 'asc' };
  }
  return { column, direction: firstDirection(column) };
}

const STATUS_ORDER: Record<ResponseStatus, number> = { attending: 0, declined: 1, awaiting: 2 };

type SortKey = string | number | null;

function sortKey(row: GuestRow, column: SortColumn): SortKey {
  switch (column) {
    case 'name':
      return row.name;
    case 'household':
      return row.household;
    case 'status':
      return STATUS_ORDER[row.status];
    case 'plusOne':
      return row.plusOneName ?? (row.hasPlusOne ? 'Offered' : null);
    case 'responded': {
      if (!row.respondedAt) return null;
      const time = Date.parse(row.respondedAt);
      return Number.isNaN(time) ? null : time;
    }
  }
}

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

function compareKeys(a: string | number, b: string | number): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return collator.compare(String(a), String(b));
}

/**
 * A sorted copy. Blanks (no reply date, no plus-one) always sit at the bottom whichever way the
 * column runs, and ties keep the list's own order so households stay together.
 */
export function sortGuestRows(rows: readonly GuestRow[], sort: GuestSort): GuestRow[] {
  const sign = sort.direction === 'asc' ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index, key: sortKey(row, sort.column) }))
    .sort((a, b) => {
      if (a.key === null || b.key === null) {
        if (a.key === b.key) return a.index - b.index;
        return a.key === null ? 1 : -1;
      }
      return sign * compareKeys(a.key, b.key) || a.index - b.index;
    })
    .map(({ row }) => row);
}
