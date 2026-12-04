import type { Evidence } from '../../shared/case.ts';
import type { HearingAction } from './state.ts';

type EvidenceAction = Extract<
  HearingAction,
  { type: 'toggle-evidence-detail' | 'complete-evidence' | 'dismiss-evidence' }
>;

export function createEvidencePanel(
  exhibit: Evidence,
  dispatch: (action: EvidenceAction) => void
) {
  const element = document.createElement('section');
  element.className = 'evidence-panel';
  element.setAttribute('aria-labelledby', 'exhibit-title');

  const heading = document.createElement('h2');
  heading.id = 'exhibit-title';
  heading.tabIndex = -1;
  heading.textContent = exhibit.title;

  const content = document.createElement('div');
  content.className = 'hearing-content';
  const description = document.createElement('p');
  description.textContent = exhibit.description;
  const detail = document.createElement('p');
  detail.id = 'exhibit-detail';
  detail.hidden = true;
  detail.textContent = exhibit.detailText;

  const detailActions = document.createElement('div');
  detailActions.className = 'hearing-actions';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.textContent = exhibit.detailLabel ?? 'Wax Impression';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', detail.id);
  toggle.addEventListener('click', () =>
    dispatch({ type: 'toggle-evidence-detail' })
  );
  detailActions.append(toggle);
  content.append(description, detailActions, detail);

  const actions = document.createElement('div');
  actions.className = 'hearing-actions';
  const done = document.createElement('button');
  done.type = 'button';
  done.textContent = 'Done Inspecting';
  done.addEventListener('click', () => dispatch({ type: 'complete-evidence' }));
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'secondary-action';
  close.textContent = 'Close Exhibit';
  close.addEventListener('click', () => dispatch({ type: 'dismiss-evidence' }));
  actions.append(done, close);

  element.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault();
      event.stopPropagation();
      dispatch({ type: 'dismiss-evidence' });
    }
  });
  element.append(heading, content, actions);

  return {
    element,
    heading,
    setDetailExpanded(expanded: boolean) {
      toggle.setAttribute('aria-expanded', String(expanded));
      detail.hidden = !expanded;
    },
  };
}
