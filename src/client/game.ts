import { getCase } from '../shared/cases/index.ts';
import { confirmPreviewVerdict } from './hearing/preview-verdict.ts';
import { mountHearing } from './hearing/view.ts';
import { createCourtroom, type Courtroom } from './scene/courtroom.ts';

const canvas = document.querySelector('#bg');
const caseTitle = document.querySelector('#case-title');
const panel = document.querySelector('#hearing-panel');
const sceneStatus = document.querySelector('#scene-status');
const caseData = getCase('generals-seal', 1);

if (!caseData) {
  if (sceneStatus instanceof HTMLElement) {
    sceneStatus.textContent = 'The hearing could not load.';
    sceneStatus.hidden = false;
  }
} else if (
  canvas instanceof HTMLCanvasElement &&
  caseTitle instanceof HTMLElement &&
  panel instanceof HTMLElement &&
  sceneStatus instanceof HTMLElement
) {
  let courtroom: Courtroom | undefined;
  try {
    const scene = createCourtroom(canvas);
    courtroom = scene;
    window.addEventListener('pagehide', (event) => {
      if (!event.persisted) {
        scene.dispose();
      }
    });
  } catch (error) {
    console.error('Could not load the courtroom.', error);
    canvas.closest('.court')?.classList.add('text-only');
    sceneStatus.hidden = false;
  }

  caseTitle.textContent = caseData.title;
  mountHearing(panel, caseData, {
    setCameraPreset: (preset, detailExpanded) =>
      courtroom?.setCameraPreset(preset, detailExpanded),
    confirmVerdict: import.meta.env.DEV ? confirmPreviewVerdict : undefined,
    playStrike: (onComplete) =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? undefined
        : courtroom?.playVerdictStrike(onComplete),
  });
}
