import type { CameraPreset, HearingSetting } from '../../shared/case.ts';
import { logHearingFailure } from '../hearing/api.ts';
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
  let setting: HearingSetting | undefined;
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

  function releaseCourtroom(replaceCanvas: boolean) {
    canvas.removeEventListener('webglcontextlost', onContextLost);
    courtroom?.dispose();
    courtroom = undefined;
    if (replaceCanvas) {
      const replacement = document.createElement('canvas');
      replacement.id = canvas.id;
      replacement.setAttribute('aria-hidden', 'true');
      canvas.replaceWith(replacement);
      canvas = replacement;
      canvas.addEventListener('webglcontextlost', onContextLost);
    }
  }

  function fallback(error?: unknown) {
    if (unavailable || disposed) return;
    logHearingFailure('graphics', error);
    unavailable = true;
    textMode = true;
    updateMode();
    textToggle.setAttribute('aria-disabled', 'true');
    status.textContent =
      'The 3D scene is unavailable. You can still complete the hearing.';
    finishStrike?.();
    releaseCourtroom(false);
  }

  function onContextLost() {
    fallback();
  }

  async function showCourtroom() {
    if (!setting || textMode || unavailable || disposed) return;
    try {
      const scene = await import('./courtroom.ts');
      if (!setting || disposed || textMode || unavailable) return;
      courtroom ??= scene.createCourtroom(canvas, fallback, setting);
      courtroom.setCameraPreset(preset, detail);
    } catch (error) {
      fallback(error);
    }
  }

  function toggleText() {
    if (unavailable) return;
    textMode = !textMode;
    updateMode();
    if (textMode) {
      finishStrike?.();
      releaseCourtroom(true);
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

  function onVisibilityChange() {
    if (document.hidden) finishStrike?.();
  }

  canvas.addEventListener('webglcontextlost', onContextLost);
  document.addEventListener('visibilitychange', onVisibilityChange);
  textToggle.addEventListener('click', toggleText);
  muteToggle.addEventListener('click', toggleMute);
  motion.addEventListener('change', onMotionChange);
  return {
    setSetting(next: HearingSetting) {
      if (setting === next) return;
      if (courtroom) releaseCourtroom(true);
      setting = next;
      void showCourtroom();
    },
    setCameraPreset(next: CameraPreset, detailExpanded: boolean) {
      preset = next;
      detail = detailExpanded;
      if (textMode) return;
      try {
        courtroom?.setCameraPreset(preset, detail);
      } catch (error) {
        fallback(error);
      }
    },
    prepareStrike: audio.prepare,
    playStrike(onComplete: () => void) {
      if (textMode || motion.matches || !courtroom || document.hidden) {
        if (!document.hidden) audio.play();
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
      document.removeEventListener('visibilitychange', onVisibilityChange);
      textToggle.removeEventListener('click', toggleText);
      muteToggle.removeEventListener('click', toggleMute);
      motion.removeEventListener('change', onMotionChange);
      releaseCourtroom(false);
      audio.dispose();
    },
  };
}
