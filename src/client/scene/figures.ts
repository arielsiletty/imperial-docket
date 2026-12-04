import { Group, LatheGeometry, SphereGeometry, Vector2 } from 'three';
import { instanceStaticParts, type ArtKit, type Point } from './art.ts';

type Character = 'judge' | 'general' | 'prince' | 'boatwright' | 'keeper';

export function buildFigure(
  art: ArtKit,
  role: Character,
  position: Point,
  turn: number
) {
  const { materials: m, box, cylinder, taper, ellipsoid, ring, mesh } = art;
  const figure = new Group();
  figure.position.set(...position);
  figure.rotation.y = turn;
  const costume = new Group();
  const head = new Group();
  head.position.set(0, 1.56, 0.038);
  figure.add(costume, head);
  const { robe, trim, sash, skin } = {
    judge: { robe: m.charcoal, trim: m.garnet, sash: m.gold, skin: m.warmSkin },
    general: {
      robe: m.blue,
      trim: m.indigo,
      sash: m.bronze,
      skin: m.tawnySkin,
    },
    prince: {
      robe: m.cream,
      trim: m.paleCream,
      sash: m.jade,
      skin: m.paleSkin,
    },
    boatwright: {
      robe: m.deepJade,
      trim: m.violet,
      sash: m.bronze,
      skin: m.tawnySkin,
    },
    keeper: { robe: m.garnet, trim: m.cream, sash: m.blue, skin: m.warmSkin },
  }[role];

  const skirt = new LatheGeometry(
    [
      [0.295, 0.11],
      [0.31, 0.15],
      [0.25, 0.52],
      [0.195, 0.91],
      [0.19, 1.035],
    ].map(([radius = 0, y = 0]) => new Vector2(radius, y)),
    11
  );
  mesh(costume, skirt, robe, [0, 0, 0], [1, 1, 0.76]);
  cylinder(costume, trim, [0, 0.14, 0], [0.61, 0.057, 0.47]);
  taper(costume, robe, [0, 1.15, 0], [0.51, 0.46, 0.39]).rotation.z = Math.PI;
  ellipsoid(costume, robe, [0, 1.28, 0], [0.63, 0.2, 0.39]);
  box(costume, trim, [-0.053, 1.239, 0.177], [0.072, 0.31, 0.034]).rotation.z =
    -0.49;
  box(costume, trim, [0.058, 1.243, 0.18], [0.069, 0.32, 0.037]).rotation.z =
    0.46;
  box(costume, robe, [0, 0.71, 0.173], [0.16, 0.5, 0.049]);
  cylinder(costume, sash, [0, 0.991, 0], [0.432, 0.073, 0.353]);
  box(costume, m.gold, [0, 0.995, 0.182], [0.13, 0.077, 0.035]);
  box(costume, sash, [0, 0.995, 0.207], [0.077, 0.039, 0.015]);
  cylinder(costume, skin, [0, 1.385, 0.034], [0.145, 0.14, 0.137]);
  for (const side of [-1, 1]) {
    ellipsoid(
      costume,
      m.charcoal,
      [side * 0.132, 0.075, 0.097],
      [0.185, 0.13, 0.335]
    );
    box(costume, m.gold, [side * 0.095, 0.339, 0.182], [0.021, 0.34, 0.023]);
  }

  if (role === 'general') {
    const cloak = mesh(
      costume,
      new LatheGeometry(
        [
          new Vector2(0.33, 0.24),
          new Vector2(0.31, 0.55),
          new Vector2(0.245, 1.12),
          new Vector2(0.205, 1.3),
        ],
        12,
        Math.PI * 0.56,
        Math.PI * 0.88
      ),
      m.indigo,
      [0, 0, -0.068],
      [1.17, 1, 0.88]
    );
    cloak.rotation.y = Math.PI * 0.5;
    for (const side of [-1, 1]) {
      const shoulder = ellipsoid(
        costume,
        m.armor,
        [side * 0.257, 1.264, 0.051],
        [0.27, 0.18, 0.36]
      );
      shoulder.rotation.z = -side * 0.23;
      ellipsoid(
        costume,
        m.bronze,
        [side * 0.252, 1.224, 0.198],
        [0.077, 0.07, 0.028]
      );
    }
    for (const y of [1.075, 1.141, 1.207]) {
      for (const x of [-0.129, 0, 0.129]) {
        box(costume, m.armor, [x, y, 0.204], [0.113, 0.052, 0.036]);
        box(costume, m.bronze, [x, y + 0.022, 0.224], [0.096, 0.009, 0.01]);
      }
    }
  } else if (role === 'judge') {
    ring(costume, m.gold, [0, 1.18, 0.207], [0.13, 0.13, 0.052]);
    box(costume, m.garnet, [0, 1.18, 0.204], [0.119, 0.119, 0.018]).rotation.z =
      Math.PI / 4;
    box(costume, m.gold, [0, 1.18, 0.223], [0.04, 0.04, 0.012]).rotation.z =
      Math.PI / 4;
  } else {
    for (const side of [-1, 1]) {
      box(
        costume,
        m.jade,
        [side * 0.086, 0.73, 0.219],
        [0.031, 0.45, 0.014]
      ).rotation.z = side * 0.074;
    }
    cylinder(costume, m.gold, [0, 0.959, 0], [0.438, 0.016, 0.359]);
  }

  ellipsoid(head, skin, [0, -0.013, 0.025], [0.339, 0.376, 0.315]);
  ellipsoid(head, skin, [0, -0.105, 0.073], [0.249, 0.198, 0.214]);
  const crown = new SphereGeometry(
    0.5,
    16,
    8,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.51
  );
  mesh(head, crown, m.hair, [0, 0.048, -0.019], [0.36, 0.34, 0.363]);
  ellipsoid(head, m.hair, [0, 0.02, -0.086], [0.327, 0.305, 0.246]);
  for (const side of [-1, 1]) {
    ellipsoid(head, skin, [side * 0.169, -0.039, -0.005], [0.064, 0.101, 0.07]);
    ellipsoid(
      head,
      m.hair,
      [side * 0.135, 0.047, 0.105],
      [0.063, 0.127, 0.101]
    ).rotation.z = side * 0.25;
    ellipsoid(
      head,
      m.paleCream,
      [side * 0.067, -0.016, 0.174],
      [0.075, 0.039, 0.037]
    );
    ellipsoid(head, m.eye, [side * 0.064, -0.017, 0.194], [0.036, 0.04, 0.025]);
    ellipsoid(
      head,
      m.paleCream,
      [side * 0.062 + 0.005, -0.008, 0.206],
      [0.01, 0.012, 0.008]
    );
    ellipsoid(
      head,
      m.hair,
      [side * 0.069, 0.021, 0.177],
      [0.088, 0.018, 0.024]
    ).rotation.z = side * (role === 'general' ? 0.19 : 0.065);
  }
  ellipsoid(head, skin, [0, -0.057, 0.181], [0.058, 0.083, 0.075]);
  ellipsoid(head, m.lip, [0, -0.109, 0.178], [0.08, 0.014, 0.033]);

  if (role === 'judge') {
    box(head, m.charcoal, [0, 0.169, -0.012], [0.357, 0.099, 0.274]);
    taper(head, m.charcoal, [0, 0.24, -0.045], [0.297, 0.15, 0.248]);
    box(head, m.garnet, [0, 0.132, 0.121], [0.326, 0.037, 0.021]);
    box(head, m.gold, [0, 0.17, 0.129], [0.052, 0.065, 0.019]);
    for (const side of [-1, 1]) {
      box(
        head,
        m.charcoal,
        [side * 0.249, 0.176, -0.058],
        [0.218, 0.064, 0.131]
      ).rotation.z = side * 0.17;
      ellipsoid(
        head,
        m.hair,
        [side * 0.049, -0.091, 0.174],
        [0.071, 0.027, 0.021]
      ).rotation.z = side * 0.23;
    }
    taper(head, m.hair, [0, -0.17, 0.129], [0.11, 0.138, 0.088]).rotation.z =
      Math.PI;
  } else {
    ellipsoid(head, m.hair, [0, 0.216, -0.052], [0.161, 0.182, 0.152]);
    cylinder(
      head,
      role === 'general' ? m.bronze : m.jade,
      [0, 0.179, -0.052],
      [0.17, 0.049, 0.155]
    );
    cylinder(
      head,
      m.gold,
      [0, 0.216, -0.038],
      [0.023, 0.248, 0.023]
    ).rotation.z = Math.PI / 2 - 0.12;
    if (role === 'prince') {
      const crest = box(head, m.jade, [0, 0.173, 0.09], [0.078, 0.1, 0.027]);
      crest.rotation.z = Math.PI / 4;
      box(head, m.gold, [0, 0.173, 0.105], [0.036, 0.052, 0.021]).rotation.z =
        Math.PI / 4;
    }
  }

  function sleeve(side: number) {
    const arm = new Group();
    arm.position.set(side * 0.245, 1.225, 0.035);
    figure.add(arm);
    ellipsoid(
      arm,
      robe,
      [side * 0.035, -0.1, 0.045],
      [0.192, 0.293, 0.214]
    ).rotation.z = side * 0.24;
    const forearm = taper(
      arm,
      robe,
      [side * 0.062, -0.227, 0.154],
      [role === 'prince' ? 0.205 : 0.178, 0.245, 0.172]
    );
    forearm.rotation.x = -1.19;
    forearm.rotation.z = side * 0.22;
    cylinder(
      arm,
      trim,
      [side * 0.048, -0.233, 0.241],
      [0.177, 0.049, 0.176]
    ).rotation.x = Math.PI / 2;
    ellipsoid(arm, skin, [side * 0.046, -0.227, 0.292], [0.133, 0.072, 0.139]);
    ellipsoid(arm, skin, [side * 0.004, -0.2, 0.31], [0.043, 0.057, 0.079]);
    instanceStaticParts(arm);
    return arm;
  }
  const left = sleeve(-1);
  const right = sleeve(1);
  if (role === 'boatwright') {
    const apron = box(
      costume,
      m.darkTimber,
      [0, 0.73, 0.206],
      [0.28, 0.48, 0.035]
    );
    apron.rotation.x = -0.07;
    const braid = ellipsoid(
      head,
      m.hair,
      [-0.11, -0.14, -0.15],
      [0.09, 0.43, 0.089]
    );
    braid.rotation.z = -0.18;
  } else if (role === 'keeper') {
    cylinder(costume, m.gold, [0.19, 0.74, 0.36], [0.16, 0.041, 0.16]);
    cylinder(costume, m.lantern, [0.19, 0.63, 0.36], [0.139, 0.19, 0.139]);
    cylinder(costume, m.lacquer, [0.19, 0.52, 0.36], [0.16, 0.043, 0.16]);
  }
  if (role === 'prince') {
    const scroll = new Group();
    scroll.position.set(0, 0.98, 0.375);
    figure.add(scroll);
    cylinder(scroll, m.parchment, [0, 0, 0], [0.092, 0.41, 0.092]).rotation.z =
      Math.PI / 2;
    for (const side of [-1, 1]) {
      cylinder(
        scroll,
        m.lacquer,
        [side * 0.206, 0, 0],
        [0.071, 0.055, 0.071]
      ).rotation.z = Math.PI / 2;
      cylinder(
        scroll,
        m.gold,
        [side * 0.099, 0, 0],
        [0.094, 0.014, 0.094]
      ).rotation.z = Math.PI / 2;
    }
  }
  instanceStaticParts(costume);
  instanceStaticParts(head);

  function setSpeaking(speaking: boolean) {
    head.rotation.x = speaking ? -0.055 : 0.042;
    head.rotation.y = speaking ? 0.055 : 0;
    left.rotation.z = speaking && role !== 'prince' ? -0.33 : -0.07;
    left.rotation.x = speaking ? -0.19 : 0.026;
    right.rotation.z = 0.065;
    right.rotation.x = 0;
  }
  setSpeaking(false);

  return {
    figure,
    setSpeaking,
    setStrike(progress: number) {
      right.rotation.x = -0.95 * (1 - progress);
      right.rotation.z = 0.22 + progress * 0.17;
      head.rotation.x = 0.18 * progress;
    },
  };
}
