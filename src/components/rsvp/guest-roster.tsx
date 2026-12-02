'use client';

import { useEffect, useReducer, useRef, useState, useTransition, type FormEvent } from 'react';
import { GuestRow } from '@/components/rsvp/guest-row';
import { HouseholdEmailField } from '@/components/rsvp/household-email-field';
import { PartyTally } from '@/components/rsvp/party-tally';
import { useFocusOnMount } from '@/components/rsvp/use-focus-on-mount';
import { Button } from '@/components/ui/button';
import { isLikelyEmail } from '@/lib/email';
import { plusOneGuestsLabel } from '@/lib/plus-one';
import {
  initRosterState,
  partyHeadcount,
  rosterIssues,
  rosterReducer,
  toRsvpAnswers,
  type RosterIssue,
} from '@/lib/roster-state';
import { submitRsvp } from '@/server/actions/submit-rsvp';
import type { RosterHousehold } from '@/types/rsvp';

interface GuestRosterProps {
  household: RosterHousehold;
  backLabel: string;
  onBack: () => void;
  onRestart: () => void;
  onSubmitted: (household: RosterHousehold) => void;
}

const SUBMIT_ERRORS = {
  invalid: 'Your RSVP didn’t go through. Please search your name again and resubmit.',
  error: 'We couldn’t save your RSVP just now. Please try again in a moment.',
} as const;

const ISSUES_MESSAGES: Record<RosterIssue['problem'], string> = {
  'nothing-answered': 'Please answer for at least one person.',
  'missing-guest-name': "Please add your guest's name.",
};
const EMAIL_ERROR = "That email address doesn't look right. Check it, or leave it blank.";

export function GuestRoster({ household, backLabel, onBack, onRestart, onSubmitted }: GuestRosterProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const [state, dispatch] = useReducer(rosterReducer, household, initRosterState);
  const [showIssues, setShowIssues] = useState(false);
  const [submitAttempt, setSubmitAttempt] = useState(0);
  const [issuesMessage, setIssuesMessage] = useState('');
  const announceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [submitStatus, setSubmitStatus] = useState<'invalid' | 'error' | null>(null);
  const [pending, startTransition] = useTransition();
  // Start from the household's stored email so someone coming back (or a second person from the
  // household) sees it and keeps it rather than replacing it with a blank or a new address.
  const [email, setEmail] = useState(household.email ?? '');
  const [emailError, setEmailError] = useState('');
  const emailRef = useRef<HTMLInputElement>(null);

  // A single match skips the results list, so the count shows here too.
  const plusOnes = plusOneGuestsLabel(household.guests);
  const issues = rosterIssues(household, state);
  const issueByGuest = new Map(issues.map((issue) => [issue.guestId, issue.problem]));
  const issuesRef = useRef(issues);
  useEffect(() => {
    issuesRef.current = issues;
  });

  // Move focus to the first flagged control so the page scrolls there and its error is
  // read aloud. Runs on every blocked attempt (not just the first) via the attempt counter.
  useEffect(() => {
    if (submitAttempt === 0) return;
    const first = issuesRef.current[0];
    if (!first) return;
    const selector =
      first.problem === 'nothing-answered' ? `input[name="attending-${first.guestId}"]` : `#plus-one-${first.guestId}`;
    document.querySelector<HTMLElement>(selector)?.focus();
  }, [submitAttempt]);

  useEffect(() => () => clearTimeout(announceTimer.current), []);

  // A submit can outlive this screen: press Back on a slow connection and the write resolves after
  // the flow has already rewound. Acting on it then would show the confirmation over the search
  // screen with the history index still pointing at the search entry, so the next Back would leave
  // /rsvp entirely. Under Activity the roster is hidden rather than unmounted, but effects still
  // clean up and re-run, so this tracks visibility either way.
  const onScreen = useRef(true);
  useEffect(() => {
    onScreen.current = true;
    return () => {
      onScreen.current = false;
    };
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitStatus(null);
    const trimmedEmail = email.trim();
    const emailInvalid = trimmedEmail !== '' && !isLikelyEmail(trimmedEmail);
    setEmailError(emailInvalid ? EMAIL_ERROR : '');

    if (issues.length > 0) {
      setShowIssues(true);
      setSubmitAttempt((attempt) => attempt + 1);
      // Empty the live region, then refill it a tick later so screen readers announce
      // the message again on every blocked attempt, even when the wording is unchanged.
      setIssuesMessage('');
      clearTimeout(announceTimer.current);
      const message = ISSUES_MESSAGES[issues[0]!.problem];
      announceTimer.current = setTimeout(() => setIssuesMessage(message), 50);
      return;
    }
    if (emailInvalid) {
      emailRef.current?.focus();
      return;
    }
    startTransition(async () => {
      try {
        const result = await submitRsvp({
          invitationId: household.id,
          answers: toRsvpAnswers(household, state),
          ...(trimmedEmail ? { email: trimmedEmail } : {}),
        });
        if (!onScreen.current) return;
        if (result.status === 'ok') onSubmitted(result.household);
        else setSubmitStatus(result.status);
      } catch {
        if (onScreen.current) setSubmitStatus('error');
      }
    });
  }

  const blockedByIssues = showIssues && issues.length > 0;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="space-y-1">
        <h2 ref={headingRef} tabIndex={-1} className="font-display text-3xl outline-none">
          {household.household}
        </h2>
        {plusOnes && <p className="font-semibold">{plusOnes}</p>}
        <p className="text-muted-foreground">Let us know who will be celebrating with us.</p>
      </div>
      {household.guests.length > 1 && (
        <p className="rounded-xl border border-border bg-card p-4">
          You don&apos;t need to answer for everyone right now. Answer for whoever you can, and search your name
          again later to add the rest.
        </p>
      )}
      <ul className="space-y-4">
        {household.guests.map((guest) => (
          <GuestRow
            key={guest.id}
            guest={guest}
            answer={state[guest.id]}
            issue={showIssues ? issueByGuest.get(guest.id) : undefined}
            dispatch={dispatch}
          />
        ))}
      </ul>
      <HouseholdEmailField
        ref={emailRef}
        value={email}
        onChange={setEmail}
        error={emailError}
        hasEmailOnFile={household.hasEmailOnFile}
      />
      <PartyTally count={partyHeadcount(state)} />
      <p role="status" aria-live="assertive" className="text-center text-destructive empty:sr-only">
        {blockedByIssues ? issuesMessage : ''}
      </p>
      {submitStatus && (
        <p role="alert" className="text-center text-destructive">
          {SUBMIT_ERRORS[submitStatus]}
        </p>
      )}
      <div className="flex flex-col gap-3">
        {submitStatus === 'invalid' ? (
          <Button type="button" onClick={onRestart} className="h-12 w-full text-base">
            Search again
          </Button>
        ) : (
          <>
            <Button type="submit" disabled={pending} className="h-12 w-full text-base">
              {pending ? 'Sending…' : 'Send RSVP'}
            </Button>
            <Button type="button" variant="ghost" onClick={onBack} className="h-12 w-full text-base">
              {backLabel}
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
