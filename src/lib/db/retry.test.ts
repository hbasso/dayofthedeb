import { describe, expect, it, vi } from 'vitest';
import { isConnectionError, retryReadOnce } from './retry';

/** The shape production logged: drizzle's wrapper, caused by Neon's error, sourced from fetch. */
function neonFetchFailure() {
  const neon = Object.assign(new Error('Error connecting to database: TypeError: fetch failed'), {
    name: 'NeonDbError',
    sourceError: new TypeError('fetch failed'),
  });
  return new Error('Failed query: select ... from "invitations"', { cause: neon });
}

const noSleep = () => Promise.resolve();

describe('isConnectionError', () => {
  it('finds the connection failure through the cause chain', () => {
    expect(isConnectionError(neonFetchFailure())).toBe(true);
  });

  it('recognises a bare fetch failure', () => {
    expect(isConnectionError(new TypeError('fetch failed'))).toBe(true);
  });

  it('ignores query errors that reached Postgres', () => {
    const sqlError = new Error('Failed query', { cause: new Error('relation "guests" does not exist') });
    expect(isConnectionError(sqlError)).toBe(false);
  });

  it('ignores values that are not errors', () => {
    expect(isConnectionError('fetch failed')).toBe(false);
    expect(isConnectionError(undefined)).toBe(false);
  });

  it('stops on a cause chain that loops', () => {
    const a = new Error('a');
    const b = new Error('b', { cause: a });
    Object.defineProperty(a, 'cause', { value: b });
    expect(isConnectionError(a)).toBe(false);
  });
});

describe('retryReadOnce', () => {
  it('returns the first result without retrying', async () => {
    const read = vi.fn().mockResolvedValue('rows');
    await expect(retryReadOnce(read, { sleep: noSleep })).resolves.toBe('rows');
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('retries once after a connection failure', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const read = vi.fn().mockRejectedValueOnce(neonFetchFailure()).mockResolvedValueOnce('rows');
    const sleep = vi.fn(noSleep);
    await expect(retryReadOnce(read, { sleep, delayMs: 250 })).resolves.toBe('rows');
    expect(read).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(250);
  });

  it('gives up after the second connection failure', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const second = neonFetchFailure();
    const read = vi.fn().mockRejectedValueOnce(neonFetchFailure()).mockRejectedValueOnce(second);
    await expect(retryReadOnce(read, { sleep: noSleep })).rejects.toBe(second);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('does not retry other errors', async () => {
    const sqlError = new Error('syntax error at or near "selec"');
    const read = vi.fn().mockRejectedValue(sqlError);
    await expect(retryReadOnce(read, { sleep: noSleep })).rejects.toBe(sqlError);
    expect(read).toHaveBeenCalledTimes(1);
  });
});
