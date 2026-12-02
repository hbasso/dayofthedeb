import { describe, expect, it } from 'vitest';
import { INVITATIONS } from '@/lib/admin/fixtures';
import { hostSlug, invitationsForHost, toHostLists } from '@/lib/admin/host-lists';

describe('hostSlug', () => {
  it('makes a link-safe name', () => {
    expect(hostSlug('German Club')).toBe('german-club');
    expect(hostSlug('  Flannery ')).toBe('flannery');
    expect(hostSlug('---')).toBe('');
  });
});

describe('toHostLists', () => {
  it('lists each host once, A to Z, with their household count, skipping households with no host', () => {
    expect(toHostLists(INVITATIONS)).toEqual([
      { source: 'Flannery', slug: 'flannery', households: 2 },
      { source: 'German Club', slug: 'german-club', households: 1 },
    ]);
  });
});

describe('invitationsForHost', () => {
  it("returns only that host's households", () => {
    expect(invitationsForHost(INVITATIONS, 'flannery').map((invitation) => invitation.household)).toEqual([
      'The Biggs Family',
      'Bill & Traci Hunter',
    ]);
    expect(invitationsForHost(INVITATIONS, 'nobody')).toEqual([]);
  });
});
