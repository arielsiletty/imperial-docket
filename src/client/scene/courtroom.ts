import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import type { HearingSetting } from '../../shared/case.ts';
import { buildCourtArchitecture, buildEvidence } from './architecture';
import { createArtKit } from './art';
import { applyCourtroomPreset, type CourtroomPreset } from './camera';
import { buildFigure } from './figures';
import { buildMoonbridge, buildRibbons } from './moonbridge.ts';

export type Courtroom = {
  setCameraPreset: (preset: CourtroomPreset, evidenceDetail?: boolean) => void;
  playVerdictStrike: (
    onComplete: () => void,
    onImpact?: () => void
  ) => () => void;
  dispose: () => void;
};

const strikeDuration = 440;
const impactProgress = 0.68;

export function createCourtroom(
  canvas: HTMLCanvasElement,
  onFailure: (error: unknown) => void,
  setting: HearingSetting
): Courtroom {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  const camera = new PerspectiveCamera(48, 1, 0.05, 40);
  const scene = new Scene();
  const atFerry = setting === 'moonbridge';
  scene.background = new Color(atFerry ? 0x283654 : 0x636d60);
  const art = createArtKit();

  const judge = buildFigure(art, 'judge', [0, 0.22, -3.11], 0);
  const general = buildFigure(
    art,
    atFerry ? 'boatwright' : 'general',
    [-1.7, 0, 1.5],
    Math.PI * 0.82
  );
  const prince = buildFigure(
    art,
    atFerry ? 'keeper' : 'prince',
    [1.7, 0, 1.5],
    -Math.PI * 0.82
  );
  const shadows = new Group();
  art.ellipsoid(
    shadows,
    art.materials.shadow,
    [0, 0.251, -3.11],
    [0.93, 0.006, 0.61]
  );
  for (const x of [-1.7, 1.7]) {
    art.ellipsoid(
      shadows,
      art.materials.shadow,
      [x, 0.04, 1.51],
      [0.81, 0.008, 0.61]
    );
  }
  art.ellipsoid(
    shadows,
    art.materials.shadow,
    [0, 0.236, -2.32],
    [1.78, 0.006, 0.58]
  );

  const mallet = new Group();
  mallet.visible = false;
  art.cylinder(
    mallet,
    art.materials.lacquer,
    [0, 0, 0],
    [0.109, 0.186, 0.109]
  ).rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    art.cylinder(
      mallet,
      art.materials.gold,
      [side * 0.083, 0, 0],
      [0.113, 0.018, 0.113]
    ).rotation.z = Math.PI / 2;
  }
  art
    .cylinder(
      mallet,
      art.materials.darkTimber,
      [-0.035, 0.018, -0.179],
      [0.036, 0.36, 0.036]
    )
    .rotation.set(Math.PI / 2, 0, 0.19);

  const fill = new HemisphereLight(
    atFerry ? 0xa4c5ff : 0xffe7cb,
    0x675446,
    2.0
  );
  const key = new DirectionalLight(0xffd7ad, 2.25);
  key.position.set(-3, 6, 3);
  const bounce = new DirectionalLight(0xb0d4d5, 0.85);
  bounce.position.set(3, 2, -4);
  scene.add(
    atFerry ? buildMoonbridge(art) : buildCourtArchitecture(art),
    atFerry ? buildRibbons(art) : buildEvidence(art),
    shadows,
    judge.figure,
    general.figure,
    prince.figure,
    mallet,
    fill,
    key,
    bounce
  );

  let preset: CourtroomPreset = 'wide';
  let evidenceDetail = false;
  let strikeFrame: number | null = null;
  let strikeZoom = 1;
  let disposed = false;

  function draw() {
    if (disposed || document.hidden) return;
    camera.zoom = preset === 'evidence' && evidenceDetail ? 1.28 : strikeZoom;
    applyCourtroomPreset(camera, preset);
    try {
      renderer.render(scene, camera);
    } catch (error) {
      onFailure(error);
    }
  }

  function resize() {
    if (disposed || document.hidden) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    try {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      if (renderer.getPixelRatio() !== pixelRatio)
        renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      draw();
    } catch (error) {
      onFailure(error);
    }
  }
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(canvas);
  document.addEventListener('visibilitychange', resize);

  function stopStrike() {
    if (strikeFrame === null) return;
    cancelAnimationFrame(strikeFrame);
    strikeFrame = null;
    strikeZoom = 1;
    mallet.visible = false;
    judge.setSpeaking(preset === 'judge');
    draw();
  }

  return {
    setCameraPreset(next, detailExpanded = false) {
      if (next !== 'judge') stopStrike();
      preset = next;
      evidenceDetail = detailExpanded;
      judge.setSpeaking(next === 'judge');
      general.setSpeaking(next === 'general');
      prince.setSpeaking(next === 'prince');
      draw();
    },
    playVerdictStrike(onComplete, onImpact) {
      stopStrike();
      const startedAt = performance.now();
      let impacted = false;
      function animate(now: number) {
        const progress = Math.min((now - startedAt) / strikeDuration, 1);
        if (!impacted && progress >= impactProgress) {
          impacted = true;
          onImpact?.();
        }
        if (progress === 1) {
          stopStrike();
          onComplete();
          return;
        }

        const downward = Math.min(progress / impactProgress, 1) ** 2;
        const rebound = Math.max(0, progress - impactProgress);
        judge.setStrike(downward);
        mallet.visible = true;
        mallet.position.set(
          0.36 + 0.09 * downward,
          1.49 - 0.36 * downward + rebound * 0.18,
          -2.7 + 0.27 * downward
        );
        mallet.rotation.x = (1 - downward) * -0.72;
        strikeZoom = 1 + 0.12 * progress;
        draw();
        if (strikeFrame !== null) strikeFrame = requestAnimationFrame(animate);
      }
      strikeFrame = requestAnimationFrame(animate);
      return stopStrike;
    },
    dispose() {
      disposed = true;
      stopStrike();
      sizeObserver.disconnect();
      document.removeEventListener('visibilitychange', resize);
      scene.traverse((node) => {
        if (node instanceof InstancedMesh) node.dispose();
      });
      art.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
