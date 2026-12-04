import type { Case } from './case.ts';

export type CaseResponse = {
  case: Case;
  authenticated: boolean;
  postUrl: string;
  myVerdictId: string | null;
};

export type VerdictInput = {
  caseId: string;
  caseVersion: number;
  verdictId: string;
};

export type VerdictResponse = {
  myVerdictId: string;
  created: boolean;
};

export type ResultsResponse = {
  myVerdictId: string;
  total: number;
  counts: { verdictId: string; count: number }[];
};

export type VoteErrorCode =
  | 'INVALID_INPUT'
  | 'SIGN_IN_REQUIRED'
  | 'CASE_UNAVAILABLE'
  | 'STALE_VERSION'
  | 'VOTE_CONFLICT'
  | 'STORAGE_UNAVAILABLE'
  | 'VOTE_REQUIRED';

export type VoteApiErrorData =
  | { code: Exclude<VoteErrorCode, 'VOTE_CONFLICT'>; message: string }
  | { code: 'VOTE_CONFLICT'; message: string; myVerdictId: string };
