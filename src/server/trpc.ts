import { initTRPC, TRPCError, type TRPC_ERROR_CODE_KEY } from '@trpc/server';
import type { VoteErrorCode } from '../shared/api.ts';
import { VoteApiError, voteError } from './core/vote-errors.ts';
import {
  parseVerdictInput,
  readCase,
  readResults,
  submitVote,
  type VoteContext,
} from './core/votes.ts';

const trpcCodes: Record<VoteErrorCode, TRPC_ERROR_CODE_KEY> = {
  INVALID_INPUT: 'BAD_REQUEST',
  SIGN_IN_REQUIRED: 'UNAUTHORIZED',
  CASE_UNAVAILABLE: 'NOT_FOUND',
  STALE_VERSION: 'CONFLICT',
  VOTE_CONFLICT: 'CONFLICT',
  STORAGE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  VOTE_REQUIRED: 'FORBIDDEN',
};

const trpc = initTRPC.context<VoteContext>().create({
  isDev: false,
  errorFormatter({ shape, error }) {
    const details =
      error.cause instanceof VoteApiError
        ? error.cause.data
        : error.code === 'BAD_REQUEST' || error.code === 'PARSE_ERROR'
          ? voteError('INVALID_INPUT').data
          : null;
    return {
      ...shape,
      message: details?.message ?? shape.message,
      data: { ...shape.data, domainError: details },
    };
  },
});

async function asProcedure<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    const fault =
      error instanceof VoteApiError ? error : voteError('STORAGE_UNAVAILABLE');
    throw new TRPCError({
      code: trpcCodes[fault.data.code],
      message: fault.message,
      cause: fault,
    });
  }
}

export const appRouter = trpc.router({
  case: trpc.router({
    get: trpc.procedure.query(({ ctx }) => asProcedure(() => readCase(ctx))),
  }),
  verdict: trpc.router({
    submit: trpc.procedure
      .input(parseVerdictInput)
      .mutation(({ ctx, input }) => asProcedure(() => submitVote(ctx, input))),
  }),
  results: trpc.router({
    get: trpc.procedure.query(({ ctx }) => asProcedure(() => readResults(ctx))),
  }),
});

export type AppRouter = typeof appRouter;
