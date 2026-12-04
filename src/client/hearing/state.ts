import type {
  CameraPreset,
  Case,
  Evidence,
  Participant,
  Testimony,
} from '../../shared/case.ts';

export type HearingView =
  | { kind: 'opening' }
  | { kind: 'overview' }
  | { kind: 'deliberating'; submissionFailed?: boolean }
  | { kind: 'submitting' }
  | { kind: 'striking' }
  | { kind: 'epilogue' }
  | { kind: 'results' }
  | { kind: 'testimony'; testimony: Testimony; lineIndex: number };

export type HearingState = Readonly<{
  view: HearingView;
  completedParticipantIds: ReadonlySet<string>;
  inspection: Readonly<{ exhibit: Evidence; detailExpanded: boolean }> | null;
  exhibitReviewed: boolean;
  selectedVerdictId: string | null;
  myVerdictId: string | null;
}>;

export type HearingAction =
  | { type: 'begin-hearing' }
  | { type: 'hear-testimony'; participantId: string }
  | { type: 'continue' }
  | { type: 'inspect-evidence' }
  | { type: 'toggle-evidence-detail' }
  | { type: 'dismiss-evidence' }
  | { type: 'complete-evidence' }
  | { type: 'open-deliberation' }
  | { type: 'return-to-hearing' }
  | { type: 'select-verdict'; verdictId: string }
  | { type: 'submit-verdict' }
  | { type: 'verdict-confirmed'; verdictId: string }
  | { type: 'verdict-restored'; verdictId: string }
  | { type: 'verdict-failed' }
  | { type: 'finish-strike' }
  | { type: 'show-results' }
  | { type: 'review-hearing' };

export function createHearingState(
  myVerdictId: string | null = null
): HearingState {
  return {
    view: { kind: myVerdictId === null ? 'opening' : 'results' },
    completedParticipantIds: new Set(),
    inspection: null,
    exhibitReviewed: false,
    selectedVerdictId: null,
    myVerdictId,
  };
}

export function advanceHearing(
  caseData: Case,
  state: HearingState,
  action: HearingAction
): HearingState {
  const { view, inspection } = state;
  if (inspection) {
    switch (action.type) {
      case 'toggle-evidence-detail':
        return {
          ...state,
          inspection: {
            ...inspection,
            detailExpanded: !inspection.detailExpanded,
          },
        };
      case 'dismiss-evidence':
        return { ...state, inspection: null };
      case 'complete-evidence':
        return { ...state, inspection: null, exhibitReviewed: true };
      default:
        return state;
    }
  }

  switch (action.type) {
    case 'inspect-evidence': {
      const exhibit = caseData.evidence[0];
      return (view.kind === 'overview' || view.kind === 'testimony') && exhibit
        ? { ...state, inspection: { exhibit, detailExpanded: false } }
        : state;
    }
    case 'begin-hearing':
      return view.kind === 'opening'
        ? { ...state, view: { kind: 'overview' } }
        : state;
    case 'open-deliberation':
      return view.kind === 'overview' && state.myVerdictId === null
        ? { ...state, view: { kind: 'deliberating' } }
        : state;
    case 'return-to-hearing':
      return view.kind === 'deliberating'
        ? { ...state, view: { kind: 'overview' } }
        : state;
    case 'select-verdict':
      return view.kind === 'deliberating' &&
        findVerdict(caseData, action.verdictId)
        ? {
            ...state,
            selectedVerdictId: action.verdictId,
            view: { kind: 'deliberating' },
          }
        : state;
    case 'submit-verdict':
      return canSubmitVerdict(caseData, state)
        ? { ...state, view: { kind: 'submitting' } }
        : state;
    case 'verdict-confirmed':
      return view.kind === 'submitting' &&
        findVerdict(caseData, action.verdictId)
        ? {
            ...state,
            myVerdictId: action.verdictId,
            view: { kind: 'striking' },
          }
        : state;
    case 'verdict-restored':
      return view.kind === 'submitting' &&
        findVerdict(caseData, action.verdictId)
        ? { ...state, myVerdictId: action.verdictId, view: { kind: 'results' } }
        : state;
    case 'verdict-failed':
      return view.kind === 'submitting'
        ? { ...state, view: { kind: 'deliberating', submissionFailed: true } }
        : state;
    case 'finish-strike':
      return view.kind === 'striking'
        ? { ...state, view: { kind: 'epilogue' } }
        : state;
    case 'show-results':
      return state.myVerdictId !== null &&
        (view.kind === 'epilogue' ||
          view.kind === 'opening' ||
          view.kind === 'overview' ||
          view.kind === 'testimony')
        ? { ...state, view: { kind: 'results' } }
        : state;
    case 'review-hearing':
      return view.kind === 'results' && state.myVerdictId !== null
        ? { ...state, view: { kind: 'opening' } }
        : state;
    case 'hear-testimony': {
      if (view.kind !== 'overview') {
        return state;
      }

      const testimony = caseData.testimonies.find(
        (entry) => entry.participantId === action.participantId
      );
      return testimony
        ? { ...state, view: { kind: 'testimony', testimony, lineIndex: 0 } }
        : state;
    }
    case 'continue': {
      if (view.kind !== 'testimony') {
        return state;
      }

      const nextLine = view.lineIndex + 1;
      if (nextLine < view.testimony.lines.length) {
        return { ...state, view: { ...view, lineIndex: nextLine } };
      }

      return {
        ...state,
        view: { kind: 'overview' },
        completedParticipantIds: new Set([
          ...state.completedParticipantIds,
          view.testimony.participantId,
        ]),
      };
    }
    default:
      return state;
  }
}

export function getHearingCameraPreset({
  view,
  inspection,
}: HearingState): CameraPreset {
  if (inspection) {
    return inspection.exhibit.cameraPreset;
  }

  switch (view.kind) {
    case 'opening':
      return 'wide';
    case 'overview':
    case 'deliberating':
    case 'submitting':
    case 'striking':
    case 'epilogue':
    case 'results':
      return 'judge';
    case 'testimony':
      return view.testimony.cameraPreset;
  }
}

export function findVerdict(caseData: Case, id: string | null) {
  return caseData.verdicts.find((verdict) => verdict.id === id);
}

export function canSubmitVerdict(caseData: Case, state: HearingState): boolean {
  return (
    state.view.kind === 'deliberating' &&
    state.myVerdictId === null &&
    !state.inspection &&
    state.exhibitReviewed &&
    getRemainingParticipants(caseData, state).length === 0 &&
    findVerdict(caseData, state.selectedVerdictId) !== undefined
  );
}

export function getRemainingParticipants(
  caseData: Case,
  state: HearingState
): Participant[] {
  return caseData.participants.filter(
    ({ id }) => !state.completedParticipantIds.has(id)
  );
}
