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
  | { kind: 'testimony'; testimony: Testimony; lineIndex: number };

export type HearingState = Readonly<{
  view: HearingView;
  completedParticipantIds: ReadonlySet<string>;
  inspection: Readonly<{ exhibit: Evidence; detailExpanded: boolean }> | null;
  exhibitReviewed: boolean;
}>;

export type HearingAction =
  | { type: 'begin-hearing' }
  | { type: 'hear-testimony'; participantId: string }
  | { type: 'continue' }
  | { type: 'inspect-evidence' }
  | { type: 'toggle-evidence-detail' }
  | { type: 'dismiss-evidence' }
  | { type: 'complete-evidence' };

export function createHearingState(): HearingState {
  return {
    view: { kind: 'opening' },
    completedParticipantIds: new Set(),
    inspection: null,
    exhibitReviewed: false,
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
      return view.kind !== 'opening' && exhibit
        ? { ...state, inspection: { exhibit, detailExpanded: false } }
        : state;
    }
    case 'begin-hearing':
      return view.kind === 'opening'
        ? { ...state, view: { kind: 'overview' } }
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
      return 'judge';
    case 'testimony':
      return view.testimony.cameraPreset;
  }
}

export function getRemainingParticipants(
  caseData: Case,
  state: HearingState
): Participant[] {
  return caseData.participants.filter(
    ({ id }) => !state.completedParticipantIds.has(id)
  );
}
