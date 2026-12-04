import { MathUtils, type PerspectiveCamera } from 'three';

type Coordinates = readonly [number, number, number];

type Shot = {
  position: Coordinates;
  target: Coordinates;
  fov: number;
  minimumAspect: number;
};

const shots = {
  wide: {
    position: [4, 3, 6],
    target: [0, 1, -0.7],
    fov: 48,
    minimumAspect: 1.15,
  },
  judge: {
    position: [0, 1.25, -0.6],
    target: [0, 1.65, -3],
    fov: 39,
    minimumAspect: 0.85,
  },
  general: {
    position: [-0.2, 1.6, -0.6],
    target: [-1.7, 1.55, 1.5],
    fov: 40,
    minimumAspect: 0.85,
  },
  prince: {
    position: [0.2, 1.6, -0.6],
    target: [1.7, 1.55, 1.5],
    fov: 40,
    minimumAspect: 0.85,
  },
  evidence: {
    position: [0, 2.35, -1.9],
    target: [0, 0.95, -2.2],
    fov: 34,
    minimumAspect: 1.1,
  },
} satisfies Record<string, Shot>;

export type CourtroomPreset = keyof typeof shots;

export function applyCourtroomPreset(
  camera: PerspectiveCamera,
  preset: CourtroomPreset
): void {
  const shot = shots[preset];
  // Widen vertical framing on narrow viewports to retain the subject's width.
  const aspectScale = Math.max(1, shot.minimumAspect / camera.aspect);
  const halfFov = MathUtils.degToRad(shot.fov / 2);

  camera.fov = MathUtils.radToDeg(
    2 * Math.atan(Math.tan(halfFov) * aspectScale)
  );
  camera.position.set(...shot.position);
  camera.lookAt(...shot.target);
  camera.updateProjectionMatrix();
  // Keep the focal point above the dialogue overlay inside the full viewport.
  camera.projectionMatrix.elements[9] = -0.26;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
