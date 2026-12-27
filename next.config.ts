import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  images: {
    // Vercel's Hobby plan includes 5,000 image transformations a month, and this site spent
    // three quarters of that by mid-cycle twice in December. Every image here is a local static
    // import, already WebP and already cut to the largest size it is shown at (see the comments in
    // src/config), so they are served as files from /_next/static instead of being re-encoded per
    // width by the optimizer. Re-export a source at its display size before adding it.
    unoptimized: true,
  },
  cacheLife: {
    /**
     * Guest list. `revalidate` is what keeps it fresh: whenever anyone is on the site, the entry
     * refreshes in the background every five minutes and nobody waits.
     *
     * `expire` is deliberately long because of how this event actually gets used. Replies trickle
     * in over a month, so days pass with no traffic at all, and Neon's free-tier compute suspends
     * after five idle minutes. With a one-hour expiry the first guest back after a quiet spell
     * paid for the database waking up; with a week, they are served the cached list instantly and
     * the wake-up happens in the background behind them.
     *
     * The cost is that this first guest can see a list as old as the last visit. RSVP submits call
     * updateTag('guests'), so a guest's own answers are never stale to them; the exposure is host
     * edits, which is what the admin "Refresh guest list" button is for.
     */
    guestList: {
      stale: 60,
      revalidate: 300,
      expire: 604_800,
    },
  },
};

export default nextConfig;
