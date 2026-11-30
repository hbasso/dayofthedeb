/**
 * Neon's HTTP driver sends each query as one fetch. Now and then that fetch fails before Postgres
 * ever answers (a dropped connection, or the free-tier compute still waking up), and the query
 * rejects with "Error connecting to database: fetch failed". Production saw three of these between
 * Nov 14 and Nov 29, one request each, never two in a row.
 *
 * Only reads go through this. A write whose fetch failed may still have reached the database, and
 * repeating it is a decision for the write path, not a blanket retry.
 */

const CONNECTION_ERROR = /error connecting to database|fetch failed/i;

/** True when an error, or anything in its cause chain, is a failure to reach the database. */
export function isConnectionError(error: unknown): boolean {
  const seen = new Set<unknown>();
  let current: unknown = error;
  while (current instanceof Error && !seen.has(current)) {
    seen.add(current);
    if (CONNECTION_ERROR.test(current.message)) return true;
    const source = (current as { sourceError?: unknown }).sourceError;
    if (source instanceof Error && CONNECTION_ERROR.test(source.message)) return true;
    current = current.cause;
  }
  return false;
}

/**
 * Runs a read, and runs it once more after a short pause if it failed to reach the database.
 * Any other error, such as bad SQL or a constraint, is thrown at once, and so is a second failure.
 */
export async function retryReadOnce<T>(
  read: () => Promise<T>,
  { delayMs = 250, sleep = defaultSleep }: { delayMs?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<T> {
  try {
    return await read();
  } catch (error) {
    if (!isConnectionError(error)) throw error;
    console.warn('Database read failed to connect; retrying once', error);
    await sleep(delayMs);
    return read();
  }
}

function defaultSleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}
