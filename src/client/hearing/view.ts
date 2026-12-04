import { navigateTo } from '@devvit/web/client';
import type { CaseResponse } from '../../shared/api.ts';
import type { CameraPreset, Participant } from '../../shared/case.ts';
import {
  getVoteError,
  hearingApi,
  hearingRequest,
  logHearingFailure,
} from './api.ts';
import { createEvidencePanel } from './evidence.ts';
import { renderResults, type ResultsStatus } from './results.ts';
import {
  advanceHearing,
  createHearingState,
  findVerdict,
  getHearingCameraPreset,
  getRemainingParticipants,
  type HearingAction,
} from './state.ts';
import { renderDeliberation } from './verdict.ts';

const participantLabels = new Map([
  ['lin-wei', 'General Lin'],
  ['zhao-ren', 'Prince Zhao'],
]);

function getParticipantLabel(participant: Participant): string {
  return (
    participant.shortName ??
    participantLabels.get(participant.id) ??
    participant.name
  );
}

export function mountHearing(
  panel: HTMLElement,
  { case: caseData, authenticated, myVerdictId, postUrl }: CaseResponse,
  {
    setCameraPreset,
    prepareStrike,
    playStrike,
    announce,
    reloadCase,
  }: {
    setCameraPreset: (preset: CameraPreset, detailExpanded: boolean) => void;
    prepareStrike: () => void;
    playStrike: (onComplete: () => void) => (() => void) | undefined;
    announce: (message: string) => void;
    reloadCase: (resume: (authenticated: boolean) => void) => void;
  }
): void {
  let state = createHearingState(myVerdictId);
  let canVote = authenticated;
  let results: ResultsStatus = { kind: 'loading' };
  let resultsInFlight = false;
  let stopStrike: (() => void) | undefined;
  let evidencePanel: ReturnType<typeof createEvidencePanel> | undefined;
  const heading = document.createElement('h2');
  heading.tabIndex = -1;
  const content = document.createElement('div');
  content.className = 'hearing-content';
  const dialogue = document.createElement('p');
  dialogue.className = 'dialogue-line';
  dialogue.setAttribute('aria-live', 'polite');
  const actions = document.createElement('div');
  actions.className = 'hearing-actions';
  const inspect = document.createElement('button');
  inspect.type = 'button';
  inspect.textContent =
    caseData.evidence[0]?.inspectLabel ?? 'Inspect the Letter';
  inspect.className = 'secondary-action';
  inspect.addEventListener('click', () =>
    dispatch({ type: 'inspect-evidence' })
  );
  const retryResults = document.createElement('button');
  retryResults.type = 'button';
  retryResults.textContent = 'Retry Results';
  retryResults.addEventListener('click', () => {
    heading.focus();
    void loadResults();
  });
  const focusOnMount = panel.contains(document.activeElement);
  panel.replaceChildren(heading, content, actions);

  function addControl(label: string, handler: () => void): void {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', handler);
    actions.append(button);
  }

  function addButton(label: string, action: HearingAction): void {
    addControl(label, () => dispatch(action));
  }

  function renderView(): void {
    content.replaceChildren();
    actions.replaceChildren();

    const { view } = state;
    switch (view.kind) {
      case 'opening':
        heading.textContent = 'Clerk of the Court';
        for (const line of caseData.introLines) {
          const paragraph = document.createElement('p');
          paragraph.textContent = line;
          content.append(paragraph);
        }
        addButton('Begin Hearing', { type: 'begin-hearing' });
        break;
      case 'overview': {
        heading.textContent = 'Testimonies';
        const remaining = getRemainingParticipants(caseData, state);
        const progress = document.createElement('p');
        progress.className = 'testimony-progress';
        progress.textContent =
          remaining.length > 0
            ? `Still to hear: ${remaining.map(getParticipantLabel).join(' and ')}.`
            : 'Both testimonies reviewed.';
        content.append(progress);

        for (const participant of caseData.participants) {
          const reviewed = state.completedParticipantIds.has(participant.id);
          const label = getParticipantLabel(participant);
          addButton(`${reviewed ? 'Replay' : 'Hear'} ${label}`, {
            type: 'hear-testimony',
            participantId: participant.id,
          });
        }
        break;
      }
      case 'testimony':
        heading.textContent =
          caseData.participants.find(
            ({ id }) => id === view.testimony.participantId
          )?.name ?? '';
        dialogue.textContent = view.testimony.lines[view.lineIndex] ?? '';
        content.append(dialogue);
        addButton('Continue', { type: 'continue' });
        break;
      case 'deliberating':
        heading.textContent = 'Deliberation';
        renderDeliberation(
          content,
          actions,
          caseData,
          state,
          canVote,
          dispatch
        );
        addButton('Return to Hearing', { type: 'return-to-hearing' });
        break;
      case 'submitting': {
        heading.textContent = 'Confirming Ruling';
        const status = document.createElement('p');
        status.textContent = 'The clerk is recording your ruling.';
        content.append(status);
        const submit = document.createElement('button');
        submit.type = 'button';
        submit.disabled = true;
        submit.textContent = 'Strike the Block';
        actions.append(submit);
        break;
      }
      case 'striking': {
        heading.textContent = 'Ruling Confirmed';
        const cue = document.createElement('p');
        cue.textContent = 'The magistrate strikes the block.';
        content.append(cue);
        addButton('Skip to Epilogue', { type: 'finish-strike' });
        break;
      }
      case 'epilogue': {
        const verdict = findVerdict(caseData, state.myVerdictId);
        heading.textContent = verdict?.label ?? 'Epilogue';
        const epilogue = document.createElement('p');
        epilogue.textContent = verdict?.epilogue ?? '';
        content.append(epilogue);
        addButton('View Results', { type: 'show-results' });
        break;
      }
      case 'results': {
        heading.textContent = 'Community Results';
        addButton('Review Hearing', { type: 'review-hearing' });
        addControl('Discuss on Reddit', () => navigateTo(postUrl));
        updateResults();
        break;
      }
    }

    if (view.kind === 'overview' || view.kind === 'testimony') {
      actions.append(inspect);
      if (view.kind === 'overview' && state.myVerdictId === null) {
        addButton('Deliberate', { type: 'open-deliberation' });
      }
      if (state.exhibitReviewed) {
        const reviewed = document.createElement('span');
        reviewed.className = 'exhibit-reviewed';
        reviewed.textContent = 'Exhibit reviewed.';
        actions.append(reviewed);
      }
    }
    if (
      state.myVerdictId !== null &&
      (view.kind === 'opening' ||
        view.kind === 'overview' ||
        view.kind === 'testimony')
    ) {
      addButton('Back to Results', { type: 'show-results' });
    }
  }

  function updateResults() {
    const verdict = findVerdict(caseData, state.myVerdictId);
    if (!verdict) return;
    content.replaceChildren();
    renderResults(content, caseData, verdict, results);
    if (results.kind === 'failed') actions.prepend(retryResults);
    else retryResults.remove();
  }

  async function loadResults(): Promise<void> {
    if (resultsInFlight || results.kind === 'ready') {
      return;
    }

    resultsInFlight = true;
    if (results.kind === 'failed') {
      results = { kind: 'loading' };
      updateResults();
    }
    announce('Loading community results.');
    try {
      const data = await hearingApi.results.get.query(
        undefined,
        hearingRequest()
      );
      if (data.myVerdictId !== state.myVerdictId) {
        throw new Error('Results do not match the recorded ruling.');
      }
      results = { kind: 'ready', data };
    } catch (error) {
      logHearingFailure('results-load', error);
      results = { kind: 'failed' };
    } finally {
      resultsInFlight = false;
    }

    if (state.view.kind === 'results') {
      updateResults();
      announce(
        results.kind === 'ready'
          ? 'Community results are ready.'
          : 'Community results could not load. Your ruling is on record.'
      );
    }
  }

  async function submitVerdict(verdictId: string): Promise<void> {
    try {
      const confirmed = await hearingApi.verdict.submit.mutate(
        { caseId: caseData.id, caseVersion: caseData.version, verdictId },
        hearingRequest()
      );
      if (findVerdict(caseData, confirmed.myVerdictId)) {
        dispatch({
          type: 'verdict-confirmed',
          verdictId: confirmed.myVerdictId,
        });
        return;
      }
      throw new Error('The server returned an unknown ruling.');
    } catch (error) {
      logHearingFailure('vote-submit', error);
      const details = getVoteError(error);
      if (
        details?.code === 'VOTE_CONFLICT' &&
        findVerdict(caseData, details.myVerdictId)
      ) {
        dispatch({ type: 'verdict-restored', verdictId: details.myVerdictId });
        return;
      }
      if (details?.code === 'STALE_VERSION') {
        reloadCase((authenticated) => {
          canVote = authenticated;
          panel.replaceChildren(heading, content, actions);
          heading.focus();
          dispatch({ type: 'verdict-failed' });
        });
        return;
      }
      if (details?.code === 'SIGN_IN_REQUIRED') {
        canVote = false;
      }
    }
    dispatch({ type: 'verdict-failed' });
  }

  function dispatch(action: HearingAction): void {
    if (action.type === 'submit-verdict' && !canVote) {
      return;
    }
    const previous = state;
    state = advanceHearing(caseData, state, action);
    if (state === previous) {
      return;
    }

    const previousPreset = getHearingCameraPreset(previous);
    const nextPreset = getHearingCameraPreset(state);
    const detailExpanded = state.inspection?.detailExpanded ?? false;
    if (
      previousPreset !== nextPreset ||
      detailExpanded !== (previous.inspection?.detailExpanded ?? false)
    ) {
      setCameraPreset(nextPreset, detailExpanded);
    }

    if (state.inspection) {
      if (!evidencePanel) {
        evidencePanel = createEvidencePanel(state.inspection.exhibit, dispatch);
        panel.replaceChildren(evidencePanel.element);
        evidencePanel.heading.focus();
      }
      evidencePanel.setDetailExpanded(detailExpanded);
      return;
    }

    if (evidencePanel) {
      evidencePanel = undefined;
      panel.replaceChildren(heading, content, actions);
      renderView();
      inspect.focus();
      return;
    }

    if (previous.view.kind === 'testimony' && state.view.kind === 'testimony') {
      dialogue.textContent =
        state.view.testimony.lines[state.view.lineIndex] ?? '';
      return;
    }

    if (state.view.kind === 'striking') {
      stopStrike = playStrike(() => dispatch({ type: 'finish-strike' }));
      if (!stopStrike) {
        dispatch({ type: 'finish-strike' });
        return;
      }
    } else if (previous.view.kind === 'striking') {
      stopStrike?.();
      stopStrike = undefined;
    }

    const focusInHearing = panel.contains(document.activeElement);
    renderView();
    if (action.type === 'select-verdict') {
      content.querySelector<HTMLInputElement>('input:checked')?.focus();
    } else if (focusInHearing) {
      heading.focus();
    }

    if (state.view.kind === 'submitting' && state.selectedVerdictId) {
      announce('The clerk is recording your ruling.');
      prepareStrike();
      void submitVerdict(state.selectedVerdictId);
    }
    if (action.type === 'verdict-failed') {
      announce(
        canVote
          ? 'The ruling could not be confirmed. Try again.'
          : 'Sign in to cast your ruling.'
      );
    }
    if (state.view.kind === 'epilogue') announce('Your ruling is on record.');
    if (state.view.kind === 'results') {
      void loadResults();
    }
  }

  setCameraPreset(getHearingCameraPreset(state), false);
  renderView();
  if (focusOnMount) heading.focus();
  if (state.view.kind === 'results') {
    void loadResults();
  }
}
