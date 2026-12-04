import { getVoteError, hearingApi } from './hearing/api.ts';
import { mountHearing } from './hearing/view.ts';
import { createCourtroom, type Courtroom } from './scene/courtroom.ts';
import { createStrikeAudio } from './scene/strike-audio.ts';

const canvas = document.querySelector('#bg');
const caseTitle = document.querySelector('#case-title');
const panel = document.querySelector('#hearing-panel');
const sceneStatus = document.querySelector('#scene-status');
const muteStrike = document.querySelector('#mute-strike');
const strikeAudio = createStrikeAudio();

if (muteStrike instanceof HTMLButtonElement) {
  muteStrike.addEventListener('click', () => {
    const muted = muteStrike.getAttribute('aria-pressed') !== 'true';
    muteStrike.setAttribute('aria-pressed', String(muted));
    strikeAudio.setMuted(muted);
  });
}

if (
  canvas instanceof HTMLCanvasElement &&
  caseTitle instanceof HTMLElement &&
  panel instanceof HTMLElement &&
  sceneStatus instanceof HTMLElement
) {
  let courtroom: Courtroom | undefined;
  try {
    const scene = createCourtroom(canvas);
    courtroom = scene;
  } catch (error) {
    console.error('Could not load the courtroom.', error);
    canvas.closest('.court')?.classList.add('text-only');
    sceneStatus.hidden = false;
  }

  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) {
      courtroom?.dispose();
      strikeAudio.dispose();
    }
  });
  void loadHearing(panel, caseTitle, courtroom);
}

async function loadHearing(
  panel: HTMLElement,
  caseTitle: HTMLElement,
  courtroom?: Courtroom,
  versionChanged = false
): Promise<void> {
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Loading the hearing…';
  panel.replaceChildren(status);

  try {
    const response = await hearingApi.case.get.query();
    caseTitle.textContent = response.case.title;
    mountHearing(panel, response, {
      setCameraPreset: (preset, detailExpanded) =>
        courtroom?.setCameraPreset(preset, detailExpanded),
      prepareStrike: strikeAudio.prepare,
      playStrike: (onComplete) => {
        if (
          courtroom &&
          !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return courtroom.playVerdictStrike(onComplete, strikeAudio.play);
        }
        strikeAudio.play();
        return undefined;
      },
      reloadCase: () => void loadHearing(panel, caseTitle, courtroom, true),
    });
    if (versionChanged && response.myVerdictId === null) {
      status.textContent =
        'The case was updated. Review the hearing and confirm your ruling again.';
      panel.prepend(status);
    }
  } catch (error) {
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
      void loadHearing(panel, caseTitle, courtroom, versionChanged);
    });
    actions.append(retry);
    panel.append(actions);
  }
}
