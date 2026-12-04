import type { VoteApiErrorData, VoteErrorCode } from '../../shared/api.ts';

const messages = {
  INVALID_INPUT: 'The request contains an invalid case, version, or ruling.',
  SIGN_IN_REQUIRED: 'Sign in to cast your ruling.',
  CASE_UNAVAILABLE: 'This post does not have an available hearing.',
  STALE_VERSION:
    'The hearing has changed. Reload it and confirm your ruling again.',
  VOTE_CONFLICT: 'A ruling is already on record.',
  STORAGE_UNAVAILABLE: 'Ruling storage is temporarily unavailable. Try again.',
  VOTE_REQUIRED: 'Cast your ruling to view community results.',
} satisfies Record<VoteErrorCode, string>;

export class VoteApiError extends Error {
  readonly data: VoteApiErrorData;

  constructor(data: VoteApiErrorData) {
    super(data.message);
    this.name = 'VoteApiError';
    this.data = data;
  }
}

export function voteError(code: Exclude<VoteErrorCode, 'VOTE_CONFLICT'>) {
  return new VoteApiError({ code, message: messages[code] });
}

export function voteConflict(myVerdictId: string) {
  return new VoteApiError({
    code: 'VOTE_CONFLICT',
    message: messages.VOTE_CONFLICT,
    myVerdictId,
  });
}
