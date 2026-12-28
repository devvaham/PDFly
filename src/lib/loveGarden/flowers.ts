// The four garden flowers: curved, two-tone petals around a face. Only geometry and materials, no renderer.
import * as THREE from "three";

const TAU = Math.PI * 2;

/** [how many, length, half width, open angle, offset, distance from centre, cup, tip curl] */
type Ring = [n: number, len: number, wide: number, open: number, turn: number, out: number, cup: number, curl: number];
const SHAPES: { rings: Ring[]; point: boolean; disc: number; centre: string | null }[] = [
  // Rose: three layers, the inner ones standing up round the face.
  { rings: [[5, 0.34, 0.27, 0.14, 0, 0.1, 0.55, 0.14], [5, 0.27, 0.23, 0.55, 0.63, 0.12, 0.8, 0.06], [5, 0.19, 0.18, 1.05, 0.25, 0.14, 1, -0.04]], point: false, disc: 0.19, centre: null },
  // Tulip: six cupped, pointed petals.
  { rings: [[3, 0.47, 0.27, 0.72, 0.52, 0.1, 0.85, 0.16], [3, 0.44, 0.25, 0.95, 1.57, 0.12, 0.85, 0.12]], point: true, disc: 0.18, centre: "#FFE9A8" },
  // Sunflower: two layers of thin pointed petals and a wide seed disc.
  { rings: [[13, 0.34, 0.095, 0.06, 0, 0.19, 0.6, 0.16], [13, 0.25, 0.08, 0.32, 0.24, 0.19, 0.6, 0.08]], point: true, disc: 0.25, centre: "#C98A4B" },
  // Daisy: many slim round-ended petals.
  { rings: [[14, 0.36, 0.075, 0.06, 0, 0.13, 0.5, 0.1], [10, 0.25, 0.068, 0.34, 0.2, 0.13, 0.5, 0.04]], point: false, disc: 0.18, centre: "#FFCF3F" },
];

/** A blade from (0,0,0) along +x, edges lifted into a cup, tinted from a deep base to a pale rim. */
export function petalGeometry(len: number, wide: number, point: boolean, cup: number, curl: number, color: string) {
  const U = 8, V = 6;
  const body = new THREE.Color(color), deep = body.clone().multiplyScalar(0.68), rim = body.clone().lerp(new THREE.Color("#ffffff"), 0.45);
  const at: number[] = [], tint: number[] = [], index: number[] = [], c = new THREE.Color();
  for (let i = 0; i <= U; i++) {
    const u = i / U;
    const half = wide * (point ? Math.sin(Math.PI * u ** 0.62) ** 0.9 : Math.sin(Math.PI * (0.06 + 0.91 * u ** 0.85)) ** 0.5) + wide * 0.14 * (1 - u);
    for (let j = 0; j <= V; j++) {
      const v = (j / V) * 2 - 1;
      at.push(u * len, curl * u * u * len + cup * v * v * half * 0.6, v * half);
      c.copy(deep).lerp(body, Math.min(1, u * 1.7)).lerp(rim, Math.min(1, Math.max(0, (u - 0.55) / 0.45) * 0.8 + v ** 4 * 0.45 * u));
      tint.push(c.r, c.g, c.b);
      if (i < U && j < V) {
        const a = i * (V + 1) + j, b = a + V + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

type Mats = {
  toon(color: string, extra?: Partial<THREE.MeshToonMaterialParameters>): THREE.MeshToonMaterial;
  leaf: THREE.Material;
  dark: THREE.Material;
  white: THREE.Material;
  blush: THREE.Material;
  ball: THREE.BufferGeometry;
};

const grinGeo = () => new THREE.TorusGeometry(0.048, 0.013, 6, 14, Math.PI);

/** One flower. `own` is what must be disposed when this flower goes. */
export function makeBloom(kind: number, color: string, m: Mats) {
  const shape = SHAPES[kind] ?? SHAPES[0];
  const own: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (own.push(x), x);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, pos: [number, number, number] = [0, 0, 0], scale: [number, number, number] | number = 1) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    if (typeof scale === "number") mesh.scale.setScalar(scale);
    else mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  };

  // `bloom` sways as one piece; the shadow and the marker above stay put.
  const bloom = new THREE.Group();
  const stem = keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.07, 0.42, -0.02), new THREE.Vector3(0, 0.84, 0)]), 10, 0.042, 8));
  add(stem, m.leaf, bloom);
  const leafGeo = keep(petalGeometry(0.42, 0.14, true, 0.7, 0.3, "#ffffff"));
  for (const [side, y] of [[1, 0.22], [-1, 0.36]] as const) {
    const leaf = add(leafGeo, m.leaf, bloom, [0.04, y, 0]);
    leaf.rotation.set(0, side > 0 ? 0.3 : Math.PI + 0.3, 0.5);
  }

  const head = new THREE.Group();
  head.position.y = 0.87;
  head.rotation.x = 0.5;
  bloom.add(head);

  // shortcut: one mesh per petal (up to 26 a flower); merge each ring if 40-flower gardens stutter on phones.
  const petalMat = keep(m.toon("#ffffff", { vertexColors: true, side: THREE.DoubleSide }));
  const petals = shape.rings.flatMap(([n, len, wide, open, turn, out, cup, curl]) => {
    const geo = keep(petalGeometry(len, wide, shape.point, cup, curl, color));
    return Array.from({ length: n }, (_, i) => {
      const around = new THREE.Group();
      around.rotation.y = (i / n) * TAU + turn;
      const hinge = new THREE.Group();
      // Petals in front of the face (towards +z) lie flatter, so the eyes and smile are never hidden.
      const front = Math.max(0, -Math.sin(around.rotation.y));
      hinge.userData = { open: open * (1 - 0.75 * front), out, i };
      hinge.position.x = out;
      add(geo, petalMat, hinge);
      around.add(hinge);
      head.add(around);
      return hinge;
    });
  });

  const sepals = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const around = new THREE.Group();
    around.rotation.y = (i / 4) * TAU + 0.5;
    const sepal = add(leafGeo, m.leaf, around, [0.1, -0.02, 0], 0.75);
    sepal.rotation.z = 1.25;
    sepals.add(around);
  }
  head.add(sepals);

  // The face sits on a low dome.
  const face = new THREE.Group();
  const r = shape.disc, ry = r * 0.78;
  const paleCentre = `#${new THREE.Color(color).lerp(new THREE.Color("#fff6ee"), 0.7).getHexString()}`;
  add(m.ball, keep(m.toon(shape.centre ?? paleCentre)), face, [0, 0.05, 0], [r, ry, r]);
  if (kind === 2 || kind === 3) {
    const seed = keep(m.toon(kind === 2 ? "#7A4A24" : "#F2A92E"));
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      add(m.ball, seed, face, [Math.cos(a) * r * 0.95, 0.05 + ry * 0.22, Math.sin(a) * r * 0.95], r * 0.1);
    }
  }
  /** A spot on the dome, turned to look outwards, to stick a feature on. */
  const spot = (x: number, y: number, z: number, lift = 1) => {
    const d = new THREE.Vector3(x, y, z).normalize();
    const g = new THREE.Group();
    g.position.set(d.x * r * lift, 0.05 + d.y * ry * lift, d.z * r * lift);
    g.lookAt(g.position.clone().add(new THREE.Vector3(d.x / r, d.y / ry, d.z / r)));
    face.add(g);
    return g;
  };
  const size = r / 0.19;
  for (const side of [-1, 1]) {
    const eye = spot(side * 0.4, 0.78, 0.46);
    add(m.ball, m.dark, eye, [0, 0, 0], [0.04 * size, 0.05 * size, 0.022 * size]);
    add(m.ball, m.white, eye, [0.012 * size, 0.018 * size, 0.022 * size], 0.014 * size);
    add(m.ball, m.white, eye, [-0.012 * size, -0.016 * size, 0.022 * size], 0.007 * size);
    add(m.ball, m.blush, spot(side * 0.74, 0.45, 0.5), [0, 0, 0], [0.042 * size, 0.027 * size, 0.012 * size]);
  }
  const mouth = add(keep(grinGeo()), m.dark, spot(0, 0.6, 0.8, 1.04), [0, 0.012 * size, 0], size);
  mouth.rotation.z = Math.PI;
  head.add(face);

  // Closed: a plump, sleeping bud in the flower's colour.
  const bud = new THREE.Group();
  add(m.ball, keep(m.toon(color)), bud, [0, 0.19, 0], [0.19, 0.25, 0.19]);
  const shut = keep(grinGeo());
  for (const side of [-1, 1]) {
    add(shut, m.dark, bud, [side * 0.072, 0.22, 0.178], 0.72);
    add(m.ball, m.white, bud, [side * 0.115, 0.165, 0.147], [0.028, 0.018, 0.012]);
  }
  head.add(bud);

  return { bloom, head, petals, sepals, face, bud, own };
}
