import type { CameraPreset, Case, Participant } from '../../shared/case.ts';
import { createEvidencePanel } from './evidence.ts';
import {
  advanceHearing,
  createHearingState,
  findVerdict,
  getHearingCameraPreset,
  getRemainingParticipants,
  type HearingAction,
} from './state.ts';
import { renderDeliberation, type ConfirmVerdict } from './verdict.ts';

const participantLabels = new Map([
  ['lin-wei', 'General Lin'],
  ['zhao-ren', 'Prince Zhao'],
]);

function getParticipantLabel(participant: Participant): string {
  return participantLabels.get(participant.id) ?? participant.name;
}

export function mountHearing(
  panel: HTMLElement,
  caseData: Case,
  {
    setCameraPreset,
    confirmVerdict,
    playStrike,
  }: {
    setCameraPreset: (preset: CameraPreset, detailExpanded: boolean) => void;
    confirmVerdict: ConfirmVerdict | undefined;
    playStrike: (onComplete: () => void) => (() => void) | undefined;
  }
): void {
  let state = createHearingState();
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
  inspect.textContent = 'Inspect the Letter';
  inspect.className = 'secondary-action';
  inspect.addEventListener('click', () =>
    dispatch({ type: 'inspect-evidence' })
  );
  panel.replaceChildren(heading, content, actions);

  function addButton(label: string, action: HearingAction): void {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => dispatch(action));
    actions.append(button);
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
          !!confirmVerdict,
          dispatch
        );
        addButton('Return to Hearing', { type: 'return-to-hearing' });
        break;
      case 'submitting': {
        heading.textContent = 'Confirming Ruling';
        const status = document.createElement('p');
        status.setAttribute('role', 'status');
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
        break;
      }
    }

    if (view.kind === 'overview' || view.kind === 'testimony') {
      actions.append(inspect);
      if (view.kind === 'overview') {
        addButton('Deliberate', { type: 'open-deliberation' });
      }
      if (state.exhibitReviewed) {
        const reviewed = document.createElement('span');
        reviewed.className = 'exhibit-reviewed';
        reviewed.textContent = 'Letter reviewed.';
        actions.append(reviewed);
      }
    }
  }

  async function submitVerdict(verdictId: string): Promise<void> {
    try {
      const confirmed = await confirmVerdict?.({
        caseId: caseData.id,
        caseVersion: caseData.version,
        verdictId,
      });
      if (confirmed && findVerdict(caseData, confirmed.myVerdictId)) {
        dispatch({
          type: 'verdict-confirmed',
          verdictId: confirmed.myVerdictId,
        });
        return;
      }
    } catch {
      // Keep the choice and let the player retry from deliberation.
    }
    dispatch({ type: 'verdict-failed' });
  }

  function dispatch(action: HearingAction): void {
    if (action.type === 'submit-verdict' && !confirmVerdict) {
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

    renderView();
    if (action.type === 'select-verdict') {
      content.querySelector<HTMLInputElement>('input:checked')?.focus();
    } else {
      heading.focus();
    }

    if (state.view.kind === 'submitting' && state.selectedVerdictId) {
      void submitVerdict(state.selectedVerdictId);
    }
    if (state.view.kind === 'striking') {
      stopStrike = playStrike(() => dispatch({ type: 'finish-strike' }));
      if (!stopStrike) {
        dispatch({ type: 'finish-strike' });
      }
    } else if (previous.view.kind === 'striking') {
      stopStrike?.();
      stopStrike = undefined;
    }
  }

  renderView();
}
