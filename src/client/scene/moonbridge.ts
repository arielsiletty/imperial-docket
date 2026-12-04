import { Group } from 'three';
import { instanceStaticParts, type ArtKit } from './art.ts';

export function buildMoonbridge(art: ArtKit) {
  const world = new Group();
  const { materials: m, box, cylinder, ellipsoid, taper } = art;

  box(world, m.river, [0, -0.68, 0], [37, 0.15, 33]);
  box(world, m.darkTimber, [0, -0.27, 0.3], [5.62, 0.52, 13]);
  for (let z = -5.8; z <= 6.4; z += 0.33) {
    box(world, m.wharf, [0, -0.036, z], [5.46, 0.066, 0.3]);
  }
  for (const side of [-1, 1]) {
    const x = side * 2.75;
    for (const z of [-5.25, -2, 1.2, 4.5]) {
      box(world, m.darkTimber, [x, 0.39, z], [0.2, 0.9, 0.2]);
      box(world, m.gold, [x, 0.84, z], [0.23, 0.075, 0.23]);
    }
    box(world, m.wharf, [x, 0.53, -0.35], [0.14, 0.13, 10.3]);
    for (const z of [-5.45, -1.3]) {
      const pole = side * 2.95;
      box(world, m.darkTimber, [pole, 1.45, z], [0.12, 2.9, 0.12]);
      box(
        world,
        m.darkTimber,
        [pole - side * 0.26, 2.85, z],
        [0.68, 0.075, 0.08]
      );
      const lamp = pole - side * 0.53;
      cylinder(world, m.lantern, [lamp, 2.57, z], [0.24, 0.34, 0.24]);
      for (const y of [2.38, 2.76]) {
        cylinder(world, m.gold, [lamp, y, z], [0.26, 0.055, 0.26]);
      }
    }
    for (let i = 0; i < 10; i++) {
      const xRipple = side * (3.2 + (i % 3) * 1.7);
      box(
        world,
        m.riverGlint,
        [xRipple, -0.59, i * 1.35 - 7],
        [1.05 + (i % 4) * 0.34, 0.012, 0.04]
      );
    }
  }
  for (let i = 0; i < 7; i++) {
    ellipsoid(
      world,
      m.nightHill,
      [i * 4 - 12, -1.7, -10 - (i % 2) * 2],
      [7.5, 5.6 + (i % 3), 3.5]
    );
    ellipsoid(
      world,
      m.nightHill,
      [-9 - (i % 2) * 2, -1.8, i * 3 - 7],
      [4, 5 + (i % 3), 5.5]
    );
  }
  ellipsoid(world, m.moon, [0.5, 3.1, -12], [1.67, 1.67, 0.15]);
  // A moored ferry sits alongside the hearing deck.
  taper(world, m.darkTimber, [3.9, -0.53, -3.7], [1.38, 0.59, 4.4]).rotation.z =
    Math.PI;
  box(world, m.wharf, [3.9, -0.23, -3.7], [0.95, 0.1, 3.45]);
  box(world, m.gold, [3.9, 0.07, -3.7], [0.071, 0.065, 3.18]);

  box(world, m.wharf, [0, 0.1, -3.04], [2.96, 0.2, 2.0]);
  box(world, m.wharf, [0, 0.926, -2.27], [1.84, 0.075, 0.7]);
  for (const x of [-0.72, 0.72]) {
    box(world, m.darkTimber, [x, 0.46, -2.27], [0.14, 0.92, 0.43]);
  }
  box(world, m.darkTimber, [0, 0.62, -2.27], [1.54, 0.13, 0.35]);
  instanceStaticParts(world);
  return world;
}

export function buildRibbons(art: ArtKit) {
  const exhibit = new Group();
  const { materials: m, box, ring } = art;
  box(exhibit, m.parchment, [0.11, 0.969, -2.19], [0.32, 0.022, 0.27]);
  for (let i = 0; i < 3; i++) {
    box(
      exhibit,
      m.paperFold,
      [0.12, 0.983, -2.28 + i * 0.066],
      [0.25, 0.003, 0.008]
    );
  }
  box(exhibit, m.ink, [0.14, 0.985, -2.27], [0.095, 0.003, 0.012]).rotation.y =
    -0.2;
  ring(
    exhibit,
    m.gold,
    [-0.154, 0.988, -2.225],
    [0.17, 0.17, 0.17]
  ).rotation.x = -Math.PI / 2;
  box(
    exhibit,
    m.violet,
    [-0.23, 0.976, -2.15],
    [0.055, 0.014, 0.226]
  ).rotation.y = -0.51;
  box(
    exhibit,
    m.blue,
    [-0.155, 0.979, -2.14],
    [0.055, 0.015, 0.23]
  ).rotation.y = 0.23;
  box(
    exhibit,
    m.gold,
    [-0.159, 0.992, -2.21],
    [0.051, 0.018, 0.043]
  ).rotation.y = -0.36;
  return exhibit;
}
