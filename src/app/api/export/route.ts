import type { NextRequest } from 'next/server';
import {
  GUEST_LIST_COLUMNS,
  HEADCOUNT_COLUMNS,
  toCsv,
  toGuestListRows,
  toHeadcountRows,
  UTF8_BOM,
} from '@/lib/admin/export-csv';
import { hostSlug, invitationsForHost } from '@/lib/admin/host-lists';
import { todayInEventTimeZone } from '@/lib/dates';
import { getInvitations } from '@/lib/guest-list';
import { ADMIN_SESSION_COOKIE, isAdminSealValid } from '@/lib/session';

export async function GET(request: NextRequest): Promise<Response> {
  // The proxy already returns a bare 401 for every unauthenticated /api/ admin path, so nothing
  // reaches here without a valid session. This is the backstop for the day that changes.
  if (!(await isAdminSealValid(request.cookies.get(ADMIN_SESSION_COOKIE)?.value))) {
    return new Response('Unauthorized', { status: 401 });
  }

  // A host's own list is the full guest list cut down to the households that host invited.
  const hostParam = request.nextUrl.searchParams.get('host');
  const host = hostParam === null ? null : hostSlug(hostParam);
  if (host === '') return new Response('Unknown host list', { status: 404 });
  const scope = host !== null || request.nextUrl.searchParams.get('scope') === 'all' ? 'guest-list' : 'headcount';

  try {
    const everyone = await getInvitations();
    const invitations = host === null ? everyone : invitationsForHost(everyone, host);
    if (host !== null && invitations.length === 0) return new Response('Unknown host list', { status: 404 });
    const csv =
      scope === 'guest-list'
        ? toCsv(GUEST_LIST_COLUMNS, toGuestListRows(invitations))
        : toCsv(HEADCOUNT_COLUMNS, toHeadcountRows(invitations));
    const name = host === null ? scope : `${host}-${scope}`;

    return new Response(UTF8_BOM + csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="day-of-the-deb-${name}-${todayInEventTimeZone()}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('export failed', error);
    return new Response('Could not load the guest list. Please try again.', { status: 503 });
  }
}
