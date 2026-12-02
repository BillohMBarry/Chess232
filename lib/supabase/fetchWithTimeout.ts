import "server-only";

export const PUBLIC_SUPABASE_REQUEST_TIMEOUT_MILLISECONDS = 10_000;
export const ADMIN_SUPABASE_REQUEST_TIMEOUT_MILLISECONDS = 15_000;

export function createTimeoutAwareSupabaseFetch(
  timeoutMilliseconds: number,
  baseFetchFunction?: typeof fetch
): typeof fetch {
  return function fetchWithBoundedTimeout(
    requestInput: Parameters<typeof fetch>[0],
    requestInit?: Parameters<typeof fetch>[1]
  ): Promise<Response> {
    const activeFetchFunction = baseFetchFunction ?? globalThis.fetch;
    const timeoutAbortSignal = AbortSignal.timeout(timeoutMilliseconds);
    const callerAbortSignal =
      requestInit?.signal ??
      (requestInput instanceof Request ? requestInput.signal : undefined);

    const combinedAbortSignal = callerAbortSignal
      ? AbortSignal.any([callerAbortSignal, timeoutAbortSignal])
      : timeoutAbortSignal;

    return activeFetchFunction(requestInput, {
      ...requestInit,
      signal: combinedAbortSignal,
    });
  };
}
