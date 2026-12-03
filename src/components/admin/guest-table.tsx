'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { GuestTableFilters } from '@/components/admin/guest-table-filters';
import { StatusBadge } from '@/components/admin/status-badge';
import {
  filterIndexedRows,
  NO_FILTERS,
  withSearchKeys,
  type GuestFilters,
  type GuestRow,
  type HouseholdOption,
} from '@/lib/admin/guest-rows';
import {
  DEFAULT_SORT,
  nextSort,
  sortGuestRows,
  type GuestSort,
  type SortColumn,
} from '@/lib/admin/sort-rows';
import { formatEventDate } from '@/lib/dates';

const COLUMNS: { label: string; column: SortColumn }[] = [
  // The header files guests under their last name; the phone picker's "Name, A to Z" stays first name.
  { label: 'Name', column: 'lastName' },
  { label: 'Household', column: 'household' },
  { label: 'Status', column: 'status' },
  { label: 'Plus-one', column: 'plusOne' },
  { label: 'Responded', column: 'responded' },
];

// The table scrolls sideways on a phone and Responded sits off screen, so phones get a picker.
const SORT_OPTIONS: { value: string; label: string; sort: GuestSort }[] = [
  { value: 'responded-desc', label: 'Newest replies first', sort: { column: 'responded', direction: 'desc' } },
  { value: 'responded-asc', label: 'Oldest replies first', sort: { column: 'responded', direction: 'asc' } },
  { value: 'name-asc', label: 'Name, A to Z', sort: { column: 'name', direction: 'asc' } },
  { value: 'household-asc', label: 'Household, A to Z', sort: { column: 'household', direction: 'asc' } },
  { value: 'status-asc', label: 'Status', sort: { column: 'status', direction: 'asc' } },
];

const sortValue = (sort: GuestSort) => `${sort.column}-${sort.direction}`;

function SortArrow({ active, direction }: { active: boolean; direction: GuestSort['direction'] }) {
  if (!active) return <span aria-hidden className="text-muted-foreground/50">↕</span>;
  return <span aria-hidden>{direction === 'asc' ? '↑' : '↓'}</span>;
}

export function GuestTable({ rows, households }: { rows: GuestRow[]; households: HouseholdOption[] }) {
  const [filters, setFilters] = useState<GuestFilters>(NO_FILTERS);
  const deferredFilters = useDeferredValue(filters);
  const indexed = useMemo(() => withSearchKeys(rows), [rows]);
  const [sort, setSort] = useState<GuestSort>(DEFAULT_SORT);
  const visible = useMemo(
    () => sortGuestRows(filterIndexedRows(indexed, deferredFilters), sort),
    [indexed, deferredFilters, sort],
  );

  return (
    <section aria-labelledby="guests-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="guests-heading" className="font-display text-3xl">
          Guest list
        </h2>
        <p aria-live="polite" className="text-muted-foreground">
          Showing {visible.length} of {rows.length} guests
        </p>
      </div>
      <GuestTableFilters filters={filters} households={households} onChange={setFilters} />
      <div className="space-y-1 sm:hidden">
        <label htmlFor="guest-sort" className="text-sm font-medium">
          Sort
        </label>
        <select
          id="guest-sort"
          value={sortValue(sort)}
          onChange={(event) => {
            const option = SORT_OPTIONS.find((candidate) => candidate.value === event.target.value);
            if (option) setSort(option.sort);
          }}
          className="h-10 w-full rounded-lg border border-input bg-card px-3 text-base focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
        >
          {!SORT_OPTIONS.some((option) => option.value === sortValue(sort)) && (
            <option value={sortValue(sort)}>Custom (set from the table)</option>
          )}
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[40rem] text-left">
          <thead className="border-b border-border bg-muted text-sm">
            <tr>
              {COLUMNS.map(({ label, column }, index) => {
                const active =
                  sort.column === column || (column === 'lastName' && sort.column === 'name');
                return (
                  <th
                    key={column}
                    scope="col"
                    aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={
                      index === 0
                        ? 'sticky left-0 border-r border-border bg-muted p-0 font-semibold'
                        : 'p-0 font-semibold'
                    }
                  >
                    <button
                      type="button"
                      onClick={() => setSort((current) => nextSort(current, column))}
                      className="flex w-full items-center gap-1 px-4 py-3 text-left hover:bg-card focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
                    >
                      {label}
                      <SortArrow active={active} direction={sort.direction} />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.guestId} className="border-b border-border last:border-0">
                <td className="sticky left-0 border-r border-border bg-card px-4 py-3 font-medium">{row.name}</td>
                <td className="px-4 py-3">{row.household}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-4 py-3">
                  {row.plusOneName ?? (row.hasPlusOne ? <span className="text-muted-foreground">Offered</span> : null)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{formatEventDate(row.respondedAt ?? null)}</td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length} className="px-4 py-8 text-center text-muted-foreground">
                  No guests match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
