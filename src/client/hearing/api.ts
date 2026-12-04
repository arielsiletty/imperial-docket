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
