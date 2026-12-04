import type { Case } from '../../shared/case.ts';
import type {
  CaseResponse,
  ResultsResponse,
  VerdictInput,
  VerdictResponse,
} from '../../shared/api.ts';
import { getCase, legacyHearingPostData } from '../../shared/cases/index.ts';
import { VoteApiError, voteConflict, voteError } from './vote-errors.ts';

type VoteTransaction = {
  multi(): Promise<unknown>;
  hSet(key: string, fields: Record<string, string>): Promise<unknown>;
  exec(): Promise<unknown>;
  unwatch(): Promise<unknown>;
  discard(): Promise<unknown>;
};

export type VoteRedis = {
  hGet(key: string, field: string): Promise<string | undefined>;
  hMGet(key: string, fields: string[]): Promise<(string | null)[]>;
  watch(key: string): Promise<VoteTransaction>;
};

export type VoteContext = {
  postId: string | undefined;
  userId: string | undefined;
  postData: unknown;
  loadPostData?: (() => Promise<unknown>) | undefined;
  isAppOwnedPost?: (() => Promise<boolean>) | undefined;
  redis: VoteRedis;
};

const maxAttempts = 3;

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(value);
}

function isVersion(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function parseVerdictInput(value: unknown): VerdictInput {
  if (!isObject(value) || Object.keys(value).length !== 3) {
    throw voteError('INVALID_INPUT');
  }

  const { caseId, caseVersion, verdictId } = value;
  if (!isId(caseId) || !isVersion(caseVersion) || !isId(verdictId)) {
    throw voteError('INVALID_INPUT');
  }

  return { caseId, caseVersion, verdictId };
}

async function resolvePostCase(context: VoteContext) {
  const { postId, loadPostData, isAppOwnedPost } = context;
  if (!postId || !/^t3_[a-z0-9]+$/.test(postId)) {
    throw voteError('CASE_UNAVAILABLE');
  }
  let postData = context.postData;
  const hasBinding = (data: unknown) =>
    isObject(data) && ('caseId' in data || 'caseVersion' in data);
  if (loadPostData && !hasBinding(postData)) {
    try {
      postData = await loadPostData();
    } catch {
      throw voteError('STORAGE_UNAVAILABLE');
    }
  }
  if (
    isAppOwnedPost &&
    (postData == null || (isObject(postData) && !hasBinding(postData)))
  ) {
    try {
      if (await isAppOwnedPost()) {
        // Starter posts predate case metadata and must stay on their original voting scope.
        postData = legacyHearingPostData;
      }
    } catch {
      throw voteError('STORAGE_UNAVAILABLE');
    }
  }
  if (!isObject(postData)) {
    throw voteError('CASE_UNAVAILABLE');
  }
  const { caseId, caseVersion } = postData;
  const caseData =
    isId(caseId) && isVersion(caseVersion)
      ? getCase(caseId, caseVersion)
      : undefined;
  if (!caseData) {
    throw voteError('CASE_UNAVAILABLE');
  }

  return { postId, caseData };
}

export function voteHashKey(
  postId: string,
  caseData: Pick<Case, 'id' | 'version'>
) {
  return `votes:${postId}:${caseData.id}:${caseData.version}`;
}

export function voteField(userId: string) {
  return `vote:${userId}`;
}

export function countField(verdictId: string) {
  return `count:${verdictId}`;
}

export function validateStoredVote(
  value: string | null | undefined,
  caseData: Case
): string | null {
  if (value == null) {
    return null;
  }
  if (!caseData.verdicts.some(({ id }) => id === value)) {
    throw voteError('STORAGE_UNAVAILABLE');
  }

  return value;
}

export function parseVoteCount(value: string | null) {
  const count = value === null ? 0 : Number(value);
  if (
    (value !== null && !/^(0|[1-9][0-9]*)$/.test(value)) ||
    !Number.isSafeInteger(count)
  ) {
    throw voteError('STORAGE_UNAVAILABLE');
  }

  return count;
}

export async function readCase(context: VoteContext): Promise<CaseResponse> {
  const { postId, caseData } = await resolvePostCase(context);
  const { userId, redis } = context;
  let myVerdictId: string | null = null;
  if (userId) {
    try {
      const stored = await redis.hGet(
        voteHashKey(postId, caseData),
        voteField(userId)
      );
      myVerdictId = validateStoredVote(stored, caseData);
    } catch {
      throw voteError('STORAGE_UNAVAILABLE');
    }
  }

  return {
    case: caseData,
    authenticated: !!userId,
    postUrl: `https://www.reddit.com/comments/${postId.slice(3)}/`,
    myVerdictId,
  };
}

export async function readCasePreview(context: VoteContext) {
  const { caseData } = await resolvePostCase(context);
  const { title, teaser, setting } = caseData;
  return { title, teaser, setting };
}

export async function readResults(
  context: VoteContext
): Promise<ResultsResponse> {
  const { userId, redis } = context;
  if (!userId) {
    throw voteError('VOTE_REQUIRED');
  }

  const { postId, caseData } = await resolvePostCase(context);
  const { verdicts } = caseData;
  try {
    const [selection, ...values] = await redis.hMGet(
      voteHashKey(postId, caseData),
      [voteField(userId), ...verdicts.map(({ id }) => countField(id))]
    );
    if (selection === undefined) {
      throw voteError('STORAGE_UNAVAILABLE');
    }
    const myVerdictId = validateStoredVote(selection, caseData);
    if (myVerdictId === null) {
      throw voteError('VOTE_REQUIRED');
    }
    if (values.length !== verdicts.length) {
      throw voteError('STORAGE_UNAVAILABLE');
    }

    const counts = verdicts.map(({ id }, index) => ({
      verdictId: id,
      count: parseVoteCount(values[index] ?? null),
    }));
    const total = counts.reduce((sum, { count }) => sum + count, 0);
    if (
      !Number.isSafeInteger(total) ||
      !counts.some(
        ({ verdictId, count }) => verdictId === myVerdictId && count > 0
      )
    ) {
      throw voteError('STORAGE_UNAVAILABLE');
    }
    return { myVerdictId, total, counts };
  } catch (error) {
    if (error instanceof VoteApiError) {
      throw error;
    }
    throw voteError('STORAGE_UNAVAILABLE');
  }
}

export async function submitVote(
  context: VoteContext,
  input: VerdictInput
): Promise<VerdictResponse> {
  const { userId, redis } = context;
  if (!userId) {
    throw voteError('SIGN_IN_REQUIRED');
  }

  const { postId, caseData } = await resolvePostCase(context);
  if (input.caseId !== caseData.id) {
    throw voteError('INVALID_INPUT');
  }
  if (input.caseVersion !== caseData.version) {
    throw voteError('STALE_VERSION');
  }
  if (!caseData.verdicts.some(({ id }) => id === input.verdictId)) {
    throw voteError('INVALID_INPUT');
  }

  const key = voteHashKey(postId, caseData);
  const selectionField = voteField(userId);
  const tallyField = countField(input.verdictId);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const transaction = await redis.watch(key);
      let phase: 'watching' | 'queued' | 'finished' = 'watching';
      try {
        // The Web SDK transaction read methods return the transaction, not values.
        // WATCH still protects this snapshot from concurrent changes before EXEC.
        const [rawVote, rawCount] = await redis.hMGet(key, [
          selectionField,
          tallyField,
        ]);
        if (rawVote === undefined || rawCount === undefined) {
          throw voteError('STORAGE_UNAVAILABLE');
        }
        const existing = validateStoredVote(rawVote, caseData);
        if (existing !== null) {
          if (existing !== input.verdictId) {
            throw voteConflict(existing);
          }
          return { myVerdictId: existing, created: false };
        }

        const nextCount = parseVoteCount(rawCount) + 1;
        if (!Number.isSafeInteger(nextCount)) {
          throw voteError('STORAGE_UNAVAILABLE');
        }
        phase = 'queued';
        await transaction.multi();
        await transaction.hSet(key, {
          [selectionField]: input.verdictId,
          [tallyField]: String(nextCount),
        });
        const result = await transaction.exec();
        phase = 'finished';
        if (
          result === null ||
          (Array.isArray(result) &&
            (result.length === 0 ||
              (result.length === 1 && result[0] === null)))
        ) {
          continue;
        }
        if (
          !Array.isArray(result) ||
          result.length !== 1 ||
          (result[0] !== 1 && result[0] !== 2)
        ) {
          throw voteError('STORAGE_UNAVAILABLE');
        }
        return { myVerdictId: input.verdictId, created: true };
      } finally {
        if (phase !== 'finished') {
          try {
            if (phase === 'watching') {
              await transaction.unwatch();
            } else {
              await transaction.discard();
            }
          } catch {
            // An expired or already-executed transaction may no longer exist.
          }
        }
      }
    } catch (error) {
      if (error instanceof VoteApiError) {
        throw error;
      }
      throw voteError('STORAGE_UNAVAILABLE');
    }
  }

  throw voteError('STORAGE_UNAVAILABLE');
}
