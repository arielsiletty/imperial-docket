import type { CourtroomPreset } from './scene/camera';
import { createCourtroom, type Courtroom } from './scene/courtroom';

function mountCameraPreview(courtroom: Courtroom, overlay: HTMLElement): void {
  const presets: readonly { id: CourtroomPreset; label: string }[] = [
    { id: 'wide', label: 'Wide' },
    { id: 'judge', label: 'Magistrate' },
    { id: 'general', label: 'General' },
    { id: 'prince', label: 'Prince' },
    { id: 'evidence', label: 'Evidence' },
  ];
  const controls = document.createElement('div');
  controls.className = 'camera-preview';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Camera presets');

  const buttons = presets.map(({ id, label }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(id === 'wide'));
    controls.append(button);
    return { id, button };
  });

  for (const { id, button } of buttons) {
    button.addEventListener('click', () => {
      courtroom.setCameraPreset(id);
      for (const other of buttons) {
        other.button.setAttribute(
          'aria-pressed',
          String(other.button === button)
        );
      }
    });
  }

  overlay.append(controls);
}

const canvas = document.querySelector('#bg');
const overlay = document.querySelector('#overlay');
const sceneStatus = document.querySelector('#scene-status');

if (
  canvas instanceof HTMLCanvasElement &&
  overlay instanceof HTMLElement &&
  sceneStatus instanceof HTMLElement
) {
  try {
    const courtroom = createCourtroom(canvas);

    if (import.meta.env.DEV) {
      mountCameraPreview(courtroom, overlay);
    }

    window.addEventListener('pagehide', (event) => {
      if (!event.persisted) {
        courtroom.dispose();
      }
    });
  } catch (error) {
    console.error('Could not load the courtroom.', error);
    sceneStatus.hidden = false;
  }
}
