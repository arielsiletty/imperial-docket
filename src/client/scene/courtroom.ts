import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
  type BufferGeometry,
} from 'three';
import { applyCourtroomPreset, type CourtroomPreset } from './camera';

type Dimensions = readonly [number, number, number];

export type Courtroom = {
  setCameraPreset: (preset: CourtroomPreset, evidenceDetail?: boolean) => void;
  playVerdictStrike: (onComplete: () => void) => () => void;
  dispose: () => void;
};

function buildGreybox() {
  const scene = new Scene();
  scene.background = new Color(0x262d34);
  const box = new BoxGeometry();
  const post = new CylinderGeometry(0.5, 0.5, 1, 12);
  const robe = new CylinderGeometry(0.39, 0.5, 1, 8);
  const head = new SphereGeometry(0.5, 12, 8);
  const brokenRim = new TorusGeometry(0.036, 0.003, 6, 32, Math.PI * 1.82);
  const intactRim = new TorusGeometry(0.043, 0.003, 6, 32);

  const materials = {
    stone: new MeshLambertMaterial({ color: 0x58616a }),
    step: new MeshLambertMaterial({ color: 0x747476 }),
    timber: new MeshLambertMaterial({ color: 0x3e4247 }),
    wall: new MeshLambertMaterial({ color: 0x384047 }),
    panel: new MeshLambertMaterial({ color: 0x616a72 }),
    aisle: new MeshLambertMaterial({ color: 0x444c56 }),
    parchment: new MeshLambertMaterial({ color: 0xd8c7a4 }),
    paperFold: new MeshLambertMaterial({ color: 0xb8a27c }),
    wax: new MeshLambertMaterial({ color: 0x9a4f46 }),
    waxRim: new MeshLambertMaterial({ color: 0xe2a38d }),
    skin: new MeshLambertMaterial({ color: 0xa89b8e }),
    judge: new MeshLambertMaterial({ color: 0x35393e }),
    general: new MeshLambertMaterial({ color: 0x596f81 }),
    prince: new MeshLambertMaterial({ color: 0x878075 }),
  };

  function place(
    parent: Scene | Group,
    geometry: BufferGeometry,
    material: MeshLambertMaterial,
    position: Dimensions,
    size: Dimensions
  ): Mesh {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...size);
    parent.add(mesh);
    return mesh;
  }

  function block(
    material: MeshLambertMaterial,
    position: Dimensions,
    size: Dimensions
  ): Mesh {
    return place(scene, box, material, position, size);
  }

  block(materials.stone, [0, -0.11, 0], [8.8, 0.22, 10.7]);
  block(materials.aisle, [0, 0.006, 1.18], [1.25, 0.012, 7.3]);
  block(materials.wall, [0, 1.48, -4.63], [7.7, 2.96, 0.18]);
  block(materials.panel, [0, 1.68, -4.51], [1.84, 2.43, 0.1]);
  block(materials.timber, [0, 2.92, -4.46], [7.75, 0.2, 0.32]);

  for (const side of [-1, 1]) {
    block(materials.panel, [side * 2.47, 1.85, -4.51], [1.65, 1.45, 0.11]);
    for (const offset of [-0.56, 0, 0.56]) {
      block(
        materials.wall,
        [side * 2.47 + offset, 1.85, -4.43],
        [0.055, 1.45, 0.06]
      );
    }
    block(materials.wall, [side * 2.47, 1.85, -4.43], [1.65, 0.06, 0.06]);

    for (const depth of [-4.24, -0.62, 2.55]) {
      place(
        scene,
        post,
        materials.timber,
        [side * 3.48, 1.53, depth],
        [0.34, 3.06, 0.34]
      );
      block(materials.step, [side * 3.48, 0.085, depth], [0.48, 0.17, 0.48]);
    }
    block(materials.timber, [side * 4.18, 1.62, 4.9], [0.28, 3.24, 0.34]);
    block(materials.step, [side * 4.18, 0.075, 4.9], [0.42, 0.15, 0.48]);
  }
  block(materials.timber, [0, 3.26, 4.9], [8.64, 0.16, 0.34]);
  block(materials.step, [0, 0.04, 4.93], [8.08, 0.08, 0.55]);

  block(materials.step, [0, 0.11, -3.02], [3.3, 0.22, 2.2]);
  block(materials.stone, [0, 0.06, -1.78], [2.48, 0.12, 0.32]);
  block(materials.timber, [0, 0.55, -2.3], [1.65, 0.66, 0.55]);
  block(materials.step, [0, 0.91, -2.26], [1.82, 0.1, 0.68]);
  block(materials.panel, [0, 0.57, -2.02], [1.4, 0.37, 0.05]);

  const letter = new Group();
  letter.position.set(-0.158, 0.97, -2.2);
  letter.rotation.y = -0.16;
  scene.add(letter);

  place(letter, box, materials.parchment, [0, 0, 0], [0.36, 0.02, 0.28]);
  place(
    letter,
    box,
    materials.paperFold,
    [0, 0.011, -0.11],
    [0.35, 0.006, 0.058]
  );
  place(
    letter,
    post,
    materials.wax,
    [-0.082, 0.02, -0.035],
    [0.086, 0.018, 0.086]
  );
  const waxRim = place(
    letter,
    brokenRim,
    materials.waxRim,
    [-0.082, 0.03, -0.035],
    [1, 1, 1]
  );
  waxRim.rotation.set(-Math.PI / 2, 0, -0.48);
  for (const offset of [0.024, 0.075]) {
    place(
      letter,
      box,
      materials.aisle,
      [0.048, 0.012, offset],
      [0.13, 0.004, 0.007]
    );
  }
  place(
    scene,
    post,
    materials.timber,
    [0.19, 0.996, -2.22],
    [0.11, 0.072, 0.11]
  );
  place(
    scene,
    post,
    materials.step,
    [0.19, 1.045, -2.22],
    [0.118, 0.045, 0.118]
  );
  place(
    scene,
    intactRim,
    materials.parchment,
    [0.19, 1.069, -2.22],
    [1, 1, 1]
  ).rotation.x = -Math.PI / 2;
  block(materials.timber, [0.45, 1.02, -2.43], [0.22, 0.11, 0.13]);
  const mallet = new Group();
  mallet.position.set(0.45, 1.47, -2.43);
  mallet.visible = false;
  place(mallet, box, materials.parchment, [0, 0, 0], [0.16, 0.11, 0.12]);
  place(
    mallet,
    box,
    materials.timber,
    [-0.13, 0.05, -0.08],
    [0.26, 0.05, 0.05]
  ).rotation.y = -0.5;
  scene.add(mallet);

  function stand(
    position: Dimensions,
    rotation: number,
    material: MeshLambertMaterial,
    shoulderWidth: number
  ): Group {
    const figure = new Group();
    figure.position.set(...position);
    figure.rotation.y = rotation;
    scene.add(figure);

    place(figure, robe, material, [0, 0.61, 0], [0.68, 1.14, 0.47]);
    place(figure, box, material, [0, 1.19, 0], [shoulderWidth, 0.37, 0.38]);
    place(figure, box, materials.timber, [0, 1.01, 0.014], [0.52, 0.07, 0.4]);
    place(figure, post, materials.skin, [0, 1.38, 0], [0.15, 0.16, 0.15]);
    place(figure, head, materials.skin, [0, 1.59, 0.016], [0.29, 0.35, 0.28]);
    place(
      figure,
      post,
      materials.timber,
      [0, 1.73, -0.012],
      [0.29, 0.13, 0.27]
    );

    for (const side of [-1, 1]) {
      place(
        figure,
        box,
        material,
        [side * 0.21, 1.135, 0.18],
        [0.16, 0.18, 0.23]
      );
      place(
        figure,
        head,
        materials.skin,
        [side * 0.17, 1.125, 0.295],
        [0.115, 0.14, 0.11]
      );
      place(
        figure,
        box,
        materials.timber,
        [side * 0.14, 0.065, 0.12],
        [0.19, 0.13, 0.27]
      );
    }

    return figure;
  }

  const generalSpot: Dimensions = [-1.7, 0, 1.5];
  const princeSpot: Dimensions = [1.7, 0, 1.5];
  for (const [x, , z] of [generalSpot, princeSpot]) {
    block(materials.step, [x, 0.012, z], [1.05, 0.024, 0.85]);
  }

  stand(generalSpot, Math.PI * 0.82, materials.general, 0.63);
  const prince = stand(princeSpot, -Math.PI * 0.82, materials.prince, 0.54);
  place(
    prince,
    post,
    materials.parchment,
    [0, 1.14, 0.33],
    [0.085, 0.37, 0.085]
  ).rotation.z = Math.PI / 2;
  stand([0, 0.22, -3.11], 0, materials.judge, 0.57);

  const fill = new HemisphereLight(0xe3e9ee, 0x5a4d42, 1.85);
  const key = new DirectionalLight(0xffecd1, 2.2);
  key.position.set(-3, 6, 3);
  scene.add(fill, key);

  function dispose() {
    for (const geometry of [box, post, robe, head, brokenRim, intactRim]) {
      geometry.dispose();
    }
    for (const material of Object.values(materials)) {
      material.dispose();
    }
  }

  return { scene, mallet, dispose };
}

export function createCourtroom(canvas: HTMLCanvasElement): Courtroom {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  const camera = new PerspectiveCamera(48, 1, 0.05, 40);
  const greybox = buildGreybox();
  let preset: CourtroomPreset = 'wide';
  let evidenceDetail = false;
  let strikeFrame: number | null = null;
  let strikeZoom = 1;

  function draw() {
    camera.zoom = preset === 'evidence' && evidenceDetail ? 1.28 : strikeZoom;
    applyCourtroomPreset(camera, preset);
    renderer.render(greybox.scene, camera);
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    draw();
  }

  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(canvas);
  resize();

  function stopStrike() {
    if (strikeFrame === null) {
      return;
    }
    cancelAnimationFrame(strikeFrame);
    strikeFrame = null;
    strikeZoom = 1;
    greybox.mallet.visible = false;
    draw();
  }

  return {
    setCameraPreset(next, detailExpanded = false) {
      preset = next;
      evidenceDetail = detailExpanded;
      draw();
    },
    playVerdictStrike(onComplete) {
      stopStrike();
      const startedAt = performance.now();
      function animate(now: number) {
        const progress = Math.min((now - startedAt) / 440, 1);
        if (progress === 1) {
          stopStrike();
          onComplete();
          return;
        }
        const downward = Math.min(progress / 0.72, 1);
        greybox.mallet.visible = true;
        greybox.mallet.position.y =
          1.47 - 0.34 * downward ** 2 + Math.max(0, progress - 0.72) * 0.22;
        strikeZoom = 1 + 0.12 * progress;
        draw();
        strikeFrame = requestAnimationFrame(animate);
      }
      strikeFrame = requestAnimationFrame(animate);
      return stopStrike;
    },
    dispose() {
      stopStrike();
      sizeObserver.disconnect();
      greybox.dispose();
      renderer.dispose();
    },
  };
}
