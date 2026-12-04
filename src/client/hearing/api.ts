import { createTRPCClient, httpLink, isTRPCClientError } from '@trpc/client';
import type { AppRouter } from '../../server/trpc.ts';

export const hearingApi = createTRPCClient<AppRouter>({
  links: [httpLink({ url: '/api/trpc' })],
});

export function getVoteError(error: unknown) {
  return isTRPCClientError<AppRouter>(error)
    ? error.data?.domainError
    : undefined;
}

export const hearingRequest = () => ({ signal: AbortSignal.timeout(12_000) });

export function logHearingFailure(
  stage: 'case-load' | 'vote-submit' | 'results-load' | 'graphics',
  error?: unknown
) {
  const code =
    getVoteError(error)?.code ??
    (isTRPCClientError(error) ? error.data?.code : undefined) ??
    (isTRPCClientError(error) && error.cause?.name === 'TimeoutError'
      ? 'TIMEOUT'
      : 'UNAVAILABLE');
  console.warn(`[Imperial Docket] ${stage}: ${code}`);
}
