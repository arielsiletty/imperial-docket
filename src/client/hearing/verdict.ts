import type { VerdictInput, VerdictResponse } from '../../shared/api.ts';
import type { Case } from '../../shared/case.ts';
import {
  canSubmitVerdict,
  findVerdict,
  getRemainingParticipants,
  type HearingAction,
  type HearingState,
} from './state.ts';

export type ConfirmVerdict = (
  request: VerdictInput
) => Promise<Pick<VerdictResponse, 'myVerdictId'>>;

export function renderDeliberation(
  content: HTMLElement,
  actions: HTMLElement,
  caseData: Case,
  state: HearingState,
  hasConfirmation: boolean,
  dispatch: (action: HearingAction) => void
): void {
  const choices = document.createElement('fieldset');
  choices.className = 'verdict-choices';
  const legend = document.createElement('legend');
  legend.textContent = 'Choose a ruling';
  choices.append(legend);

  for (const verdict of caseData.verdicts) {
    const choice = document.createElement('label');
    choice.className = 'verdict-choice';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'verdict';
    radio.value = verdict.id;
    radio.checked = state.selectedVerdictId === verdict.id;
    const title = document.createElement('strong');
    title.id = `verdict-label-${verdict.id}`;
    title.textContent = verdict.label;
    const consequence = document.createElement('span');
    consequence.id = `verdict-consequence-${verdict.id}`;
    consequence.textContent = verdict.description;
    radio.setAttribute('aria-labelledby', title.id);
    radio.setAttribute('aria-describedby', consequence.id);
    radio.addEventListener('change', () =>
      dispatch({ type: 'select-verdict', verdictId: verdict.id })
    );
    choice.append(radio, title, consequence);
    choices.append(choice);
  }
  content.append(choices);

  const remaining = getRemainingParticipants(caseData, state).map(
    ({ name }) => `hear ${name}`
  );
  if (!state.exhibitReviewed) {
    remaining.push('inspect the letter');
  }
  if (!findVerdict(caseData, state.selectedVerdictId)) {
    remaining.push('choose a ruling');
  }

  const status = document.createElement('p');
  status.id = 'ruling-status';
  if (state.view.kind === 'deliberating' && state.view.submissionFailed) {
    status.textContent = 'The ruling could not be confirmed. Try again.';
    status.setAttribute('role', 'alert');
  } else if (remaining.length > 0) {
    status.textContent = `Before striking the block, ${remaining.join(', ')}.`;
  } else {
    status.textContent = hasConfirmation
      ? 'Playtest ruling. This choice stays in this session.'
      : 'Ruling confirmation is unavailable in this build.';
  }
  content.append(status);

  const submit = document.createElement('button');
  submit.type = 'button';
  submit.textContent = 'Strike the Block';
  submit.disabled = !hasConfirmation || !canSubmitVerdict(caseData, state);
  submit.setAttribute('aria-describedby', status.id);
  submit.addEventListener('click', () => dispatch({ type: 'submit-verdict' }));
  actions.append(submit);
}
