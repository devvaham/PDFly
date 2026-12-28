// The 3D world of the love game on /love-coupon-maker. Plain three.js, no React; loaded only when the page opens.
import * as THREE from "three";

export type Bud = { id: number; color: string; open: boolean; kind: number; hidden?: boolean };
export type Catch = "heart" | "gold" | "drop";
export type Sky = "Rose" | "Marigold" | "Mint" | "Lavender" | "Midnight";
export type Garden = {
  setFlowers(list: Bud[]): void;
  setTheme(sky: Sky): void;
  setNames(to: string, from: string): void;
  /** Walk Pip to a flower; onArrive fires when Pip gets there. */
  goTo(id: number): void;
  /** Shift the view up while a card covers the bottom `px` of the canvas. */
  setCover(px: number): void;
  party(): void;
  /** Hearts (and a few raindrops) fall for Pip to catch. */
  setRain(on: boolean): void;
  /** Open flowers only when tapped, not when Pip merely walks by. */
  setTapOnly(on: boolean): void;
  fireworks(): void;
  /** Pip spins and beams, for a level won. */
  dance(): void;
  /** Pip droops for a moment, for a raindrop. */
  sad(): void;
  /** Keep the island clear of a title covering the top `px` of the canvas. */
  setTop(px: number): void;
  /** Pip says a short line in a speech bubble. */
  say(text: string): void;
  dispose(): void;
};

const LOOK: Record<Sky, { grass: string; rim: string; leaf: string; blossom: string; sun: string; ground: string; light: number }> = {
  Rose: { grass: "#A8DD8C", rim: "#C9EDA6", leaf: "#63B56A", blossom: "#FFA9C2", sun: "#FFF1E8", ground: "#F3B8C4", light: 1 },
  Marigold: { grass: "#B9D977", rim: "#DCEB93", leaf: "#6FAE55", blossom: "#FFB45E", sun: "#FFE1B0", ground: "#F0A868", light: 1 },
  Mint: { grass: "#8FD6A8", rim: "#B7ECC4", leaf: "#3FA67A", blossom: "#FFF0F5", sun: "#F4FFF9", ground: "#9BD8CF", light: 1 },
  Lavender: { grass: "#A5D29A", rim: "#C8E6B5", leaf: "#5FA06B", blossom: "#C9A8FF", sun: "#F3ECFF", ground: "#C6B4F0", light: 0.95 },
  Midnight: { grass: "#58A08A", rim: "#74BBA0", leaf: "#357B6C", blossom: "#B09CFF", sun: "#FFE9D0", ground: "#4A4F9A", light: 0.95 },
};

const ISLAND = 7;
const PETALS_FX = ["#FF6B8B", "#FFC531", "#A983FF", "#4FBDEB", "#FF9F4A"];
const TAU = Math.PI * 2;
const easeBack = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

export function createGarden(canvas: HTMLCanvasElement, opts: { still: boolean; onArrive(id: number, asked: boolean): void; onCatch(what: Catch): void; onMove(): void; onPet?(): void; onBroken(broken: boolean): void }): Garden {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);
  const hemi = new THREE.HemisphereLight("#ffffff", "#f3b8c4", 1.7);
  const sun = new THREE.DirectionalLight("#fff1e8", 1.5);
  sun.position.set(-5, 9, 6);
  scene.add(hemi, sun);

  // ── shared materials and shapes ────────────────────────────────────────
  const steps = new THREE.DataTexture(new Uint8Array([165, 215, 255]), 3, 1, THREE.RedFormat);
  steps.needsUpdate = true;
  const toon = (color: string) => new THREE.MeshToonMaterial({ color, gradientMap: steps });
  const flat = (color: string) => new THREE.MeshBasicMaterial({ color });
  const ball = new THREE.SphereGeometry(1, 24, 18);
  const tube = new THREE.CylinderGeometry(1, 1, 1, 10);
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number] = [0, 0, 0], scale: [number, number, number] | number = 1, parent?: THREE.Object3D) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (typeof scale === "number") m.scale.setScalar(scale);
    else m.scale.set(...scale);
    parent?.add(m);
    return m;
  };
  const paint = (size: number, draw: (c: CanvasRenderingContext2D) => void, height = size) => {
    const el = document.createElement("canvas");
    el.width = size;
    el.height = height;
    draw(el.getContext("2d")!);
    const tex = new THREE.CanvasTexture(el);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const heartPath = (c: CanvasRenderingContext2D, x: number, y: number, s: number) => {
    c.beginPath();
    c.moveTo(x, y + s * 0.8);
    c.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.1, x, y - s * 0.35);
    c.bezierCurveTo(x + s * 0.8, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.8);
  };
  const heartTex = paint(64, (c) => {
    heartPath(c, 32, 30, 26);
    c.fillStyle = "#fff";
    c.fill();
  });
  const shadowTex = paint(64, (c) => {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, "rgba(30,50,30,.38)");
    g.addColorStop(1, "rgba(30,50,30,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const plane = new THREE.PlaneGeometry(1, 1);
  const shadow = (parent: THREE.Object3D, size: number, y = 0.02) => {
    const s = mesh(plane, shadowMat, [0, y, 0], size, parent);
    s.rotation.x = -Math.PI / 2;
    return s;
  };

  // ── the floating island ────────────────────────────────────────────────
  const grass = toon(LOOK.Rose.grass);
  const rim = toon(LOOK.Rose.rim);
  const leaf = toon(LOOK.Rose.leaf);
  const blossom = toon(LOOK.Rose.blossom);
  const soil = toon("#B97F5E");
  const rock = toon("#8E5C4A");
  const wood = toon("#C98F62");
  const cream = toon("#FFF3DC");
  const dark = flat("#3A2430");
  const white = flat("#ffffff");
  const pink = flat("#FF9DB0");

  mesh(new THREE.CylinderGeometry(ISLAND, ISLAND - 0.1, 0.5, 48), grass, [0, -0.25, 0], 1, scene);
  const lip = mesh(new THREE.TorusGeometry(ISLAND - 0.08, 0.2, 10, 64), rim, [0, -0.1, 0], 1, scene);
  lip.rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(ISLAND - 0.15, ISLAND * 0.62, 1.5, 24), soil, [0, -1.2, 0], 1, scene);
  const under = mesh(new THREE.ConeGeometry(ISLAND * 0.62, 3.2, 11), rock, [0, -3.5, 0], 1, scene);
  under.rotation.x = Math.PI;

  // Grass tufts and tiny daisies, instanced so they cost one draw call each.
  const spot = new THREE.Object3D();
  const sprinkle = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, y: number, size: [number, number, number], seed: number) => {
    const inst = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      const r = 0.8 + Math.sqrt(((i * 0.754877 + seed) % 1)) * (ISLAND - 1.3);
      const a = i * 2.39996 + seed * 9;
      spot.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      spot.scale.set(...size).multiplyScalar(0.7 + ((i * 0.37) % 0.6));
      spot.updateMatrix();
      inst.setMatrixAt(i, spot.matrix);
    }
    scene.add(inst);
  };
  sprinkle(new THREE.ConeGeometry(1, 1, 5), leaf, 90, 0.1, [0.07, 0.22, 0.07], 0.13);
  sprinkle(ball, white, 46, 0.05, [0.08, 0.05, 0.08], 0.57);
  sprinkle(ball, flat("#FFD54A"), 46, 0.09, [0.035, 0.03, 0.035], 0.57);

  // Heart pond at the back.
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.9);
  heart.bezierCurveTo(-1.7, 0.1, -0.9, 1.3, 0, 0.45);
  heart.bezierCurveTo(0.9, 1.3, 1.7, 0.1, 0, -0.9);
  const flatHeart = new THREE.ShapeGeometry(heart, 24);
  const bank = mesh(flatHeart, cream, [0, 0.02, -5], 1.28, scene);
  bank.rotation.x = -Math.PI / 2;
  const water = mesh(flatHeart, toon("#7FD3F0"), [0, 0.04, -5], 1.12, scene);
  water.rotation.x = -Math.PI / 2;

  const solid: { x: number; z: number; r: number }[] = [{ x: 0, z: -5, r: 1.35 }];

  // Blossom trees.
  for (const [x, z, s] of [[4.5, -4, 1], [-6.1, -0.4, 0.7]] as const) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(s);
    shadow(tree, 3);
    mesh(tube, wood, [0, 0.7, 0], [0.18, 1.4, 0.18], tree);
    for (const [px, py, pz, r] of [[0, 2, 0, 1], [-0.7, 1.6, 0.2, 0.65], [0.75, 1.65, 0, 0.7], [0.15, 2.6, 0.1, 0.55]]) mesh(ball, blossom, [px, py, pz], r, tree);
    scene.add(tree);
    solid.push({ x, z, r: 0.6 * s });
  }
  // Picket fence along the back edge.
  const picket = new THREE.CapsuleGeometry(0.09, 0.5, 4, 8);
  for (let i = 0; i <= 22; i++) {
    const a = Math.PI * 1.18 + (i / 22) * Math.PI * 0.64;
    if (i > 8 && i < 14) continue;
    mesh(picket, cream, [Math.cos(a) * 6.55, 0.33, Math.sin(a) * 6.55], 1, scene);
  }
  // Mailbox.
  const box = new THREE.Group();
  box.position.set(-5.5, 0, 2.2);
  box.rotation.y = 0.7;
  shadow(box, 1.3);
  mesh(tube, wood, [0, 0.45, 0], [0.08, 0.9, 0.08], box);
  const post = mesh(new THREE.CapsuleGeometry(0.32, 0.45, 6, 12), toon("#FF6B7D"), [0, 1.05, 0], 1, box);
  post.rotation.z = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), toon("#FFC93C"), [0.3, 1.5, 0.2], 1, box);
  const stamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex }));
  stamp.position.set(0, 1.07, 0.36);
  stamp.scale.setScalar(0.28);
  box.add(stamp);
  scene.add(box);
  solid.push({ x: -5.5, z: 2.2, r: 0.6 });

  const stone = toon("#F1E6D2");
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * TAU;
    const r = 3 + Math.sin(i * 2.7) * 0.12;
    mesh(tube, stone, [Math.cos(a) * r, 0.015, Math.sin(a) * r], [0.17 + (i % 3) * 0.035, 0.03, 0.17], scene);
  }
  const blanket = new THREE.Group();
  blanket.position.set(5.1, 0, 2);
  blanket.rotation.y = -0.4;
  const check = paint(128, (c) => {
    c.fillStyle = "#FFF5F0";
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = "rgba(240,64,95,.5)";
    for (let i = 0; i < 128; i += 32) {
      c.fillRect(i, 0, 16, 128);
      c.fillRect(0, i, 128, 16);
    }
  });
  mesh(plane, new THREE.MeshToonMaterial({ map: check, gradientMap: steps }), [0, 0.03, 0], [2.1, 1.7, 1], blanket).rotation.x = -Math.PI / 2;
  const cup = toon("#FFFFFF");
  const chai = toon("#C98A55");
  for (const [x, z] of [[-0.45, 0.15], [0.05, 0.35]]) {
    mesh(tube, cup, [x, 0.18, z], [0.17, 0.3, 0.17], blanket);
    mesh(tube, chai, [x, 0.335, z], [0.14, 0.01, 0.14], blanket);
  }
  mesh(new THREE.CapsuleGeometry(0.26, 0.3, 4, 12), wood, [0.45, 0.28, -0.3], 1, blanket).rotation.z = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.28, 0.035, 6, 20, Math.PI), wood, [0.45, 0.45, -0.3], 1, blanket);
  scene.add(blanket);
  solid.push({ x: 5.1, z: 2, r: 1 });
  const cap = new THREE.SphereGeometry(1, 16, 10, 0, TAU, 0, Math.PI / 2);
  const toadstool = toon("#FF6B7D");
  for (const [x, z, s] of [[-3.6, 4.9, 1], [-4.2, 4.5, 0.65], [3.3, 5.2, 0.8], [6.1, -1.3, 0.75]]) {
    mesh(tube, cream, [x, 0.17 * s, z], [0.09 * s, 0.34 * s, 0.09 * s], scene);
    mesh(cap, toadstool, [x, 0.3 * s, z], [0.3 * s, 0.24 * s, 0.3 * s], scene);
    mesh(ball, white, [x + 0.1 * s, 0.5 * s, z + 0.12 * s], 0.05 * s, scene);
    mesh(ball, white, [x - 0.14 * s, 0.45 * s, z + 0.1 * s], 0.035 * s, scene);
  }
  for (const [x, z, s] of [[-2.2, -5.9, 0.8], [2.3, -5.9, 0.9], [6.2, 0.4, 0.7], [-5.9, 3.3, 0.6], [1.2, 6.3, 0.55]]) {
    for (const [dx, dy, r] of [[0, 0.25, 0.45], [-0.38, 0.15, 0.3], [0.4, 0.16, 0.32]]) mesh(ball, leaf, [x + dx * s, dy * s, z], r * s, scene);
  }

  // A rainbow comes out once every flower is open.
  const rainbow = new THREE.Group();
  ["#FF7A90", "#FFB25E", "#FFE066", "#8FE08A", "#7CC8FF", "#B79BFF"].forEach((color, i) => {
    mesh(new THREE.TorusGeometry(5.6 - i * 0.26, 0.135, 8, 80, Math.PI), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }), [0, 0, 0], 1, rainbow);
  });
  rainbow.position.set(0, -1.2, -7.1);
  rainbow.visible = false;
  scene.add(rainbow);
  let bloomed = 0;

  // Wooden sign carrying the two names.
  const sign = new THREE.Group();
  sign.position.set(0, 0, -6.35);
  sign.scale.setScalar(1.35);
  shadow(sign, 1.8);
  for (const x of [-0.7, 0.7]) mesh(tube, wood, [x, 0.45, 0], [0.07, 0.9, 0.07], sign);
  mesh(new THREE.BoxGeometry(1.9, 1, 0.12), wood, [0, 1.2, 0], 1, sign);
  const signMat = new THREE.MeshBasicMaterial({ transparent: true });
  mesh(plane, signMat, [0, 1.2, 0.07], [1.75, 0.875, 1], sign);
  scene.add(sign);
  solid.push({ x: 0, z: -6.35, r: 1.2 });
  const setNames = (to: string, from: string) => {
    signMat.map?.dispose();
    signMat.map = paint(
      512,
      (c) => {
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = "#FFF7EA";
        const lines = [to.trim() ? `For ${to.trim()}` : "Our garden", from.trim() ? `From ${from.trim()}` : ""].filter(Boolean);
        lines.forEach((line, i) => {
          c.font = `700 ${i ? 58 : 78}px system-ui, sans-serif`;
          c.fillText(line, 256, lines.length === 1 ? 128 : 88 + i * 92, 480);
        });
      },
      256,
    );
    signMat.needsUpdate = true;
  };
  setNames("", "");

  // Clouds drifting round the island.
  const cloudMat = new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: steps, transparent: true, opacity: 0.92 });
  const clouds = [0, 1, 2, 3, 4].map((i) => {
    const cloud = new THREE.Group();
    for (const [x, y, r] of [[0, 0, 0.9], [-0.9, -0.2, 0.6], [0.95, -0.15, 0.65], [0.35, 0.35, 0.6]]) mesh(ball, cloudMat, [x, y, 0], [r, r * 0.75, r * 0.7], cloud);
    cloud.userData = { a: i * 1.33 + 0.4, r: 11 + (i % 2) * 2, y: -2.4 + (i % 3) * 1.1 };
    scene.add(cloud);
    return cloud;
  });

  // Butterflies.
  const wing = new THREE.CircleGeometry(0.17, 12);
  wing.translate(0.15, 0, 0);
  const butterflies = ["#FF8FB1", "#FFC93C", "#8EC5FF"].map((color, i) => {
    const fly = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const left = mesh(wing, mat, [0, 0, 0], 1, fly);
    const right = mesh(wing, mat, [0, 0, 0], 1, fly);
    mesh(ball, dark, [0, 0, 0], [0.025, 0.025, 0.13], fly);
    fly.userData = { left, right, i };
    scene.add(fly);
    return fly;
  });

  // Fireflies, shown at night.
  const fireGeo = new THREE.BufferGeometry();
  fireGeo.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 180 }, (_, i) => (i % 3 === 1 ? 0.6 + ((i * 0.618) % 3) : ((i * 0.7548) % 1) * 16 - 8)), 3));
  const fireflies = new THREE.Points(fireGeo, new THREE.PointsMaterial({ color: "#FFF2A8", size: 0.18, transparent: true }));
  fireflies.visible = false;
  scene.add(fireflies);

  // A soft brown rim round a shape, like a toy.
  const inkMat = new THREE.MeshBasicMaterial({ color: "#9A6152", side: THREE.BackSide });
  const outline = (m: THREE.Mesh, by = 1.05) => {
    mesh(m.geometry, inkMat, [0, 0, 0], by, m);
    return m;
  };
  const puffy = new THREE.ExtrudeGeometry(heart, { depth: 0.25, bevelEnabled: true, bevelSize: 0.28, bevelThickness: 0.3, bevelSegments: 6, curveSegments: 20 });
  puffy.center();

  // The cottage where Pip lives.
  const home = new THREE.Group();
  home.position.set(-4.5, 0, -3.8);
  home.rotation.y = 0.55;
  shadow(home, 4.2);
  outline(mesh(new THREE.CylinderGeometry(1.15, 1.25, 1.5, 24), cream, [0, 0.75, 0], 1, home), 1.035);
  outline(mesh(new THREE.ConeGeometry(1.75, 1.45, 24), toon("#FF7A94"), [0, 2.2, 0], 1, home), 1.035);
  for (let i = 0; i < 9; i++) mesh(ball, white, [Math.cos((i / 9) * TAU) * 1.45, 1.6, Math.sin((i / 9) * TAU) * 1.45], 0.17, home);
  mesh(ball, toon("#FFD54A"), [0, 2.98, 0], 0.17, home);
  mesh(new THREE.CapsuleGeometry(0.33, 0.45, 8, 16), wood, [0, 0.52, 1.14], [1, 1, 0.45], home);
  mesh(ball, toon("#FFD54A"), [0.16, 0.55, 1.32], 0.06, home);
  for (const side of [-1, 1]) {
    const pane = mesh(puffy, flat("#FFE58A"), [side * 0.72, 0.95, 0.95], 0.15, home);
    pane.rotation.y = side * 0.66;
  }
  mesh(new THREE.BoxGeometry(0.34, 0.75, 0.34), toon("#E9A58A"), [0.75, 2.25, -0.2], 1, home);
  scene.add(home);
  solid.push({ x: -4.5, z: -3.8, r: 1.45 });
  const puffs = [0, 1, 2].map(() => {
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, color: "#ffffff", transparent: true, depthWrite: false }));
    scene.add(puff);
    return puff;
  });
  const chimney = new THREE.Vector3(0.75, 2.7, -0.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.55).add(home.position);

  // Bunting from the cottage to the tree.
  const flagGeo = new THREE.ConeGeometry(0.19, 0.36, 3);
  const flagMats = ["#FF6B8B", "#FFC531", "#4FBDEB", "#A983FF", "#FF9F4A"].map(toon);
  const string = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-4.3, 3.0, -3.8), new THREE.Vector3(0, 4.7, -6.6), new THREE.Vector3(4.4, 2.7, -4));
  mesh(new THREE.TubeGeometry(string, 40, 0.018, 5), cream, [0, 0, 0], 1, scene);
  const flags = Array.from({ length: 19 }, (_, i) => {
    const flag = mesh(flagGeo, flagMats[i % 5], [0, 0, 0], [1, 1, 0.25], scene);
    flag.position.copy(string.getPoint((i + 1) / 20));
    flag.position.y -= 0.17;
    flag.rotation.x = Math.PI;
    return flag;
  });

  // Heart balloons.
  const balloons = [["#FF5A80", -7.2, 2.6, 0.5], ["#FFC531", 7.1, 2.9, -1.8], ["#A983FF", 6.6, 1.9, 3.6]].map(([color, x, y, z], i) => {
    const balloon = new THREE.Group();
    mesh(puffy, toon(color as string), [0, 0, 0], 0.34, balloon);
    mesh(tube, cream, [0, -0.95, 0], [0.012, 1.3, 0.012], balloon);
    balloon.position.set(x as number, y as number, z as number);
    balloon.userData = { y, i };
    scene.add(balloon);
    return balloon;
  });

  // A duckling paddling in the heart pond.
  const duck = new THREE.Group();
  const yellowDuck = toon("#FFD948");
  outline(mesh(ball, yellowDuck, [0, 0.16, 0], [0.26, 0.19, 0.32], duck), 1.07);
  outline(mesh(ball, yellowDuck, [0, 0.45, 0.18], 0.19, duck), 1.07);
  mesh(new THREE.ConeGeometry(0.07, 0.14, 10), toon("#FF8A3D"), [0, 0.43, 0.39], 1, duck).rotation.x = Math.PI / 2;
  for (const x of [-0.08, 0.08]) mesh(ball, dark, [x, 0.5, 0.34], 0.03, duck);
  scene.add(duck);

  // ── Pip, the little garden courier: big head, tiny body, droopy ears, a flower on the sprout.
  const pip = new THREE.Group();
  const body = new THREE.Group();
  pip.add(body);
  shadow(pip, 1.5);
  const skin = toon("#FFF1DC");
  const coral = toon("#FF7D96");
  const inner = toon("#FFC2CF");
  outline(mesh(ball, coral, [0, 0.4, 0], [0.37, 0.34, 0.32], body), 1.07);
  mesh(puffy, white, [0, 0.38, 0.33], [0.08, 0.08, 0.05], body);
  const head = new THREE.Group();
  head.position.y = 0.74;
  body.add(head);
  outline(mesh(ball, skin, [0, 0.36, 0], [0.66, 0.57, 0.56], head), 1.045);
  const ears = [-1, 1].map((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.5, 0.66, -0.04);
    outline(mesh(ball, skin, [side * 0.16, -0.24, 0], [0.19, 0.36, 0.11], ear), 1.09).rotation.z = side * 0.55;
    mesh(ball, inner, [side * 0.17, -0.26, 0.085], [0.1, 0.23, 0.05], ear).rotation.z = side * 0.55;
    head.add(ear);
    return ear;
  });
  // Big eyes set low and wide, with two catch-lights and a plum rim at the bottom.
  const openEyes: THREE.Group[] = [];
  const happyEyes: THREE.Mesh[] = [];
  const arc = new THREE.TorusGeometry(0.115, 0.03, 8, 20, Math.PI);
  const iris = toon("#8A4A6B");
  for (const x of [-0.265, 0.265]) {
    const eye = new THREE.Group();
    eye.position.set(x, 0.28, 0.525);
    eye.rotation.y = x * 0.9;
    mesh(ball, dark, [0, 0, 0], [0.14, 0.175, 0.062], eye);
    mesh(ball, iris, [0, -0.075, 0.03], [0.09, 0.07, 0.04], eye);
    mesh(ball, white, [0.043, 0.07, 0.056], 0.058, eye);
    mesh(ball, white, [-0.05, -0.04, 0.066], 0.03, eye);
    mesh(ball, white, [0.05, -0.085, 0.064], 0.017, eye);
    for (const [dx, tilt] of [[0.11, -0.7], [0.14, -1.15]]) mesh(tube, dark, [Math.sign(x) * dx, dx > 0.12 ? 0.08 : 0.14, 0.02], [0.012, 0.09, 0.012], eye).rotation.z = Math.sign(x) * tilt;
    head.add(eye);
    openEyes.push(eye);
    const glad = mesh(arc, dark, [x, 0.27, 0.565], 1, head);
    glad.visible = false;
    happyEyes.push(glad);
  }
  // Soft round blush that fades at the edges, with three little strokes over it.
  const blushTex = paint(64, (c) => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, "rgba(255,105,140,0.95)");
    g.addColorStop(1, "rgba(255,105,140,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const blushMat = new THREE.MeshBasicMaterial({ map: blushTex, transparent: true, depthWrite: false });
  const blushGeo = new THREE.PlaneGeometry(0.34, 0.22);
  for (const x of [-0.42, 0.42]) {
    const cheek = mesh(blushGeo, blushMat, [x, 0.15, 0.51], 1, head);
    cheek.rotation.set(-0.08, x * 1.55, 0);
  }
  const mouth = new THREE.TorusGeometry(0.043, 0.014, 8, 14, Math.PI);
  const smile = new THREE.Group();
  for (const x of [-0.043, 0.043]) mesh(mouth, dark, [x, 0.14, 0.57], 1, smile).rotation.z = Math.PI;
  head.add(smile);
  const laugh = new THREE.Group();
  mesh(ball, dark, [0, 0.1, 0.555], [0.075, 0.072, 0.03], laugh);
  mesh(ball, toon("#FF7D96"), [0, 0.072, 0.578], [0.048, 0.03, 0.018], laugh);
  laugh.visible = false;
  head.add(laugh);
  // A ribbon on one ear and a fluffy tail that wags.
  const ribbon = toon("#FF5A80");
  const bow = new THREE.Group();
  bow.position.set(0.46, 0.78, 0.22);
  bow.rotation.z = -0.45;
  for (const side of [-1, 1]) outline(mesh(ball, ribbon, [side * 0.11, 0, 0], [0.12, 0.085, 0.05], bow), 1.12).rotation.z = side * 0.35;
  mesh(ball, ribbon, [0, 0, 0.03], 0.05, bow);
  head.add(bow);
  const tail = new THREE.Group();
  tail.position.set(0, 0.34, -0.3);
  outline(mesh(ball, skin, [0, 0.03, -0.1], [0.16, 0.15, 0.15], tail), 1.09);
  body.add(tail);
  const sprout = new THREE.Group();
  sprout.position.set(0, 0.9, 0);
  mesh(tube, leaf, [0, 0.14, 0], [0.028, 0.3, 0.028], sprout);
  mesh(ball, leaf, [-0.15, 0.2, 0], [0.16, 0.045, 0.09], sprout).rotation.z = -0.5;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    mesh(ball, coral, [Math.cos(a) * 0.1, 0.34 + Math.sin(a) * 0.1, 0], [0.085, 0.085, 0.045], sprout);
  }
  mesh(ball, toon("#FFD54A"), [0, 0.34, 0.035], 0.065, sprout);
  head.add(sprout);
  const scarf = mesh(new THREE.TorusGeometry(0.29, 0.07, 10, 32), toon("#4FBDEB"), [0, 0.67, 0], 1, body);
  scarf.rotation.x = Math.PI / 2;
  outline(mesh(ball, toon("#B4744E"), [-0.37, 0.34, 0.14], [0.17, 0.15, 0.11], body), 1.1);
  mesh(puffy, coral, [-0.4, 0.34, 0.26], 0.05, body);
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.3, 0.52, 0.02);
    outline(mesh(ball, skin, [side * 0.1, -0.1, 0], [0.11, 0.16, 0.11], arm), 1.12).rotation.z = side * 0.7;
    body.add(arm);
    return arm;
  });
  const boot = toon("#F2A77C");
  const feet = [-0.19, 0.19].map((x) => outline(mesh(ball, boot, [x, 0.11, 0.07], [0.16, 0.11, 0.22], pip), 1.1));
  const pipHit = mesh(ball, new THREE.MeshBasicMaterial({ visible: false }), [0, 0.95, 0], 0.9, pip);
  pip.position.set(0, 0, 1.3);
  pip.scale.setScalar(1.25);
  scene.add(pip);

  // Speech bubble.
  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false }));
  bubble.renderOrder = 5;
  bubble.visible = false;
  scene.add(bubble);
  let talk = 0;
  const say = (text: string) => {
    bubble.material.map?.dispose();
    bubble.material.map = paint(
      512,
      (c) => {
        c.font = "700 46px system-ui, sans-serif";
        const w = Math.min(490, c.measureText(text).width + 64);
        c.fillStyle = "#ffffff";
        c.strokeStyle = "#9A6152";
        c.lineWidth = 6;
        c.beginPath();
        c.roundRect?.(256 - w / 2, 8, w, 96, 46);
        c.moveTo(236, 104);
        c.lineTo(256, 134);
        c.lineTo(280, 104);
        c.fill();
        c.stroke();
        c.fillRect(239, 94, 38, 10);
        c.fillStyle = "#47172A";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(text, 256, 58, 440);
      },
      144,
    );
    bubble.material.needsUpdate = true;
    talk = 2.8;
  };
  let waving = opts.still ? 0 : 2.4;
  let spin = 0;
  let ouch = 0;

  // ── flowers ────────────────────────────────────────────────────────────
  const SHAPES = [
    { rings: [{ n: 5, len: 0.34, wide: 0.26, open: 0.2, turn: 0 }, { n: 4, len: 0.24, wide: 0.2, open: 0.85, turn: 0.6 }], centre: "#FFD54A" },
    { rings: [{ n: 6, len: 0.33, wide: 0.22, open: 0.95, turn: 0 }], centre: "#FFD54A" },
    { rings: [{ n: 13, len: 0.37, wide: 0.1, open: 0.14, turn: 0 }], centre: "#C98A4B" },
    { rings: [{ n: 9, len: 0.36, wide: 0.13, open: 0.1, turn: 0 }], centre: "#FFC531" },
  ].map((shape) => ({ ...shape, mat: toon(shape.centre) }));
  type Flower = Bud & { group: THREE.Group; head: THREE.Group; sepals: THREE.Group; petals: THREE.Group[]; petalMat: THREE.MeshToonMaterial; face: THREE.Group; marker: THREE.Sprite; hit: THREE.Mesh; k: number; size: number };
  const flowers = new Map<number, Flower>();
  const petalGeo = new THREE.SphereGeometry(1, 16, 12);
  const grinGeo = new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const ringMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, depthWrite: false });
  const ring = mesh(new THREE.RingGeometry(0.62, 0.76, 40), ringMat, [0, 0.035, 0], 1, scene);
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;

  const makeFlower = (bud: Bud): Flower => {
    const group = new THREE.Group();
    shadow(group, 1.3);
    mesh(tube, leaf, [0, 0.38, 0], [0.055, 0.76, 0.055], group);
    for (const side of [-1, 1]) mesh(ball, leaf, [side * 0.22, 0.3, 0], [0.26, 0.055, 0.13], group).rotation.z = side * 0.55;
    const head = new THREE.Group();
    head.position.y = 0.85;
    head.rotation.x = 0.5;
    const petalMat = toon(bud.color);
    const shape = SHAPES[bud.kind] ?? SHAPES[0];
    const petals = shape.rings.flatMap((ring) =>
      Array.from({ length: ring.n }, (_, i) => {
        const around = new THREE.Group();
        around.rotation.y = (i / ring.n) * TAU + ring.turn;
        const hinge = new THREE.Group();
        hinge.userData.open = ring.open;
        mesh(petalGeo, petalMat, [ring.len, 0, 0], [ring.len, 0.1, ring.wide], hinge);
        around.add(hinge);
        head.add(around);
        return hinge;
      }),
    );
    const sepals = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      const sepal = mesh(petalGeo, leaf, [Math.cos(a) * 0.16, 0.12, Math.sin(a) * 0.16], [0.1, 0.27, 0.1], sepals);
      sepal.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
    }
    head.add(sepals);
    const face = new THREE.Group();
    mesh(ball, shape.mat, [0, 0.06, 0], [0.27, 0.19, 0.27], face);
    for (const x of [-0.085, 0.085]) mesh(ball, dark, [x, 0.235, 0.085], 0.034, face);
    for (const x of [-0.165, 0.165]) mesh(ball, pink, [x, 0.2, 0.14], [0.045, 0.025, 0.035], face);
    const grin = mesh(grinGeo, dark, [0, 0.215, 0.16], 1, face);
    grin.rotation.set(-0.9, 0, Math.PI);
    head.add(face);
    group.add(head);
    const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, color: "#FF5A80" }));
    marker.position.y = 1.85;
    group.add(marker);
    const hit = mesh(ball, hitMat, [0, 0.9, 0], 0.8, group);
    hit.userData.id = bud.id;
    scene.add(group);
    return { ...bud, group, head, sepals, petals, petalMat, face, marker, hit, k: bud.open ? 1 : 0, size: 1 };
  };

  const setFlowers = (list: Bud[]) => {
    for (const [id, f] of flowers) {
      if (list.some((b) => b.id === id)) continue;
      scene.remove(f.group);
      f.petalMat.dispose();
      (f.marker.material as THREE.Material).dispose();
      flowers.delete(id);
    }
    const n = list.length;
    list.forEach((bud, i) => {
      let f = flowers.get(bud.id);
      if (f && f.kind !== bud.kind) {
        scene.remove(f.group);
        f.petalMat.dispose();
        (f.marker.material as THREE.Material).dispose();
        f = undefined;
      }
      if (!f) flowers.set(bud.id, (f = makeFlower(bud)));
      else if (bud.open && !f.open) burst(f.group.position, bud.color, 14);
      f.open = bud.open;
      f.group.visible = !bud.hidden;
      f.petalMat.color.set(bud.color);
      // One tidy ring for a few flowers, a sunflower spiral when there are many.
      const spiral = n > 12;
      const r = spiral ? Math.sqrt(2.1 ** 2 + (5.4 ** 2 - 2.1 ** 2) * ((i + 0.5) / n)) : n === 1 ? 2.6 : 4.1;
      const a = Math.PI / 2 + (spiral ? i * 2.39996 : ((i + 0.5) / n) * TAU);
      f.group.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      f.size = spiral ? Math.max(0.55, Math.sqrt(12 / n)) : 1;
      f.group.scale.setScalar(f.size);
    });
  };

  // ── hearts and petals ──────────────────────────────────────────────────
  const hearts = Array.from({ length: 70 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false }));
    s.visible = false;
    scene.add(s);
    return { s, v: new THREE.Vector3(), life: 0 };
  });
  let next = 0;
  function burst(at: THREE.Vector3, color: string, n: number, height = 1.1) {
    if (opts.still) return;
    for (let i = 0; i < n; i++) {
      const h = hearts[next++ % hearts.length];
      h.s.position.set(at.x, height, at.z);
      h.s.material.color.set(i % 3 ? color : "#ffffff");
      h.v.set((Math.random() - 0.5) * 3, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 3);
      h.life = 1.2;
      h.s.visible = true;
    }
  }

  const dropTex = paint(64, (c) => {
    c.beginPath();
    c.moveTo(32, 6);
    c.bezierCurveTo(52, 32, 54, 58, 32, 58);
    c.bezierCurveTo(10, 58, 12, 32, 32, 6);
    c.fillStyle = "#7FA7D9";
    c.fill();
  });
  const spotMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false });
  const spotGeo = new THREE.RingGeometry(0.38, 0.55, 28);
  const falling = Array.from({ length: 16 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true }));
    const mark = mesh(spotGeo, spotMat, [0, 0.05, 0], 1, scene);
    mark.rotation.x = -Math.PI / 2;
    s.visible = mark.visible = false;
    scene.add(s);
    return { s, mark, what: "heart" as Catch };
  });
  let raining = false;
  let nextFall = 0;
  let spawned = 0;
  const setRain = (on: boolean) => {
    raining = on;
    nextFall = 0.4;
    if (!on) for (const f of falling) f.s.visible = f.mark.visible = false;
  };
  const rain = (dt: number) => {
    nextFall -= dt;
    const free = raining && nextFall <= 0 ? falling.find((f) => !f.s.visible) : undefined;
    if (free) {
      nextFall = 0.62;
      spawned++;
      free.what = spawned % 9 === 0 ? "gold" : spawned % 4 === 0 ? "drop" : "heart";
      // Every other one lands near Pip, so there is always something within reach.
      const near = spawned % 2 === 0;
      const a = Math.random() * TAU;
      const r = near ? 1 + Math.random() * 1.6 : Math.random() * 4.2;
      const at = new THREE.Vector2((near ? pip.position.x : 0) + Math.cos(a) * r, (near ? pip.position.z : 0) + Math.sin(a) * r).clampLength(0, 4.6);
      free.s.position.set(at.x, 6, at.y);
      free.s.material.map = free.what === "drop" ? dropTex : heartTex;
      free.s.material.color.set(free.what === "heart" ? "#FF4F7B" : free.what === "gold" ? "#FFC21A" : "#ffffff");
      free.s.scale.setScalar(free.what === "gold" ? 1.45 : 1.1);
      free.mark.position.set(at.x, 0.05, at.y);
      free.s.visible = free.mark.visible = true;
    }
    for (const f of falling) {
      if (!f.s.visible) continue;
      f.s.position.y -= dt * (opts.still ? 1.8 : 2.6);
      const reach = Math.hypot(f.s.position.x - pip.position.x, f.s.position.z - pip.position.z);
      if (f.s.position.y < 2 && reach < 0.95) {
        f.s.visible = f.mark.visible = false;
        if (f.what === "drop") talk = 0;
        else {
          joy = 0.35;
          burst(pip.position, "#FF6B8B", f.what === "gold" ? 10 : 4, 2);
        }
        opts.onCatch(f.what);
      } else if (f.s.position.y < 0.3) f.s.visible = f.mark.visible = false;
    }
  };
  let show = 0;
  let nextBang = 0;

  // ── control: tap, drag, arrows, or let Pip wander ──────────────────────
  const goal = new THREE.Vector2(pip.position.x, pip.position.z);
  const keys = new Set<string>();
  let wanted: number | null = null;
  let near: number | null = null;
  let tapOnly = false;
  let idle = -5; // Pip greets you facing forward before going for a stroll
  let steered = false;
  let heading = 0;
  let stride = 0;
  let joy = 0;
  let hello = 0;

  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPoint = new THREE.Vector3();
  const aim = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(pointer, camera);
  };
  const steer = () => {
    idle = 0;
    steered = true;
    opts.onMove();
  };
  const goTo = (id: number) => {
    const f = flowers.get(id);
    if (!f) return;
    steer();
    wanted = id;
    // Stand just in front of the flower, a little to the side, so the bloom stays visible.
    const side = f.group.position.x > 0 ? -1 : 1;
    goal.set(f.group.position.x + side * f.size, f.group.position.z + 0.45 * f.size);
    if (opts.still) pip.position.set(goal.x, 0, goal.y);
  };
  const walkTo = (e: PointerEvent) => {
    aim(e);
    if (!ray.ray.intersectPlane(floor, hitPoint)) return;
    steer();
    wanted = null;
    goal.set(hitPoint.x, hitPoint.z).clampLength(0, ISLAND - 0.7);
    if (opts.still) pip.position.set(goal.x, 0, goal.y);
  };
  let press: { x: number; y: number; dragged: boolean } | null = null;
  const down = (e: PointerEvent) => {
    press = { x: e.clientX, y: e.clientY, dragged: false };
  };
  const move = (e: PointerEvent) => {
    if (!press || (!press.dragged && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8)) return;
    press.dragged = true;
    walkTo(e);
  };
  const up = (e: PointerEvent) => {
    if (press && !press.dragged) {
      aim(e);
      // People tap the heart in the air, not its spot on the ground, so send Pip to the spot.
      const heart = falling.find((f) => f.s.visible && ray.intersectObject(f.s).length);
      if (heart) {
        steer();
        wanted = null;
        goal.set(heart.mark.position.x, heart.mark.position.z);
        if (opts.still) pip.position.set(goal.x, 0, goal.y);
        press = null;
        return;
      }
      const hit = ray.intersectObjects([pipHit, ...[...flowers.values()].filter((f) => f.group.visible).map((f) => f.hit)])[0];
      if (hit?.object === pipHit) {
        joy = 1.4;
        waving = 1.4;
        spin = 1;
        opts.onPet?.();
        burst(pip.position, "#FF6B8B", 16);
        say(["Hehe, that tickles!", "Love you too \u{1F49B}", "Let's find a bud!"][hello++ % 3]);
      } else if (hit) goTo(hit.object.userData.id);
      else walkTo(e);
    }
    press = null;
  };
  const cancel = () => (press = null);
  const ARROWS: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  const keydown = (e: KeyboardEvent) => {
    if (!ARROWS[e.key] || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    keys.add(e.key);
  };
  const keyup = (e: KeyboardEvent) => keys.delete(e.key);
  const blur = () => keys.clear();
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("keydown", keydown);
  canvas.addEventListener("keyup", keyup);
  canvas.addEventListener("blur", blur);

  // ── camera ─────────────────────────────────────────────────────────────
  let width = 1;
  let height = 1;
  let cover = 0;
  let coverNow = 0;
  let distance = 20;
  let top = 0;
  let intro = opts.still ? 0 : 1;
  let follow = 0.12;
  const eye = new THREE.Vector3(0, -0.1, 0);
  const tilt = 0.64;
  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const narrow = camera.aspect < 1.1;
    follow = narrow ? 0.55 : 0.12;
    const room = Math.max(0.5, (height - top) / height);
    distance = Math.max(5.5 / (tan * room), (narrow ? 4.5 : 7.9) / (tan * camera.aspect));
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };

  // ── the loop ───────────────────────────────────────────────────────────
  let t = 0;
  let last = performance.now();
  let frame = 0;
  let onScreen = true;
  const step = (now: number) => {
    frame = requestAnimationFrame(step);
    try {
      draw(now);
    } catch (e) {
      cancelAnimationFrame(frame);
      console.error(e);
      opts.onBroken(true);
    }
  };
  const draw = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;
    const amb = opts.still ? 0 : t;
    idle += dt;

    // Where to?
    let kx = 0;
    let kz = 0;
    for (const k of keys) {
      kx += ARROWS[k][0];
      kz += ARROWS[k][1];
    }
    if (kx || kz) {
      steer();
      wanted = null;
      goal.set(pip.position.x + kx * 0.8, pip.position.z + kz * 0.8).clampLength(0, ISLAND - 0.7);
    } else if (!opts.still && idle > (steered ? 9 : 4) && Math.hypot(goal.x - pip.position.x, goal.y - pip.position.z) < 0.1) {
      steered = false;
      idle = 0;
      const a = Math.random() * TAU;
      goal.set(Math.cos(a) * (1 + Math.random() * 1.8), Math.sin(a) * (1 + Math.random() * 1.8));
    }

    const dx = goal.x - pip.position.x;
    const dz = goal.y - pip.position.z;
    const gap = Math.hypot(dx, dz);
    const walking = gap > 0.08;
    if (walking) {
      const go = Math.min(gap, dt * (steered ? 4.2 : 1.6));
      pip.position.x += (dx / gap) * go;
      pip.position.z += (dz / gap) * go;
      // Slide around trees and the pond.
      for (const o of solid) {
        const ox = pip.position.x - o.x;
        const oz = pip.position.z - o.z;
        const d = Math.hypot(ox, oz);
        if (d < o.r + 0.45 && d > 0.001) {
          pip.position.x = o.x + (ox / d) * (o.r + 0.45);
          pip.position.z = o.z + (oz / d) * (o.r + 0.45);
          if (Math.hypot(goal.x - o.x, goal.y - o.z) < o.r + 0.5) goal.set(pip.position.x, pip.position.z);
        }
      }
      heading = Math.atan2(dx, dz);
      stride += dt * 13;
    } else {
      heading = 0; // turn back to face the visitor
      stride = 0;
    }
    let turn = heading - pip.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    pip.rotation.y += turn * Math.min(1, dt * 10);
    joy = Math.max(0, joy - dt);
    const hop = walking ? Math.abs(Math.sin(stride)) * 0.2 : joy > 0 ? Math.abs(Math.sin(joy * 9)) * 0.7 : 0;
    const breathe = Math.sin(amb * 3) * 0.02;
    body.position.y = hop;
    body.scale.set(1 - breathe - (walking ? hop * 0.15 : 0), 1 + breathe + (walking ? hop * 0.25 : 0), 1);
    feet[0].position.z = 0.06 + Math.sin(stride) * 0.2;
    feet[1].position.z = 0.06 - Math.sin(stride) * 0.2;
    sprout.rotation.z = Math.sin(amb * 2.4) * 0.12 + Math.sin(stride) * 0.15;
    const blink = !opts.still && t % 3.7 < 0.12 ? 0.12 : 1;
    const glad = joy > 0;
    openEyes.forEach((e) => {
      e.scale.y = blink;
      e.visible = !glad && ouch <= 0;
    });
    // The same arcs make happy eyes, and upside down, sorry ones.
    happyEyes.forEach((e) => {
      e.visible = glad || ouch > 0;
      e.rotation.z = ouch > 0 ? Math.PI : 0;
    });
    smile.visible = !glad && ouch <= 0;
    laugh.visible = glad || ouch > 0;
    ouch = Math.max(0, ouch - dt);
    head.rotation.x = ouch > 0 ? 0.05 : -0.24; // chin up: the camera looks down
    // One full turn, slowing as it lands.
    spin = Math.max(0, spin - dt * (opts.still ? 9 : 1.1));
    body.rotation.y = spin * spin * TAU;
    tail.rotation.y = Math.sin(amb * (glad || walking ? 16 : 4)) * (glad || walking ? 0.7 : 0.3);
    bow.scale.setScalar(1 + Math.sin(amb * 3) * 0.04);
    // Head tilts, ears flop and a little wave hello.
    head.rotation.z = walking ? Math.sin(stride * 0.5) * 0.07 : Math.sin(amb * 1.3) * 0.06;
    ears.forEach((ear, i) => (ear.rotation.z = (i ? 1 : -1) * (Math.sin(amb * 2.2) * 0.07 + hop * 0.9 + (walking ? Math.abs(Math.sin(stride)) * 0.16 : 0))));
    waving = Math.max(0, waving - dt);
    arms[1].rotation.z = waving > 0 ? 1.9 + Math.sin(waving * 14) * 0.35 : walking ? Math.sin(stride) * 0.45 : 0;
    arms[0].rotation.z = walking ? Math.sin(stride) * 0.45 : 0;

    rain(dt);
    show = Math.max(0, show - dt);
    nextBang -= dt;
    if (show > 0 && nextBang <= 0) {
      nextBang = 0.4;
      const a = Math.random() * TAU;
      burst(new THREE.Vector3(Math.cos(a) * 3.5, 0, Math.sin(a) * 3), PETALS_FX[Math.floor(Math.random() * PETALS_FX.length)], 18, 2.5 + Math.random() * 1.5);
    }
    talk = Math.max(0, talk - dt);
    bubble.visible = talk > 0;
    if (bubble.visible) {
      const pop = opts.still ? 1 : easeBack(Math.min(1, (2.8 - talk) * 4));
      bubble.position.set(pip.position.x, 3.15 + hop, pip.position.z);
      bubble.scale.set(3.3 * pop, 0.93 * pop, 1);
      bubble.material.opacity = Math.min(1, talk * 3);
    }
    puffs.forEach((puff, i) => {
      const age = (amb * 0.3 + i / 3) % 1;
      puff.position.set(chimney.x + Math.sin(age * 5) * 0.2, chimney.y + age * 1.5, chimney.z);
      puff.scale.setScalar(0.16 + age * 0.3);
      puff.material.opacity = opts.still ? 0 : 0.85 * (1 - age);
    });
    flags.forEach((flag, i) => (flag.rotation.z = Math.sin(amb * 2.5 + i) * 0.16));
    for (const balloon of balloons) {
      const { y, i } = balloon.userData;
      balloon.position.y = y + Math.sin(amb * 1.2 + i * 2) * 0.3;
      balloon.rotation.z = Math.sin(amb * 0.9 + i) * 0.1;
    }
    const lap = amb * 0.45 + 1.2;
    duck.position.set(Math.sin(lap) * 0.5, 0.03 + Math.sin(amb * 4) * 0.015, -5 + Math.cos(lap) * 0.28);
    duck.rotation.y = Math.atan2(Math.cos(lap) * 0.5, -Math.sin(lap) * 0.28);

    // Did Pip reach a flower?
    let here: number | null = null;
    let best = 1.25;
    for (const f of tapOnly && wanted === null ? [] : flowers.values()) {
      if (!f.group.visible) continue;
      const d = Math.hypot(f.group.position.x - pip.position.x, f.group.position.z - pip.position.z);
      if (d < best * f.size && (wanted === null || wanted === f.id)) {
        best = d;
        here = f.id;
      }
    }
    if (wanted !== null && !walking) here = wanted;
    if (here !== null && steered && (here !== near || (wanted === here && !walking))) {
      if (wanted === null || !walking) {
        near = here;
        const asked = wanted !== null;
        wanted = null;
        joy = 0.7;
        opts.onArrive(here, asked);
      }
    } else if (here === null) near = null;

    const marked = flowers.get(wanted ?? near ?? -1);
    ring.visible = !!marked;
    if (marked) {
      ring.position.x = marked.group.position.x;
      ring.position.z = marked.group.position.z;
      ring.scale.setScalar(marked.size * (1 + Math.sin(amb * 5) * 0.06));
    }

    for (const f of flowers.values()) {
      f.k = opts.still ? Number(f.open) : THREE.MathUtils.clamp(f.k + (f.open ? dt * 1.6 : -dt * 2), 0, 1);
      const k = f.open ? easeBack(f.k) : f.k;
      for (const p of f.petals) p.rotation.z = THREE.MathUtils.lerp(1.25, p.userData.open, k);
      f.sepals.scale.setScalar(Math.max(0.001, 1 - f.k));
      f.head.scale.setScalar(1 + 0.2 * (1 - f.k) + 0.08 * f.k);
      f.face.scale.setScalar(0.45 + 0.55 * k);
      f.head.rotation.z = Math.sin(amb * 1.7 + f.id) * 0.07;
      f.marker.visible = !f.open;
      f.marker.position.y = 1.75 + Math.sin(amb * 3 + f.id) * 0.12;
      f.marker.scale.setScalar(0.42);
    }

    const full = flowers.size > 0 && [...flowers.values()].every((f) => f.open);
    bloomed = opts.still ? Number(full) : THREE.MathUtils.clamp(bloomed + (full ? dt * 0.8 : -dt * 3), 0, 1);
    rainbow.visible = bloomed > 0;
    rainbow.scale.setScalar(Math.max(0.001, easeBack(bloomed)));

    for (const h of hearts) {
      if (h.life <= 0) continue;
      h.life -= dt;
      h.v.y -= 5 * dt;
      h.s.position.addScaledVector(h.v, dt);
      h.s.material.opacity = Math.min(1, h.life * 2);
      h.s.scale.setScalar(0.28);
      h.s.visible = h.life > 0;
    }
    for (const c of clouds) {
      const a = c.userData.a + amb * 0.025;
      c.position.set(Math.cos(a) * c.userData.r, c.userData.y, Math.sin(a) * c.userData.r);
    }
    for (const b of butterflies) {
      const { left, right, i } = b.userData;
      const a = amb * (0.35 + i * 0.08) + i * 2.1;
      b.position.set(Math.sin(a) * (3 + i), 1.8 + Math.sin(amb * 2 + i) * 0.35, Math.sin(a * 1.7) * 3);
      b.rotation.y = a + Math.PI / 2;
      const flap = 0.35 + Math.sin(amb * 16 + i) * 0.75;
      left.rotation.set(-Math.PI / 2, -flap, 0);
      right.rotation.set(-Math.PI / 2, Math.PI + flap, 0);
    }
    fireflies.position.y = Math.sin(amb * 0.8) * 0.3;
    fireflies.rotation.y = amb * 0.04;

    coverNow += (cover - coverNow) * Math.min(1, dt * 8);
    const followNow = coverNow > 20 ? 0.75 : follow;
    eye.lerp(hitPoint.set(pip.position.x * followNow, -0.1, pip.position.z * followNow), Math.min(1, dt * 3));
    intro = Math.max(0, intro - dt * 0.55);
    const far = distance * (1 + intro ** 3 * 0.9);
    const swing = intro ** 3 * 0.8;
    camera.position.set(eye.x + Math.sin(swing) * far * Math.cos(tilt), eye.y + far * Math.sin(tilt + intro ** 3 * 0.25), eye.z + Math.cos(swing) * far * Math.cos(tilt));
    camera.lookAt(eye);
    // Wide screens have room beside the card, so only tall ones lift the view above it.
    const shift = ((follow > 0.5 ? coverNow : 0) - top) / 2;
    if (Math.abs(shift) > 0.5) camera.setViewOffset(width, height, 0, shift, width, height);
    else camera.clearViewOffset();
    renderer.render(scene, camera);
  };

  const run = () => {
    const should = onScreen && !document.hidden;
    if (should && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    } else if (!should && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  // A phone short of memory can drop the 3D context; show the flat page until it is back.
  const lost = () => opts.onBroken(true);
  const restored = () => opts.onBroken(false);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    run();
  });
  seen.observe(canvas);
  document.addEventListener("visibilitychange", run);
  const sized = new ResizeObserver(resize);
  sized.observe(canvas);
  resize();
  run();

  return {
    setFlowers,
    setNames,
    goTo,
    say,
    setRain,
    setTapOnly: (on) => {
      tapOnly = on;
      near = null;
    },
    fireworks: () => {
      show = 5;
    },
    dance: () => {
      spin = 1;
      joy = 1.6;
      waving = 1.6;
      burst(pip.position, "#FFC531", 14, 2);
    },
    sad: () => {
      ouch = 0.9;
      joy = 0;
    },
    setTop: (px) => {
      if (px === top) return;
      top = px;
      resize();
    },
    setCover: (px) => {
      cover = px;
    },
    setTheme: (name) => {
      const look = LOOK[name];
      grass.color.set(look.grass);
      rim.color.set(look.rim);
      leaf.color.set(look.leaf);
      blossom.color.set(look.blossom);
      sun.color.set(look.sun);
      sun.intensity = 1.5 * look.light;
      hemi.intensity = 1.7 * look.light;
      hemi.groundColor.set(look.ground);
      cloudMat.opacity = name === "Midnight" ? 0.3 : 0.92;
      fireflies.visible = name === "Midnight";
    },
    party: () => {
      joy = 2.2;
      steered = false; // a party walk must not open a flower on the way
      wanted = null;
      idle = -3;
      goal.set(0, 1);
      for (const f of flowers.values()) burst(f.group.position, f.color, 6);
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener("visibilitychange", run);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("keydown", keydown);
      canvas.removeEventListener("keyup", keyup);
      canvas.removeEventListener("blur", blur);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      inkMat.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.MeshBasicMaterial | undefined;
        mat?.map?.dispose();
        mat?.dispose();
      });
      steps.dispose();
      renderer.dispose();
    },
  };
}
