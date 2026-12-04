import type { CameraPreset } from '../../shared/case.ts';
import type { Courtroom } from './courtroom.ts';
import { createStrikeAudio } from './strike-audio.ts';

export function mountPresentation(
  canvas: HTMLCanvasElement,
  textToggle: HTMLButtonElement,
  muteToggle: HTMLButtonElement,
  status: HTMLElement
) {
  const view = canvas.parentElement;
  const court = view?.parentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const audio = createStrikeAudio();
  let courtroom: Courtroom | undefined;
  let preset: CameraPreset = 'wide';
  let detail = false;
  let textMode = false;
  let unavailable = false;
  let disposed = false;
  let finishStrike: (() => void) | undefined;

  function updateMode() {
    court?.classList.toggle('text-only', textMode);
    textToggle.setAttribute('aria-pressed', String(textMode));
  }

  function fallback() {
    if (unavailable || disposed) return;
    unavailable = true;
    textMode = true;
    updateMode();
    textToggle.setAttribute('aria-disabled', 'true');
    status.textContent =
      'The 3D courtroom is unavailable. Continue in Text Mode.';
    finishStrike?.();
    courtroom?.dispose();
    courtroom = undefined;
  }

  const sceneModule = import('./courtroom.ts').catch(() => {
    fallback();
    return undefined;
  });

  async function showCourtroom() {
    const scene = await sceneModule;
    if (!scene || disposed || textMode || unavailable) return;
    try {
      courtroom ??= scene.createCourtroom(canvas);
      courtroom.setCameraPreset(preset, detail);
    } catch {
      fallback();
    }
  }

  function toggleText() {
    if (unavailable) return;
    textMode = !textMode;
    updateMode();
    if (textMode) {
      finishStrike?.();
    } else {
      void showCourtroom();
    }
  }

  function toggleMute() {
    const muted = muteToggle.getAttribute('aria-pressed') !== 'true';
    muteToggle.setAttribute('aria-pressed', String(muted));
    audio.setMuted(muted);
  }

  function onMotionChange() {
    if (motion.matches) finishStrike?.();
  }

  canvas.addEventListener('webglcontextlost', fallback);
  textToggle.addEventListener('click', toggleText);
  muteToggle.addEventListener('click', toggleMute);
  motion.addEventListener('change', onMotionChange);
  void showCourtroom();

  return {
    setCameraPreset(next: CameraPreset, detailExpanded: boolean) {
      preset = next;
      detail = detailExpanded;
      if (textMode) return;
      try {
        courtroom?.setCameraPreset(preset, detail);
      } catch {
        fallback();
      }
    },
    prepareStrike: audio.prepare,
    playStrike(onComplete: () => void) {
      if (textMode || motion.matches || !courtroom) {
        audio.play();
        return undefined;
      }

      function complete() {
        finishStrike = undefined;
        onComplete();
      }

      const stop = courtroom.playVerdictStrike(complete, audio.play);
      finishStrike = complete;
      return () => {
        finishStrike = undefined;
        stop();
      };
    },
    dispose() {
      disposed = true;
      finishStrike = undefined;
      canvas.removeEventListener('webglcontextlost', fallback);
      textToggle.removeEventListener('click', toggleText);
      muteToggle.removeEventListener('click', toggleMute);
      motion.removeEventListener('change', onMotionChange);
      courtroom?.dispose();
      audio.dispose();
    },
  };
}
