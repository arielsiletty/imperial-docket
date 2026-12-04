import type { CameraPreset, Case, Participant } from '../../shared/case.ts';
import {
  advanceHearing,
  createHearingState,
  getHearingCameraPreset,
  getRemainingParticipants,
  type HearingAction,
} from './state.ts';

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
  setCameraPreset: (preset: CameraPreset) => void
): void {
  let state = createHearingState();
  const heading = document.createElement('h2');
  heading.tabIndex = -1;
  const content = document.createElement('div');
  content.className = 'hearing-content';
  const dialogue = document.createElement('p');
  dialogue.className = 'dialogue-line';
  dialogue.setAttribute('aria-live', 'polite');
  const actions = document.createElement('div');
  actions.className = 'hearing-actions';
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
    }
  }

  function dispatch(action: HearingAction): void {
    const previous = state;
    state = advanceHearing(caseData, state, action);
    if (state === previous) {
      return;
    }

    const previousPreset = getHearingCameraPreset(previous.view);
    const nextPreset = getHearingCameraPreset(state.view);
    if (previousPreset !== nextPreset) {
      setCameraPreset(nextPreset);
    }

    if (previous.view.kind === 'testimony' && state.view.kind === 'testimony') {
      dialogue.textContent =
        state.view.testimony.lines[state.view.lineIndex] ?? '';
      return;
    }

    renderView();
    heading.focus();
  }

  renderView();
}
