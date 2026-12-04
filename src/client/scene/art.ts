import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
  type Material,
} from 'three';

export type Point = readonly [number, number, number];

export function createArtKit() {
  const lambert = (color: number) =>
    new MeshLambertMaterial({ color, flatShading: true });
  const unlit = (color: number) => new MeshBasicMaterial({ color });
  const materials = {
    river: unlit(0x193951),
    riverGlint: unlit(0x426781),
    nightHill: unlit(0x24314d),
    moon: unlit(0xffeac5),
    wharf: lambert(0x69505a),
    violet: lambert(0x8157a0),
    timber: lambert(0x9c3028),
    darkTimber: lambert(0x4d2422),
    lacquer: lambert(0x672d27),
    stone: lambert(0x59635b),
    darkStone: lambert(0x424b47),
    seam: lambert(0x414b48),
    gold: lambert(0xc49b55),
    jade: lambert(0x47796b),
    deepJade: lambert(0x234a46),
    charcoal: lambert(0x26262a),
    lantern: unlit(0xe9b96b),
    dusk: unlit(0xb4b7a0),
    mist: unlit(0x8d9b8e),
    farMountain: unlit(0x778b83),
    nearMountain: unlit(0x4e6961),
    parchment: lambert(0xf2e3c1),
    paperFold: lambert(0xc7a474),
    wax: lambert(0xb13f32),
    waxRim: lambert(0xf4a274),
    bronze: lambert(0x76674b),
    ink: lambert(0x302822),
    blue: lambert(0x263e59),
    indigo: lambert(0x385878),
    armor: lambert(0x516e76),
    cream: lambert(0xe2cba2),
    paleCream: lambert(0xf6e5c3),
    garnet: lambert(0x742f31),
    warmSkin: lambert(0xcd9770),
    tawnySkin: lambert(0xbc805d),
    paleSkin: lambert(0xe5ac85),
    lip: lambert(0x8f4940),
    hair: lambert(0x282124),
    eye: lambert(0x251e21),
    shadow: new MeshBasicMaterial({
      color: 0x282624,
      opacity: 0.31,
      transparent: true,
      depthWrite: false,
    }),
  };
  const boxGeometry = new BoxGeometry();
  const cylinder = new CylinderGeometry(0.5, 0.5, 1, 12);
  const taper = new CylinderGeometry(0.36, 0.5, 1, 9);
  const sphere = new SphereGeometry(0.5, 14, 10);
  const ring = new TorusGeometry(0.5, 0.036, 5, 24);
  const geometries = new Set<BufferGeometry>([
    boxGeometry,
    cylinder,
    taper,
    sphere,
    ring,
  ]);

  function mesh(
    parent: Group,
    geometry: BufferGeometry,
    material: Material,
    position: Point,
    scale: Point = [1, 1, 1]
  ): Mesh {
    geometries.add(geometry);
    const object = new Mesh(geometry, material);
    object.position.set(...position);
    object.scale.set(...scale);
    parent.add(object);
    return object;
  }

  function shape(
    parent: Group,
    points: readonly (readonly [number, number])[],
    material: Material,
    position: Point
  ) {
    const outline = new Shape();
    points.forEach(([x, y], index) => {
      if (index === 0) outline.moveTo(x, y);
      else outline.lineTo(x, y);
    });
    outline.closePath();
    return mesh(parent, new ShapeGeometry(outline), material, position);
  }

  return {
    materials,
    mesh,
    shape,
    box: (group: Group, material: Material, position: Point, size: Point) =>
      mesh(group, boxGeometry, material, position, size),
    cylinder: (
      group: Group,
      material: Material,
      position: Point,
      size: Point
    ) => mesh(group, cylinder, material, position, size),
    taper: (group: Group, material: Material, position: Point, size: Point) =>
      mesh(group, taper, material, position, size),
    ellipsoid: (
      group: Group,
      material: Material,
      position: Point,
      size: Point
    ) => mesh(group, sphere, material, position, size),
    ring: (group: Group, material: Material, position: Point, size: Point) =>
      mesh(group, ring, material, position, size),
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of Object.values(materials)) material.dispose();
    },
  };
}

export type ArtKit = ReturnType<typeof createArtKit>;

export function instanceStaticParts(root: Group): void {
  const groups = new Map<BufferGeometry, Map<Material, Mesh[]>>();
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const matrix = new Matrix4();
  root.traverse((node) => {
    if (
      !(node instanceof Mesh) ||
      Array.isArray(node.material) ||
      node.material.transparent
    )
      return;
    let materialGroups = groups.get(node.geometry);
    if (!materialGroups) {
      materialGroups = new Map();
      groups.set(node.geometry, materialGroups);
    }
    const meshes = materialGroups.get(node.material) ?? [];
    meshes.push(node);
    materialGroups.set(node.material, meshes);
  });
  for (const [geometry, materialGroups] of groups) {
    for (const [material, meshes] of materialGroups) {
      if (meshes.length < 2) continue;
      const instances = new InstancedMesh(geometry, material, meshes.length);
      meshes.forEach((mesh, index) => {
        instances.setMatrixAt(
          index,
          matrix.multiplyMatrices(inverse, mesh.matrixWorld)
        );
        mesh.removeFromParent();
      });
      instances.instanceMatrix.needsUpdate = true;
      root.add(instances);
    }
  }
}
