import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { Hono, type Context } from 'hono';
import type { VoteErrorCode } from '../../shared/api.ts';
import { VoteApiError, voteError } from '../core/vote-errors.ts';
import {
  parseVerdictInput,
  readCase,
  readCasePreview,
  readResults,
  submitVote,
  type VoteContext,
} from '../core/votes.ts';
import { appRouter } from '../trpc.ts';

const httpStatuses: Record<VoteErrorCode, 400 | 401 | 403 | 404 | 409 | 503> = {
  INVALID_INPUT: 400,
  SIGN_IN_REQUIRED: 401,
  CASE_UNAVAILABLE: 404,
  STALE_VERSION: 409,
  VOTE_CONFLICT: 409,
  STORAGE_UNAVAILABLE: 503,
  VOTE_REQUIRED: 403,
};

function errorResponse(context: Context, error: unknown) {
  const fault =
    error instanceof VoteApiError ? error : voteError('STORAGE_UNAVAILABLE');
  return context.json(fault.data, httpStatuses[fault.data.code]);
}

export function createApi(createContext: () => VoteContext) {
  const api = new Hono();
  api.use('*', async (context, next) => {
    context.header('Cache-Control', 'private, no-store');
    await next();
  });

  api.get('/case', async (context) => {
    try {
      return context.json(await readCase(createContext()));
    } catch (error) {
      return errorResponse(context, error);
    }
  });

  api.get('/case/preview', async (context) => {
    try {
      return context.json(await readCasePreview(createContext()));
    } catch (error) {
      return errorResponse(context, error);
    }
  });

  api.get('/results', async (context) => {
    try {
      return context.json(await readResults(createContext()));
    } catch (error) {
      return errorResponse(context, error);
    }
  });

  api.post('/verdict', async (context) => {
    try {
      const mediaType = context.req.header('Content-Type')?.split(';', 1)[0];
      if (mediaType?.trim().toLowerCase() !== 'application/json') {
        throw voteError('INVALID_INPUT');
      }
      const body: unknown = await context.req.json().catch(() => {
        throw voteError('INVALID_INPUT');
      });
      const result = await submitVote(createContext(), parseVerdictInput(body));
      return context.json(result, result.created ? 201 : 200);
    } catch (error) {
      return errorResponse(context, error);
    }
  });

  api.all('/trpc/*', (context) =>
    fetchRequestHandler({
      endpoint: '/api/trpc',
      req: context.req.raw,
      router: appRouter,
      createContext,
      responseMeta: () => ({
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }),
    })
  );

  return api;
}
