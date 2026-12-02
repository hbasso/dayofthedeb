import type { Invitation } from '@/types/domain';

export interface HostList {
  /** The host's name as it is stored on each household. */
  source: string;
  /** URL-safe form of the name, used in the download link and file name. */
  slug: string;
  households: number;
}

/** "German Club" → "german-club". */
export function hostSlug(source: string): string {
  return source
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** One entry per host list the households came from, A to Z. Households with no host are left out. */
export function toHostLists(invitations: readonly Invitation[]): HostList[] {
  const byHost = new Map<string, HostList>();
  for (const invitation of invitations) {
    const source = invitation.source?.trim();
    if (!source) continue;
    const slug = hostSlug(source);
    if (!slug) continue;
    const entry = byHost.get(slug) ?? { source, slug, households: 0 };
    entry.households += 1;
    byHost.set(slug, entry);
  }
  return [...byHost.values()].sort((a, b) => a.source.localeCompare(b.source, 'en'));
}

/** The households on one host's list. */
export function invitationsForHost(invitations: readonly Invitation[], slug: string): Invitation[] {
  return invitations.filter((invitation) => hostSlug(invitation.source ?? '') === slug);
}
