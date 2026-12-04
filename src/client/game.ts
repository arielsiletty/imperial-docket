import type { CaseResponse } from '../shared/api.ts';
import {
  getVoteError,
  hearingApi,
  hearingRequest,
  logHearingFailure,
} from './hearing/api.ts';
import { mountHearing } from './hearing/view.ts';
import { mountPresentation } from './scene/presentation.ts';

const canvas = document.querySelector('#bg');
const caseTitle = document.querySelector('#case-title');
const panel = document.querySelector('#hearing-panel');
const sceneStatus = document.querySelector('#scene-status');
const hearingStatus = document.querySelector('#hearing-status');
const textToggle = document.querySelector('#text-mode');
const muteToggle = document.querySelector('#mute-strike');

if (
  canvas instanceof HTMLCanvasElement &&
  caseTitle instanceof HTMLElement &&
  panel instanceof HTMLElement &&
  sceneStatus instanceof HTMLElement &&
  hearingStatus instanceof HTMLElement &&
  textToggle instanceof HTMLButtonElement &&
  muteToggle instanceof HTMLButtonElement
) {
  const presentation = mountPresentation(
    canvas,
    textToggle,
    muteToggle,
    sceneStatus
  );
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) presentation.dispose();
  });
  void loadHearing(panel, caseTitle, hearingStatus, presentation);
}

async function loadHearing(
  panel: HTMLElement,
  caseTitle: HTMLElement,
  liveStatus: HTMLElement,
  presentation: ReturnType<typeof mountPresentation>,
  stale?: {
    previous: CaseResponse['case'];
    resume: (authenticated: boolean) => void;
  }
): Promise<void> {
  const status = document.createElement('p');
  status.textContent = 'Loading the hearing…';
  const restoreFocus = panel.contains(document.activeElement);
  panel.replaceChildren(status);
  if (restoreFocus) {
    status.tabIndex = -1;
    status.focus();
  }
  const announce = (message: string) => {
    liveStatus.textContent = message;
  };
  announce(status.textContent);

  try {
    const response = await hearingApi.case.get.query(
      undefined,
      hearingRequest()
    );
    if (
      stale &&
      response.myVerdictId === null &&
      stale.previous.id === response.case.id &&
      stale.previous.version === response.case.version
    ) {
      stale.resume(response.authenticated);
      return;
    }
    caseTitle.textContent = response.case.title;
    const locationLabel = document.querySelector('#case-location');
    if (locationLabel) {
      locationLabel.textContent =
        response.case.setting === 'moonbridge'
          ? 'Moonbridge Ferry · Night Session'
          : 'Yungai Palace · Imperial Court';
    }
    presentation.setSetting(response.case.setting ?? 'palace');
    mountHearing(panel, response, {
      ...presentation,
      announce,
      reloadCase: (resume) =>
        void loadHearing(panel, caseTitle, liveStatus, presentation, {
          previous: response.case,
          resume,
        }),
    });
    if (stale && response.myVerdictId === null) {
      status.textContent =
        'The case was updated. Review the hearing and confirm your ruling again.';
      panel.prepend(status);
      announce('The case was updated.');
    } else if (response.myVerdictId === null) {
      announce('The hearing is ready.');
    }
  } catch (error) {
    logHearingFailure('case-load', error);
    liveStatus.textContent = '';
    status.setAttribute('role', 'alert');
    status.textContent =
      getVoteError(error)?.code === 'CASE_UNAVAILABLE'
        ? 'This Reddit post does not have an available hearing.'
        : 'The hearing could not load. Try again.';
    const actions = document.createElement('div');
    actions.className = 'hearing-actions';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Retry Hearing';
    retry.addEventListener('click', () => {
      void loadHearing(panel, caseTitle, liveStatus, presentation, stale);
    });
    actions.append(retry);
    panel.append(actions);
    if (panel.contains(document.activeElement)) retry.focus();
  }
}
