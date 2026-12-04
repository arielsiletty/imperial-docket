import { Group, TorusGeometry } from 'three';
import { instanceStaticParts, type ArtKit, type Point } from './art.ts';

export function buildCourtArchitecture(art: ArtKit) {
  const root = new Group();
  const { materials: m, box, cylinder, ring, shape, taper, ellipsoid } = art;

  function windowBay(x: number, y: number, z: number, turn: number) {
    const bay = new Group();
    bay.position.set(x, y, z);
    bay.rotation.y = turn;
    root.add(bay);
    box(bay, m.darkTimber, [0, 0, 0], [2.04, 1.94, 0.2]);
    box(bay, m.dusk, [0, 0, 0.112], [1.78, 1.66, 0.022]);
    shape(
      bay,
      [
        [-0.883, -0.825],
        [0.883, -0.825],
        [0.883, -0.2],
        [0.58, 0.26],
        [0.37, 0.11],
        [0.12, 0.45],
        [-0.08, 0.25],
        [-0.22, 0.48],
        [-0.62, 0.05],
        [-0.88, 0.22],
      ],
      m.farMountain,
      [0, 0, 0.13]
    );
    shape(
      bay,
      [
        [-0.883, -0.825],
        [0.883, -0.825],
        [0.883, -0.48],
        [0.59, -0.17],
        [0.34, -0.38],
        [0.08, -0.12],
        [-0.23, -0.48],
        [-0.56, -0.2],
        [-0.88, -0.38],
      ],
      m.nearMountain,
      [0, 0, 0.137]
    );
    box(bay, m.mist, [0, -0.62, 0.139], [1.77, 0.09, 0.01]);
    for (const x of [-0.62, -0.31, 0, 0.31, 0.62]) {
      box(bay, m.darkTimber, [x, 0, 0.16], [0.036, 1.68, 0.075]);
    }
    for (const y of [-0.74, -0.42, 0.4, 0.74]) {
      box(bay, m.darkTimber, [0, y, 0.16], [1.78, 0.04, 0.075]);
    }
    for (const side of [-1, 1]) {
      box(bay, m.gold, [0, side * 0.874, 0.137], [1.93, 0.027, 0.025]);
      box(bay, m.gold, [side * 0.933, 0, 0.137], [0.027, 1.74, 0.025]);
    }
  }

  function lantern(position: Point) {
    const lamp = new Group();
    lamp.position.set(...position);
    root.add(lamp);
    box(lamp, m.darkTimber, [0, 0.18, 0], [0.033, 0.36, 0.033]);
    ellipsoid(lamp, m.lantern, [0, -0.13, 0], [0.3, 0.36, 0.3]);
    for (const y of [0.02, -0.27]) {
      cylinder(lamp, m.gold, [0, y, 0], [0.16, 0.033, 0.16]);
    }
    for (const turn of [0, Math.PI / 3, (Math.PI * 2) / 3]) {
      ring(lamp, m.timber, [0, -0.13, 0], [0.296, 0.357, 0.34]).rotation.y =
        turn;
    }
    cylinder(lamp, m.garnet, [0, -0.35, 0], [0.034, 0.15, 0.034]);
    cylinder(lamp, m.gold, [0, -0.29, 0], [0.055, 0.034, 0.055]);
  }

  box(root, m.stone, [0, -0.12, 0], [8.9, 0.24, 10.8]);
  for (let x = -4; x <= 4; x++) {
    box(root, m.seam, [x, 0.002, 0], [0.013, 0.004, 10.8]);
  }
  for (let z = -5; z <= 5; z++) {
    box(root, m.seam, [0, 0.003, z], [8.9, 0.004, 0.014]);
  }
  box(root, m.deepJade, [0, 0.012, 1.5], [1.36, 0.025, 6.45]);
  for (const side of [-1, 1]) {
    box(root, m.gold, [side * 0.62, 0.027, 1.5], [0.023, 0.008, 6.45]);
  }
  for (const z of [-0.9, 0.1, 1.1, 2.1, 3.1, 4.1]) {
    box(root, m.jade, [0, 0.028, z], [0.22, 0.008, 0.22]).rotation.y =
      Math.PI / 4;
  }

  box(root, m.deepJade, [0, 1.53, -4.68], [8.5, 3.06, 0.2]);
  box(root, m.lacquer, [0, 1.72, -4.5], [2.22, 2.62, 0.16]);
  box(root, m.darkTimber, [0, 1.72, -4.405], [1.81, 2.37, 0.06]);
  ring(root, m.gold, [0, 2.18, -4.35], [0.73, 0.73, 0.39]);
  ring(root, m.gold, [0, 2.18, -4.35], [0.61, 0.61, 0.39]);
  box(root, m.gold, [0, 2.18, -4.34], [0.25, 0.25, 0.036]).rotation.z =
    Math.PI / 4;
  box(root, m.darkTimber, [0, 2.18, -4.311], [0.15, 0.15, 0.03]).rotation.z =
    Math.PI / 4;
  box(root, m.gold, [0, 1.87, -4.35], [0.025, 0.21, 0.035]);
  for (const side of [-1, 1]) {
    box(root, m.gold, [side * 0.97, 1.72, -4.391], [0.034, 2.45, 0.028]);
    windowBay(side * 2.57, 1.79, -4.47, 0);
    for (const depth of [-2.7, -0.3, 2.05, 4.18]) {
      windowBay(side * 4.35, 1.65, depth, (-side * Math.PI) / 2);
    }

    for (const depth of [-4.19, -1.64, 0.91, 3.45]) {
      cylinder(root, m.timber, [side * 3.72, 1.56, depth], [0.32, 3.12, 0.32]);
      cylinder(
        root,
        m.darkStone,
        [side * 3.72, 0.105, depth],
        [0.53, 0.21, 0.53]
      );
      cylinder(root, m.gold, [side * 3.72, 0.23, depth], [0.36, 0.065, 0.36]);
      cylinder(root, m.lacquer, [side * 3.72, 2.96, depth], [0.43, 0.16, 0.41]);
      box(root, m.gold, [side * 3.72, 3.06, depth], [0.57, 0.06, 0.46]);
    }
    box(root, m.darkTimber, [side * 3.81, 3.19, -0.28], [0.37, 0.21, 9.1]);
    box(root, m.darkTimber, [side * 4.2, 1.67, 4.89], [0.32, 3.34, 0.32]);
    box(root, m.timber, [side * 4.2, 1.67, 4.68], [0.28, 3.22, 0.16]);
    box(root, m.gold, [side * 4.2, 0.28, 4.67], [0.31, 0.045, 0.2]);

    for (const z of [-3.93, 1.4, 3.96]) lantern([side * 2.39, 2.8, z]);
    const x = side * 1.7;
    box(root, m.deepJade, [x, 0.016, 1.5], [1.02, 0.028, 0.79]);
    for (const offset of [-0.44, 0.44]) {
      box(root, m.gold, [x + offset, 0.033, 1.5], [0.019, 0.006, 0.69]);
    }
  }
  for (const z of [-4.3, -1.68, 3.4, 4.91]) {
    box(root, m.darkTimber, [0, 3.26, z], [8.7, 0.24, 0.27]);
    box(root, m.timber, [0, 3.37, z], [8.84, 0.12, 0.34]);
    box(root, m.gold, [0, 3.15, z], [8.54, 0.025, 0.265]);
  }
  box(root, m.darkStone, [0, 0.045, 4.95], [8.18, 0.09, 0.55]);
  box(root, m.gold, [0, 0.094, 4.96], [7.96, 0.009, 0.039]);

  const exterior = new Group();
  exterior.position.set(0, 0, 9.8);
  exterior.rotation.y = Math.PI;
  root.add(exterior);
  box(exterior, m.dusk, [0, 2, -0.08], [23, 8, 0.12]);
  shape(
    exterior,
    [
      [-11, -1],
      [11, -1],
      [11, 1.2],
      [8, 3.3],
      [6, 2.1],
      [3, 2.7],
      [1, 0.9],
      [-1, 2.3],
      [-4, 3.1],
      [-7, 1.8],
      [-11, 2.7],
    ],
    m.farMountain,
    [0, 0, 0]
  );
  shape(
    exterior,
    [
      [-11, -1],
      [11, -1],
      [11, 0.3],
      [8, 1.4],
      [5, 0.5],
      [3, 1.1],
      [0, 0.25],
      [-3, 1.4],
      [-6, 1.0],
      [-9, 1.8],
      [-11, 0.45],
    ],
    m.nearMountain,
    [0, 0, 0.015]
  );

  box(root, m.darkStone, [0, 0.105, -3.04], [3.4, 0.21, 2.2]);
  box(root, m.stone, [0, 0.21, -3.04], [3.42, 0.036, 2.2]);
  box(root, m.stone, [0, 0.06, -1.82], [2.55, 0.12, 0.36]);
  box(root, m.gold, [0, 0.14, -1.93], [3.25, 0.027, 0.045]);

  box(root, m.darkTimber, [0, 0.55, -2.32], [1.7, 0.66, 0.53]);
  box(root, m.lacquer, [0, 0.92, -2.27], [1.86, 0.08, 0.68]);
  box(root, m.gold, [0, 0.863, -2.25], [1.82, 0.028, 0.67]);
  box(root, m.timber, [0, 0.6, -2.045], [1.5, 0.32, 0.027]);
  box(root, m.darkTimber, [0, 0.6, -2.023], [1.16, 0.24, 0.025]);
  box(root, m.jade, [0, 0.6, -2.009], [0.57, 0.15, 0.012]);
  for (const side of [-1, 1]) {
    box(root, m.gold, [side * 0.74, 0.61, -2.018], [0.029, 0.33, 0.027]);
    const diamond = box(
      root,
      m.gold,
      [side * 0.41, 0.6, -2.001],
      [0.075, 0.075, 0.012]
    );
    diamond.rotation.z = Math.PI / 4;
    taper(root, m.lacquer, [side * 0.69, 0.39, -2.27], [0.22, 0.35, 0.47]);
  }
  instanceStaticParts(root);
  return root;
}

export function buildEvidence(art: ArtKit) {
  const root = new Group();
  const { materials: m, box, cylinder, ring, mesh } = art;
  const letter = new Group();
  letter.position.set(-0.145, 0.972, -2.2);
  letter.rotation.y = -0.16;
  root.add(letter);

  box(letter, m.paperFold, [-0.006, -0.009, 0.005], [0.355, 0.017, 0.282]);
  box(letter, m.parchment, [0, 0, 0], [0.36, 0.018, 0.278]);
  box(letter, m.paperFold, [0, 0.011, -0.11], [0.35, 0.006, 0.052]);
  for (const offset of [0.024, 0.077]) {
    box(letter, m.ink, [0.048, 0.01, offset], [0.129, 0.003, 0.0075]);
  }
  cylinder(letter, m.wax, [-0.087, 0.017, -0.036], [0.091, 0.017, 0.089]);
  mesh(
    letter,
    new TorusGeometry(0.037, 0.003, 6, 40, Math.PI * 1.82),
    m.waxRim,
    [-0.087, 0.027, -0.036]
  ).rotation.set(-Math.PI / 2, 0, -0.5);
  const stamp = box(
    letter,
    m.waxRim,
    [-0.087, 0.024, -0.036],
    [0.026, 0.003, 0.026]
  );
  stamp.rotation.y = Math.PI / 4;
  box(
    letter,
    m.wax,
    [-0.087, 0.026, -0.036],
    [0.012, 0.003, 0.012]
  ).rotation.y = Math.PI / 4;

  cylinder(root, m.deepJade, [0.185, 0.998, -2.22], [0.086, 0.078, 0.086]);
  cylinder(root, m.bronze, [0.185, 1.047, -2.22], [0.118, 0.052, 0.118]);
  ring(root, m.gold, [0.185, 1.074, -2.22], [0.092, 0.092, 0.082]).rotation.x =
    -Math.PI / 2;
  box(root, m.gold, [0.185, 1.074, -2.22], [0.032, 0.002, 0.032]).rotation.y =
    Math.PI / 4;
  box(root, m.darkTimber, [0.45, 1.022, -2.43], [0.23, 0.113, 0.14]);
  box(root, m.gold, [0.45, 0.979, -2.43], [0.244, 0.015, 0.15]);
  return root;
}
